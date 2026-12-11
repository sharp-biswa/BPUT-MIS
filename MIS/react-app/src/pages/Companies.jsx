import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { exportToExcel, exportToPDF, exportToWord } from '../services/exportService';

export default function Companies() {
  const { companies, updateCompanyStatus, deleteCompany, showToast } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [datePeriodFilter, setDatePeriodFilter] = useState('');
  const [websiteFilter, setWebsiteFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Selection & Bulk Actions State
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const exportMenuRef = useRef(null);

  // Close export menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setShowExportMenu(false);
      }
    };
    if (showExportMenu) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showExportMenu]);

  // Dynamically extract unique industry sectors
  const availableIndustries = useMemo(() => {
    const set = new Set();
    companies.forEach(c => {
      if (c.industry && c.industry.trim()) set.add(c.industry.trim());
    });
    return Array.from(set).sort();
  }, [companies]);

  // Counts for quick filter pills
  const statusCounts = useMemo(() => {
    const counts = { total: companies.length, pending: 0, approved: 0, rejected: 0, deactivated: 0 };
    companies.forEach(c => {
      const s = (c.status || 'Pending').toLowerCase();
      if (s === 'pending') counts.pending++;
      else if (s === 'approved') counts.approved++;
      else if (s === 'rejected') counts.rejected++;
      else if (s === 'deactivated') counts.deactivated++;
    });
    return counts;
  }, [companies]);

  const isFiltered = Boolean(search || statusFilter || industryFilter || datePeriodFilter || websiteFilter || sortBy !== 'newest');

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setIndustryFilter('');
    setDatePeriodFilter('');
    setWebsiteFilter('');
    setSortBy('newest');
  };

  const filtered = useMemo(() => {
    let list = companies.filter(c => {
      // 1. Status Filter
      if (statusFilter && (c.status || 'Pending') !== statusFilter) return false;

      // 2. Industry Domain Filter
      if (industryFilter && (c.industry || 'Information Technology') !== industryFilter) return false;

      // 3. Website Filter
      if (websiteFilter === 'has' && !c.website) return false;
      if (websiteFilter === 'none' && c.website) return false;

      // 4. Date Range Filter
      if (datePeriodFilter && c.createdAt) {
        const itemDate = new Date(c.createdAt).getTime();
        const now = Date.now();
        if (datePeriodFilter === '7d' && now - itemDate > 7 * 24 * 60 * 60 * 1000) return false;
        if (datePeriodFilter === '30d' && now - itemDate > 30 * 24 * 60 * 60 * 1000) return false;
        if (datePeriodFilter === '90d' && now - itemDate > 90 * 24 * 60 * 60 * 1000) return false;
      }

      // 5. Text Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSearch =
          (c.companyName || '').toLowerCase().includes(q) ||
          (c.contactPerson || '').toLowerCase().includes(q) ||
          (c.companyEmail || '').toLowerCase().includes(q) ||
          (c.industry || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          (c.website || '').toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }

      return true;
    });

    // Sorting
    list = [...list].sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (sortBy === 'oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      if (sortBy === 'name_asc') return (a.companyName || '').localeCompare(b.companyName || '');
      if (sortBy === 'name_desc') return (b.companyName || '').localeCompare(a.companyName || '');
      return 0;
    });

    return list;
  }, [companies, search, statusFilter, industryFilter, datePeriodFilter, websiteFilter, sortBy]);

  const handleStatusChange = async (id, newStatus) => {
    setActionLoadingId(id);
    try {
      await updateCompanyStatus(id, newStatus);
      if (selectedCompany && selectedCompany.id === id) {
        setSelectedCompany(prev => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      showToast(err.message || 'Failed to update company status', '!', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to remove company record for "${name}"?`)) {
      setActionLoadingId(id);
      try {
        await deleteCompany(id);
        if (selectedCompany && selectedCompany.id === id) {
          setSelectedCompany(null);
        }
        setSelectedIds(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } catch (err) {
        showToast(err.message || 'Failed to delete company', '!', 'error');
      } finally {
        setActionLoadingId(null);
      }
    }
  };

  // Master checkbox helpers
  const allFilteredSelected = filtered.length > 0 && filtered.every(c => selectedIds.has(c.id));
  const someFilteredSelected = filtered.some(c => selectedIds.has(c.id)) && !allFilteredSelected;

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filtered.forEach(c => next.delete(c.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filtered.forEach(c => next.add(c.id));
        return next;
      });
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(new Set(filtered.map(c => c.id)));
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleToggleRow = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Bulk Delete Selected
  const handleDeleteSelected = async () => {
    const count = selectedIds.size;
    if (count === 0) return;
    if (!window.confirm(`Are you sure you want to permanently delete all ${count} selected company record(s)? This action cannot be undone.`)) {
      return;
    }
    setIsBulkProcessing(true);
    try {
      const ids = Array.from(selectedIds);
      for (const id of ids) {
        await deleteCompany(id);
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} selected company record(s)`, '✓', 'info');
    } catch (err) {
      showToast(`Error during bulk deletion: ${err.message}`, '!', 'error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Delete All Filtered
  const handleDeleteAllFiltered = async () => {
    const count = filtered.length;
    if (count === 0) return;
    const filterContext = isFiltered
      ? `all ${count} company record(s) matching your active search/filter criteria`
      : `ALL ${count} registered companies in the database`;
    if (!window.confirm(`DANGER: Are you sure you want to permanently delete ${filterContext}?\n\nThis will remove these recruiter profiles and cannot be undone.`)) {
      return;
    }
    setIsBulkProcessing(true);
    try {
      const ids = filtered.map(c => c.id);
      for (const id of ids) {
        await deleteCompany(id);
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} company record(s)`, '✓', 'info');
    } catch (err) {
      showToast(`Error during bulk deletion: ${err.message}`, '!', 'error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Export Selected / Filtered with Proper Columns
  const handleExport = async (format) => {
    const itemsToExport = selectedIds.size > 0
      ? filtered.filter(c => selectedIds.has(c.id))
      : filtered;

    if (itemsToExport.length === 0) {
      showToast('No company records available to export', '!', 'warning');
      return;
    }

    const filename = `BPUT_Companies_${new Date().toISOString().split('T')[0]}`;
    const title = 'Biju Patnaik University of Technology (BPUT), Odisha';
    const subtitle = `Corporate Recruiters & Placement Partners Roster (${itemsToExport.length} Companies)`;

    const headers = [
      'Sl No.',
      'Company Name',
      'Contact Person',
      'Official Email',
      'Phone Number',
      'Industry Domain',
      'Website',
      'Registered Date',
      'Status'
    ];

    const rows = itemsToExport.map((c, idx) => [
      idx + 1,
      c.companyName || '—',
      c.contactPerson || '—',
      c.companyEmail || '—',
      c.phone || '—',
      c.industry || 'Information Technology',
      c.website ? c.website.replace(/^https?:\/\//, '') : '—',
      c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—',
      c.status || 'Pending'
    ]);

    const excelData = itemsToExport.map((c, idx) => ({
      'Sl No.': idx + 1,
      'Company Name': c.companyName || '—',
      'Contact Person': c.contactPerson || '—',
      'Email Address': c.companyEmail || '—',
      'Phone Number': c.phone || '—',
      'Industry Domain': c.industry || 'Information Technology',
      'Website': c.website || '—',
      'Registered Date': c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—',
      'Registration Status': c.status || 'Pending'
    }));

    try {
      if (format === 'excel') {
        exportToExcel({
          data: excelData,
          headers,
          sheetName: 'Companies',
          filename: `${filename}.xlsx`,
        });
        showToast(`Exported ${itemsToExport.length} company record(s) to Excel (.xlsx)`, '✓', 'success');
      } else if (format === 'pdf') {
        exportToPDF({
          title,
          subtitle,
          headers,
          rows,
          filename: `${filename}.pdf`,
          orientation: 'landscape'
        });
        showToast(`Exported ${itemsToExport.length} company record(s) to PDF (.pdf)`, '✓', 'success');
      } else if (format === 'word') {
        await exportToWord({
          title,
          subtitle,
          headers,
          rows,
          filename: `${filename}.docx`
        });
        showToast(`Exported ${itemsToExport.length} company record(s) to Word (.docx)`, '✓', 'success');
      }
    } catch (err) {
      showToast(`Export failed: ${err.message}`, '!', 'error');
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Approved':
        return 'tag-success';
      case 'Pending':
        return 'tag-warning';
      case 'Rejected':
        return 'tag-danger';
      case 'Deactivated':
        return 'tag-muted';
      default:
        return 'tag-muted';
    }
  };

  return (
    <div className="page active" id="page-companies">
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Corporate Recruiter &amp; Placement Partner Registrations</div>
            <div className="card-subtitle">
              Review corporate placement interest submissions, verify industry profiles, and authorize recruiter access
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Total: <strong>{companies.length}</strong> ({companies.filter(c => c.status === 'Pending').length} Pending Review)
            </span>
          </div>
        </div>

        {/* Quick Status Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === '' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setStatusFilter('')}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            All Companies ({statusCounts.total})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'Pending' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setStatusFilter('Pending')}
            style={{ borderRadius: 'var(--radius-full)', borderColor: statusCounts.pending > 0 ? '#f59e0b' : undefined, color: statusFilter === 'Pending' ? undefined : '#d97706' }}
          >
            Pending Review ({statusCounts.pending})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'Approved' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setStatusFilter('Approved')}
            style={{ borderRadius: 'var(--radius-full)', borderColor: '#10b981', color: statusFilter === 'Approved' ? undefined : '#059669' }}
          >
            Approved Partners ({statusCounts.approved})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'Rejected' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setStatusFilter('Rejected')}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            Rejected ({statusCounts.rejected})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'Deactivated' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setStatusFilter('Deactivated')}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            Deactivated ({statusCounts.deactivated})
          </button>
        </div>

        {/* Filter Controls Toolbar */}
        <div
          style={{
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            marginBottom: '18px',
            background: 'var(--surface-alt, #f8fafc)',
            padding: '12px 14px',
            borderRadius: 'var(--radius-md, 8px)',
            border: '1px solid var(--border-light, #e2e8f0)',
            alignItems: 'center',
          }}
        >
          {/* Search Box with Search Icon & Clear Button */}
          <div className="search-box" style={{ position: 'relative', flex: '1 1 260px', minWidth: '220px' }}>
            <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              type="text"
              placeholder="Search company, contact, email, phone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', paddingRight: search ? '30px' : '14px', margin: 0, fontSize: '13px' }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  fontSize: '14px',
                  lineHeight: 1,
                  padding: '4px',
                }}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Industry Domain Filter */}
          <select
            className="filter-select"
            value={industryFilter}
            onChange={e => setIndustryFilter(e.target.value)}
            style={{ flex: '1 1 180px', minWidth: '160px', margin: 0 }}
          >
            <option value="">All Industry Sectors</option>
            {availableIndustries.map(ind => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          {/* Submission Date Window Filter */}
          <select
            className="filter-select"
            value={datePeriodFilter}
            onChange={e => setDatePeriodFilter(e.target.value)}
            style={{ flex: '1 1 150px', minWidth: '140px', margin: 0 }}
          >
            <option value="">All Time Periods</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>

          {/* Website Availability Filter */}
          <select
            className="filter-select"
            value={websiteFilter}
            onChange={e => setWebsiteFilter(e.target.value)}
            style={{ flex: '1 1 140px', minWidth: '130px', margin: 0 }}
          >
            <option value="">All Profiles</option>
            <option value="has">With Website</option>
            <option value="none">No Website</option>
          </select>

          {/* Sort By */}
          <select
            className="filter-select"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{ flex: '1 1 160px', minWidth: '140px', margin: 0 }}
          >
            <option value="newest">Newest Submission</option>
            <option value="oldest">Oldest Submission</option>
            <option value="name_asc">Company (A – Z)</option>
            <option value="name_desc">Company (Z – A)</option>
          </select>

          {/* Result Counter & Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto', flexWrap: 'wrap' }}>
            <span className="tag" style={{ background: 'var(--surface)', border: '1px solid var(--border-light)', fontSize: '11px', fontWeight: 700 }}>
              Showing: {filtered.length} of {companies.length}
            </span>

            {isFiltered && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleResetFilters}
                style={{ fontSize: '11px', padding: '4px 10px', height: 'auto', fontWeight: 700 }}
              >
                Clear Filters
              </button>
            )}

            {/* Select All Button */}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleToggleSelectAll}
              style={{ fontSize: '11px', padding: '4px 10px', height: 'auto', fontWeight: 700 }}
              title={allFilteredSelected ? "Deselect all filtered" : "Select all filtered"}
            >
              {allFilteredSelected ? '✓ Deselect All' : 'Select All'}
            </button>

            {/* Delete All Option */}
            {filtered.length > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDeleteAllFiltered}
                disabled={isBulkProcessing}
                style={{ fontSize: '11px', padding: '4px 10px', height: 'auto', fontWeight: 700, color: '#be123c', borderColor: '#fca5a5' }}
                title="Delete all companies matching current view"
              >
                Delete All ({filtered.length})
              </button>
            )}

            {/* Export Dropdown */}
            <div style={{ position: 'relative' }} ref={exportMenuRef}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowExportMenu(prev => !prev)}
                style={{ fontSize: '11px', padding: '4px 12px', height: 'auto', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                title="Download data as Excel (.xlsx), PDF (.pdf), or Word (.docx)"
              >
                <span>Export</span>
                {selectedIds.size > 0 && (
                  <span style={{ background: 'var(--konark-red, #873731)', color: '#fff', padding: '1px 5px', borderRadius: '10px', fontSize: '10px' }}>
                    {selectedIds.size}
                  </span>
                )}
                <span style={{ fontSize: '9px' }}>▾</span>
              </button>

              {showExportMenu && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '100%',
                    marginTop: '5px',
                    background: 'var(--surface, #ffffff)',
                    border: '1.5px solid var(--border-light, #e2e8f0)',
                    borderRadius: 'var(--radius-md, 8px)',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                    zIndex: 100,
                    minWidth: '200px',
                    overflow: 'hidden',
                    padding: '4px 0',
                  }}
                >
                  <div style={{ padding: '6px 12px', fontSize: '10.5px', fontWeight: 800, color: 'var(--text-muted)', borderBottom: '1px solid var(--border-light, #f1f5f9)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {selectedIds.size > 0 ? `Export Selected (${selectedIds.size})` : `Export All Visible (${filtered.length})`}
                  </div>
                  <button
                    type="button"
                    onClick={() => { handleExport('excel'); setShowExportMenu(false); }}
                    style={{ width: '100%', padding: '9px 14px', display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '12px', color: 'var(--text)', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-alt, #f8fafc)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    
                    <span>Download Excel Sheet (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { handleExport('pdf'); setShowExportMenu(false); }}
                    style={{ width: '100%', padding: '9px 14px', display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '12px', color: 'var(--text)', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-alt, #f8fafc)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    
                    <span>Download PDF Document (.pdf)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { handleExport('word'); setShowExportMenu(false); }}
                    style={{ width: '100%', padding: '9px 14px', display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '12px', color: 'var(--text)', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-alt, #f8fafc)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    
                    <span>Download Word Document (.docx)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Selection Action Banner */}
        {selectedIds.size > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '10px 16px',
              background: 'rgba(135, 55, 49, 0.08)',
              borderRadius: 'var(--radius-md, 8px)',
              border: '1.5px solid var(--konark-red, #873731)',
              marginBottom: '14px',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span
                style={{
                  background: 'var(--konark-red, #873731)',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '12px',
                  padding: '4px 12px',
                  borderRadius: 'var(--radius-full, 9999px)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                ✓ {selectedIds.size} Company(s) Selected
              </span>

              {!allFilteredSelected && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleSelectAllFiltered}
                  style={{ fontWeight: 700, fontSize: '11px', padding: '4px 10px' }}
                >
                  Select All {filtered.length} Filtered
                </button>
              )}

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDeselectAll}
                style={{ fontWeight: 700, fontSize: '11px', padding: '4px 10px' }}
              >
                ✕ Deselect All
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={handleDeleteSelected}
                disabled={isBulkProcessing}
                style={{ color: '#be123c', borderColor: '#fca5a5', fontWeight: 700, fontSize: '12px' }}
                title="Permanently delete all selected companies"
              >
                Delete Selected ({selectedIds.size})
              </button>
            </div>
          </div>
        )}

        {/* Companies Table */}
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    ref={el => { if (el) el.indeterminate = someFilteredSelected; }}
                    onChange={handleToggleSelectAll}
                    title={allFilteredSelected ? 'Deselect all' : 'Select all filtered'}
                    style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                  />
                </th>
                <th>Company Name</th>
                <th>Contact Person</th>
                <th>Official Email &amp; Phone</th>
                <th>Industry Domain</th>
                <th>Submission Date</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id} style={{ background: selectedIds.has(c.id) ? 'rgba(135, 55, 49, 0.05)' : undefined }}>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(c.id)}
                      onChange={() => handleToggleRow(c.id)}
                      style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                      title={`Select ${c.companyName}`}
                    />
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--text)' }}>{c.companyName}</div>
                    {c.website && (
                      <a
                        href={c.website.startsWith('http') ? c.website : `https://${c.website}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: '11px', color: 'var(--konark-red)' }}
                      >
                        {c.website.replace(/^https?:\/\//, '')}
                      </a>
                    )}
                  </td>
                  <td>{c.contactPerson}</td>
                  <td>
                    <div>{c.companyEmail}</div>
                    {c.phone && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.phone}</div>}
                  </td>
                  <td>{c.industry || 'Information Technology'}</td>
                  <td>
                    {c.createdAt
                      ? new Date(c.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—'}
                  </td>
                  <td>
                    <span className={`tag ${getStatusBadgeClass(c.status)}`}>
                      {c.status || 'Pending'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => setSelectedCompany(c)}
                        title="View Full Submission Dossier"
                      >
                        Review
                      </button>

                      {c.status === 'Pending' && (
                        <>
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => handleStatusChange(c.id, 'Approved')}
                            disabled={actionLoadingId === c.id}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-sm btn-outline"
                            style={{ color: 'var(--rose-dark)', borderColor: 'var(--rose-dark)' }}
                            onClick={() => handleStatusChange(c.id, 'Rejected')}
                            disabled={actionLoadingId === c.id}
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {c.status === 'Approved' && (
                        <>
                          <button
                            className="btn btn-sm btn-primary"
                            style={{ background: 'var(--konark-gold)', borderColor: 'var(--konark-gold)' }}
                            onClick={() => navigate('/drives')}
                            title="Schedule Placement Drive for this approved company"
                          >
                            Add Drive
                          </button>
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={() => handleStatusChange(c.id, 'Deactivated')}
                            disabled={actionLoadingId === c.id}
                          >
                            Deactivate
                          </button>
                        </>
                      )}

                      <button
                        className="btn btn-sm btn-outline"
                        style={{ color: 'var(--text-muted)' }}
                        onClick={() => handleDelete(c.id, c.companyName)}
                        disabled={actionLoadingId === c.id}
                        title="Delete record"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '36px 14px', color: 'var(--text-muted)' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>
              No company records found
            </div>
            <div style={{ fontSize: '12.5px' }}>
              Prospective recruiters can register directly through the BPUT Welcome Portal.
            </div>
          </div>
        )}
      </div>

      {/* Review Details Modal */}
      {selectedCompany && (
        <div className="modal-overlay open" onClick={() => setSelectedCompany(null)}>
          <div className="modal-box modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                Recruiter Registration Dossier: {selectedCompany.companyName}
              </div>
              <button className="modal-close" onClick={() => setSelectedCompany(null)}>
                ×
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '18px' }}>
              <div>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                  Contact Representative
                </label>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>{selectedCompany.contactPerson}</div>
              </div>

              <div>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                  Official Email
                </label>
                <div style={{ fontSize: '13px' }}>{selectedCompany.companyEmail}</div>
              </div>

              <div>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                  Direct Phone
                </label>
                <div style={{ fontSize: '13px' }}>{selectedCompany.phone || 'N/A'}</div>
              </div>

              <div>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                  Industry / Sector
                </label>
                <div style={{ fontSize: '13px' }}>{selectedCompany.industry || 'Information Technology'}</div>
              </div>

              {selectedCompany.website && (
                <div>
                  <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                    Corporate Website
                  </label>
                  <div>
                    <a
                      href={selectedCompany.website.startsWith('http') ? selectedCompany.website : `https://${selectedCompany.website}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--konark-red)', fontSize: '13px', fontWeight: 600 }}
                    >
                      {selectedCompany.website}
                    </a>
                  </div>
                </div>
              )}

              <div>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                  Current Authorization Status
                </label>
                <div>
                  <span className={`tag ${getStatusBadgeClass(selectedCompany.status)}`}>
                    {selectedCompany.status}
                  </span>
                </div>
              </div>
            </div>

            {selectedCompany.address && (
              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                  Office Location / Address
                </label>
                <div style={{ fontSize: '13px', background: 'var(--surface-alt)', padding: '8px 12px', borderRadius: 'var(--radius-sm)' }}>
                  {selectedCompany.address}
                </div>
              </div>
            )}

            {selectedCompany.requirements && (
              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                  Hiring &amp; Internship Requirements
                </label>
                <div style={{ fontSize: '13px', background: 'var(--surface-alt)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', lineHeight: 1.6 }}>
                  {selectedCompany.requirements}
                </div>
              </div>
            )}

            {selectedCompany.additionalMessage && (
              <div style={{ marginBottom: '18px' }}>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>
                  Additional Secretariat Message
                </label>
                <div style={{ fontSize: '13px', background: 'var(--surface-alt)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', lineHeight: 1.6 }}>
                  {selectedCompany.additionalMessage}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border-light)', paddingTop: '14px' }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelectedCompany(null)}>
                Close
              </button>

              {selectedCompany.status === 'Pending' && (
                <>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ color: 'var(--rose-dark)', borderColor: 'var(--rose-dark)' }}
                    onClick={() => handleStatusChange(selectedCompany.id, 'Rejected')}
                  >
                    Reject Registration
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleStatusChange(selectedCompany.id, 'Approved')}
                  >
                    Approve Placement Provider
                  </button>
                </>
              )}

              {selectedCompany.status === 'Approved' && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => handleStatusChange(selectedCompany.id, 'Deactivated')}
                >
                  Deactivate Provider
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

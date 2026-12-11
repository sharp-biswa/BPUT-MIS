import { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import InternshipModal from '../components/Modals/InternshipModal';
import { exportToExcel, exportToPDF, exportToWord } from '../services/exportService';

export default function Internships() {
  const { internships, students, deleteInternship, globalBatch, isMainAdmin, currentUser, showToast } = useApp();

  // Normalize HOD's assigned department branch
  const userDeptBranch = useMemo(() => {
    if (!currentUser?.department || isMainAdmin) return null;
    const d = String(currentUser.department).toUpperCase();
    if (['CSE', 'ECE', 'EE', 'ME', 'CE'].includes(d)) return d;
    if (d.includes('COMPUTER') || d.includes('CSE')) return 'CSE';
    if (d.includes('ELECTRONIC') || d.includes('ECE')) return 'ECE';
    if (d.includes('ELECTRICAL') || d.includes('EE')) return 'EE';
    if (d.includes('MECHANICAL') || d.includes('ME')) return 'ME';
    if (d.includes('CIVIL') || d.includes('CE')) return 'CE';
    return null;
  }, [currentUser, isMainAdmin]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState(userDeptBranch || '');
  const [companyFilter, setCompanyFilter] = useState('');
  const [stipendFilter, setStipendFilter] = useState('');
  const [sortBy, setSortBy] = useState('name_asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Selection & Export State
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

  // Map student batch for cohort alignment
  const studentBatchMap = useMemo(() => {
    const map = new Map();
    if (Array.isArray(students)) {
      students.forEach(s => {
        if (s.regno) map.set(String(s.regno).toLowerCase(), String(s.passYear || s.batch || ''));
        if (s.name) map.set(String(s.name).toLowerCase(), String(s.passYear || s.batch || ''));
      });
    }
    return map;
  }, [students]);

  // Unique host companies
  const availableCompanies = useMemo(() => {
    const set = new Set();
    internships.forEach(i => {
      if (i.company && i.company.trim()) set.add(i.company.trim());
    });
    return Array.from(set).sort();
  }, [internships]);

  // Status and type counts
  const counts = useMemo(() => {
    const c = { total: internships.length, active: 0, completed: 0, upcoming: 0, paid: 0, unpaid: 0 };
    internships.forEach(i => {
      const s = (i.status || '').toLowerCase();
      if (s === 'active') c.active++;
      else if (s === 'completed') c.completed++;
      else if (s === 'upcoming') c.upcoming++;

      if (i.type === 'Paid' || Number(i.stipend) > 0) c.paid++;
      else c.unpaid++;
    });
    return c;
  }, [internships]);

  const isFiltered = Boolean(
    search ||
    statusFilter ||
    typeFilter ||
    (branchFilter && branchFilter !== (userDeptBranch || '')) ||
    companyFilter ||
    stipendFilter ||
    globalBatch ||
    sortBy !== 'name_asc'
  );

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setTypeFilter('');
    setBranchFilter(userDeptBranch || '');
    setCompanyFilter('');
    setStipendFilter('');
    setSortBy('name_asc');
  };

  const filteredInternships = useMemo(() => {
    let list = internships.filter(i => {
      // 1. Department isolation for HOD
      const effectiveBranch = userDeptBranch || branchFilter;
      if (effectiveBranch && i.branch !== effectiveBranch) return false;

      // 2. Topbar Cohort Filter
      if (globalBatch) {
        const iBatch = String(i.batch || i.passYear || '');
        const sBatch =
          (i.regno && studentBatchMap.get(String(i.regno).toLowerCase())) ||
          (i.name && studentBatchMap.get(String(i.name).toLowerCase())) ||
          '';
        if (iBatch) {
          if (iBatch !== String(globalBatch)) return false;
        } else if (sBatch) {
          if (sBatch !== String(globalBatch)) return false;
        }
      }

      // 3. Status Filter
      if (statusFilter && i.status !== statusFilter) return false;

      // 4. Compensation Type
      if (typeFilter && i.type !== typeFilter) return false;

      // 5. Host Company Filter
      if (companyFilter && i.company !== companyFilter) return false;

      // 6. Stipend Filter
      const stipendNum = Number(i.stipend) || 0;
      if (stipendFilter === 'paid' && stipendNum <= 0) return false;
      if (stipendFilter === 'unpaid' && stipendNum > 0) return false;
      if (stipendFilter === 'gt10k' && stipendNum < 10000) return false;
      if (stipendFilter === 'gt25k' && stipendNum < 25000) return false;
      if (stipendFilter === 'gt50k' && stipendNum < 50000) return false;

      // 7. Text Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSearch =
          (i.name || '').toLowerCase().includes(q) ||
          (i.company || '').toLowerCase().includes(q) ||
          (i.regno && String(i.regno).toLowerCase().includes(q)) ||
          (i.role && i.role.toLowerCase().includes(q)) ||
          (i.mentor && i.mentor.toLowerCase().includes(q));
        if (!matchesSearch) return false;
      }

      return true;
    });

    // Sorting
    list = [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return (a.name || '').localeCompare(b.name || '');
      if (sortBy === 'name_desc') return (b.name || '').localeCompare(a.name || '');
      if (sortBy === 'stipend_desc') return (Number(b.stipend) || 0) - (Number(a.stipend) || 0);
      if (sortBy === 'company_asc') return (a.company || '').localeCompare(b.company || '');
      if (sortBy === 'status') return (a.status || '').localeCompare(b.status || '');
      return 0;
    });

    return list;
  }, [internships, search, statusFilter, typeFilter, branchFilter, userDeptBranch, companyFilter, stipendFilter, globalBatch, studentBatchMap, sortBy]);

  // Pagination State (Default 10 rows per page per user requirement)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Automatically reset to Page 1 whenever search, filter, or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, typeFilter, branchFilter, companyFilter, stipendFilter, globalBatch, sortBy]);

  const totalFiltered = filteredInternships.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalFiltered);

  const paginatedInternships = useMemo(() => {
    return filteredInternships.slice(startIndex, endIndex);
  }, [filteredInternships, startIndex, endIndex]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this internship record?')) {
      await deleteInternship(id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Master checkbox helpers
  const allFilteredSelected = filteredInternships.length > 0 && filteredInternships.every(i => selectedIds.has(i.id));
  const someFilteredSelected = filteredInternships.some(i => selectedIds.has(i.id)) && !allFilteredSelected;

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredInternships.forEach(i => next.delete(i.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredInternships.forEach(i => next.add(i.id));
        return next;
      });
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(new Set(filteredInternships.map(i => i.id)));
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
    if (!window.confirm(`Are you sure you want to permanently delete all ${count} selected internship record(s)? This action cannot be undone.`)) {
      return;
    }
    setIsBulkProcessing(true);
    try {
      const ids = Array.from(selectedIds);
      for (const id of ids) {
        await deleteInternship(id);
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} selected internship(s)`, '✓', 'info');
    } catch (err) {
      showToast(`Error during bulk deletion: ${err.message}`, '!', 'error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Delete All Filtered
  const handleDeleteAllFiltered = async () => {
    const count = filteredInternships.length;
    if (count === 0) return;
    const filterContext = isFiltered
      ? `all ${count} internship record(s) matching your active filters`
      : `ALL ${count} internship records in the database`;
    if (!window.confirm(`DANGER: Are you sure you want to permanently delete ${filterContext}?\n\nThis cannot be undone.`)) {
      return;
    }
    setIsBulkProcessing(true);
    try {
      const ids = filteredInternships.map(i => i.id);
      for (const id of ids) {
        await deleteInternship(id);
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} internship record(s)`, '✓', 'info');
    } catch (err) {
      showToast(`Error during bulk deletion: ${err.message}`, '!', 'error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Export Selected / Filtered with Proper Columns
  const handleExport = async (format) => {
    const itemsToExport = selectedIds.size > 0
      ? filteredInternships.filter(i => selectedIds.has(i.id))
      : filteredInternships;

    if (itemsToExport.length === 0) {
      showToast('No internship records available to export', '!', 'warning');
      return;
    }

    const filename = `BPUT_Internships_${new Date().toISOString().split('T')[0]}`;
    const title = 'Biju Patnaik University of Technology (BPUT), Odisha';
    const subtitle = `Corporate & Research Internship Registry (${itemsToExport.length} Candidates)`;

    const headers = [
      'Sl No.',
      'Candidate Name',
      'Reg. No',
      'Branch',
      'Host Organization',
      'Role / Domain',
      'Type',
      'Stipend (₹/mo)',
      'Duration',
      'Status',
      'Industry Mentor'
    ];

    const rows = itemsToExport.map((i, idx) => [
      idx + 1,
      i.name || '—',
      i.regno || '—',
      i.branch || '—',
      i.company || '—',
      i.role || '—',
      i.type || 'Academic',
      i.stipend > 0 ? `₹${Number(i.stipend).toLocaleString()}` : 'Unpaid',
      `${i.start || '—'} ${i.end ? `to ${i.end}` : ''}`,
      i.status || 'Active',
      i.mentor || '—'
    ]);

    const excelData = itemsToExport.map((i, idx) => ({
      'Sl No.': idx + 1,
      'Candidate Name': i.name || '—',
      'Registration Number': i.regno || '—',
      'Branch': i.branch || '—',
      'Host Organization': i.company || '—',
      'Role / Domain': i.role || '—',
      'Internship Type': i.type || 'Academic',
      'Stipend (₹/mo)': i.stipend > 0 ? Number(i.stipend) : 0,
      'Start Date': i.start || '—',
      'End Date': i.end || '—',
      'Status': i.status || 'Active',
      'Industry Mentor': i.mentor || '—'
    }));

    try {
      if (format === 'excel') {
        exportToExcel({
          data: excelData,
          headers,
          sheetName: 'Internships',
          filename: `${filename}.xlsx`,
        });
        showToast(`Exported ${itemsToExport.length} internship record(s) to Excel (.xlsx)`, '✓', 'success');
      } else if (format === 'pdf') {
        exportToPDF({
          title,
          subtitle,
          headers,
          rows,
          filename: `${filename}.pdf`,
          orientation: 'landscape'
        });
        showToast(`Exported ${itemsToExport.length} internship record(s) to PDF (.pdf)`, '✓', 'success');
      } else if (format === 'word') {
        await exportToWord({
          title,
          subtitle,
          headers,
          rows,
          filename: `${filename}.docx`
        });
        showToast(`Exported ${itemsToExport.length} internship record(s) to Word (.docx)`, '✓', 'success');
      }
    } catch (err) {
      showToast(`Export failed: ${err.message}`, '!', 'error');
    }
  };

  return (
    <div className="page active" id="page-internship">
      {/* Quick Status / Cohort Filter Pills */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === '' && typeFilter === '' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => { setStatusFilter(''); setTypeFilter(''); }}
          style={{ borderRadius: 'var(--radius-full)' }}
        >
          All Internships ({counts.total})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === 'Active' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setStatusFilter(statusFilter === 'Active' ? '' : 'Active')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: '#10b981', color: statusFilter === 'Active' ? undefined : '#059669' }}
        >
          Active Engagements ({counts.active})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === 'Completed' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setStatusFilter(statusFilter === 'Completed' ? '' : 'Completed')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: 'var(--konark-gold)', color: statusFilter === 'Completed' ? undefined : 'var(--primary)' }}
        >
          Historical / Completed ({counts.completed})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${typeFilter === 'Paid' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTypeFilter(typeFilter === 'Paid' ? '' : 'Paid')}
          style={{ borderRadius: 'var(--radius-full)' }}
        >
          Stipend Paid ({counts.paid})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${typeFilter === 'Unpaid' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTypeFilter(typeFilter === 'Unpaid' ? '' : 'Unpaid')}
          style={{ borderRadius: 'var(--radius-full)' }}
        >
          Academic / Unpaid ({counts.unpaid})
        </button>

        {globalBatch && (
          <span className="tag" style={{ marginLeft: 'auto', background: 'rgba(200, 150, 62, 0.15)', color: 'var(--primary)', fontWeight: 800, fontSize: '11px' }}>
            Cohort: Batch {globalBatch}
          </span>
        )}
      </div>

      {/* Advanced Filter Toolbar */}
      <div className="card" style={{ marginBottom: '18px', padding: '14px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search Box with Search Icon & Clear Button */}
          <div className="search-box" style={{ position: 'relative', flex: '1 1 260px', minWidth: '220px' }}>
            <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              type="text"
              placeholder="Search candidate name, reg no, company, role..."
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

          {/* Branch Discipline Filter */}
          <select
            className="filter-select"
            value={branchFilter}
            onChange={e => setBranchFilter(e.target.value)}
            disabled={Boolean(userDeptBranch)}
            style={{ flex: '1 1 160px', minWidth: '140px', margin: 0 }}
          >
            <option value="">All Branches</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="EE">EE</option>
            <option value="ME">ME</option>
            <option value="CE">CE</option>
          </select>

          {/* Host Organization Filter */}
          <select
            className="filter-select"
            value={companyFilter}
            onChange={e => setCompanyFilter(e.target.value)}
            style={{ flex: '1 1 180px', minWidth: '150px', margin: 0 }}
          >
            <option value="">All Host Companies</option>
            {availableCompanies.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Stipend Range Filter */}
          <select
            className="filter-select"
            value={stipendFilter}
            onChange={e => setStipendFilter(e.target.value)}
            style={{ flex: '1 1 160px', minWidth: '140px', margin: 0 }}
          >
            <option value="">All Stipends</option>
            <option value="paid">Paid (&gt; ₹0)</option>
            <option value="gt10k">&gt; ₹10,000 / mo</option>
            <option value="gt25k">&gt; ₹25,000 / mo</option>
            <option value="gt50k">&gt; ₹50,000 / mo</option>
            <option value="unpaid">Unpaid / Academic</option>
          </select>

          {/* Status Filter */}
          <select
            className="filter-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{ flex: '1 1 140px', minWidth: '120px', margin: 0 }}
          >
            <option value="">All Statuses (Active &amp; Historical)</option>
            <option value="Active">Active Only</option>
            <option value="Completed">Historical / Completed</option>
            <option value="Upcoming">Upcoming</option>
          </select>

          {/* Sort By */}
          <select
            className="filter-select"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{ flex: '1 1 160px', minWidth: '140px', margin: 0 }}
          >
            <option value="name_asc">Candidate (A – Z)</option>
            <option value="name_desc">Candidate (Z – A)</option>
            <option value="stipend_desc">Stipend: High to Low</option>
            <option value="company_asc">Company (A – Z)</option>
            <option value="status">Status</option>
          </select>

          {/* Action Group */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto', flexWrap: 'wrap' }}>
            <span className="tag" style={{ background: 'var(--surface-alt)', border: '1px solid var(--border-light)', fontSize: '11px', fontWeight: 700 }}>
              Showing: {filteredInternships.length} of {internships.length}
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
            {filteredInternships.length > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDeleteAllFiltered}
                disabled={isBulkProcessing}
                style={{ fontSize: '11px', padding: '4px 10px', height: 'auto', fontWeight: 700, color: '#be123c', borderColor: '#fca5a5' }}
                title="Delete all internships matching current view"
              >
                Delete All ({filteredInternships.length})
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
                    {selectedIds.size > 0 ? `Export Selected (${selectedIds.size})` : `Export All Visible (${filteredInternships.length})`}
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

            <button className="btn btn-primary btn-sm" onClick={handleOpenAdd} style={{ height: 'auto', padding: '6px 14px' }}>
              + Add Internship
            </button>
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
              ✓ {selectedIds.size} Candidate(s) Selected
            </span>

            {!allFilteredSelected && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleSelectAllFiltered}
                style={{ fontWeight: 700, fontSize: '11px', padding: '4px 10px' }}
              >
                Select All {filteredInternships.length} Filtered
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
              title="Permanently delete all selected internship records"
            >
              Delete Selected ({selectedIds.size})
            </button>
          </div>
        </div>
      )}

      {/* Internships Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrapper" style={{ maxHeight: 'calc(100vh - 270px)', overflowY: 'auto' }}>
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
                <th>Candidate</th>
                <th>Reg. No</th>
                <th>Branch</th>
                <th>Host Organization</th>
                <th>Duration</th>
                <th>Type</th>
                <th>Stipend</th>
                <th>Status</th>
                <th>Domain / Role</th>
                <th>Industry Mentor</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedInternships.length > 0 ? (
                paginatedInternships.map(i => (
                  <tr key={i.id} style={{ background: selectedIds.has(i.id) ? 'rgba(135, 55, 49, 0.05)' : undefined }}>
                    <td style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(i.id)}
                        onChange={() => handleToggleRow(i.id)}
                        style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                        title={`Select ${i.name}`}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          className="user-avatar"
                          style={{ width: '28px', height: '28px', fontSize: '11px' }}
                        >
                          {i.name
                            .split(' ')
                            .map(n => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <strong>{i.name}</strong>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>{i.regno}</td>
                    <td>
                      <span className={`tag tag-${(i.branch || 'cse').toLowerCase()}`}>{i.branch}</span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{i.company}</td>
                    <td style={{ fontSize: '12px' }}>
                      {i.start || '—'} {i.end ? `to ${i.end}` : ''}
                    </td>
                    <td>
                      <span className={`tag ${i.type === 'Paid' ? 'tag-placed' : 'tag-eligible'}`}>
                        {i.type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 800, color: i.stipend > 0 ? 'var(--emerald-dark)' : 'var(--text-muted)' }}>
                      {i.stipend > 0 ? `₹${Number(i.stipend).toLocaleString()}/mo` : 'Unpaid'}
                    </td>
                    <td>
                      <span
                        className={`tag ${
                          i.status === 'Completed'
                            ? 'tag-placed'
                            : i.status === 'Active'
                            ? 'tag-eligible'
                            : 'tag-noteligible'
                        }`}
                      >
                        {i.status}
                      </span>
                    </td>
                    <td>{i.role || '—'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{i.mentor || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                        <button
                          className="btn btn-outline btn-sm btn-icon"
                          onClick={() => handleOpenEdit(i)}
                          title="Edit"
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-outline btn-sm btn-icon"
                          onClick={() => handleDelete(i.id)}
                          style={{ color: 'var(--rose-dark)' }}
                          title="Delete"
                        >
                          ✕
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={12} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                    No internship records matching current criteria
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Standardized Pagination & Rows per page Footer */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '12px 20px',
            borderTop: '1px solid var(--border-light, #e2dcd2)',
            background: 'var(--surface-alt, #faf8f5)',
          }}
        >
          {/* Summary & Page Size */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted, #6b554e)', fontWeight: 600 }}>
              {totalFiltered > 0 ? (
                <>
                  Showing rows <strong>{startIndex + 1}</strong> to <strong>{endIndex}</strong> of{' '}
                  <strong>{totalFiltered}</strong> internships
                </>
              ) : (
                '0 internships found'
              )}
            </span>

            {/* Page Size Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Rows per page:</span>
              <select
                value={pageSize}
                onChange={e => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="filter-select"
                style={{ padding: '3px 8px', fontSize: '12px', height: '28px', minWidth: '60px' }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          {/* Navigation Controls */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setCurrentPage(1)}
                disabled={activePage === 1}
                style={{ padding: '4px 8px', fontSize: '11.5px', opacity: activePage === 1 ? 0.5 : 1 }}
                title="First Page"
              >
                « First
              </button>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={activePage === 1}
                style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 700, opacity: activePage === 1 ? 0.5 : 1 }}
              >
                ← Prev
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - activePage) <= 1)
                .map((p, idx, arr) => {
                  const showEllipsisBefore = idx > 0 && p - arr[idx - 1] > 1;
                  return (
                    <span key={p} style={{ display: 'inline-flex', alignItems: 'center' }}>
                      {showEllipsisBefore && (
                        <span style={{ padding: '0 4px', color: 'var(--text-muted)' }}>…</span>
                      )}
                      <button
                        type="button"
                        className={`btn btn-sm ${p === activePage ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setCurrentPage(p)}
                        style={{
                          minWidth: '32px',
                          padding: '4px 8px',
                          fontSize: '12px',
                          fontWeight: p === activePage ? 800 : 500,
                        }}
                      >
                        {p}
                      </button>
                    </span>
                  );
                })}

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={activePage === totalPages}
                style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 700, opacity: activePage === totalPages ? 0.5 : 1 }}
              >
                Next →
              </button>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setCurrentPage(totalPages)}
                disabled={activePage === totalPages}
                style={{ padding: '4px 8px', fontSize: '11.5px', opacity: activePage === totalPages ? 0.5 : 1 }}
                title="Last Page"
              >
                Last »
              </button>
            </div>
          )}
        </div>
      </div>

      <InternshipModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingItem}
      />
    </div>
  );
}

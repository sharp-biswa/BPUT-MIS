import { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import DriveModal from '../components/Modals/DriveModal';
import { exportToExcel, exportToPDF, exportToWord } from '../services/exportService';

export default function Drives() {
  const { drives, deleteDrive, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [ctcFilter, setCtcFilter] = useState('');
  const [cgpaFilter, setCgpaFilter] = useState('');
  const [sortBy, setSortBy] = useState('date_asc');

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

  // Status and CTC counts for quick filter pills
  const counts = useMemo(() => {
    const c = { total: drives.length, upcoming: 0, ongoing: 0, completed: 0, highPkg: 0 };
    drives.forEach(d => {
      const s = (d.status || '').toLowerCase();
      if (s === 'upcoming') c.upcoming++;
      else if (s === 'ongoing') c.ongoing++;
      else if (s === 'completed') c.completed++;

      const pkg = Number(d.pkg) || 0;
      if (pkg >= 10) c.highPkg++;
    });
    return c;
  }, [drives]);

  const isFiltered = Boolean(
    search ||
    statusFilter ||
    modeFilter ||
    branchFilter ||
    ctcFilter ||
    cgpaFilter ||
    sortBy !== 'date_asc'
  );

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setModeFilter('');
    setBranchFilter('');
    setCtcFilter('');
    setCgpaFilter('');
    setSortBy('date_asc');
  };

  const filteredDrives = useMemo(() => {
    let list = drives.filter(d => {
      // 1. Status Filter
      if (statusFilter && d.status !== statusFilter) return false;

      // 2. Drive Mode Filter
      if (modeFilter && d.mode !== modeFilter) return false;

      // 3. Branch / Discipline Eligibility Filter
      if (branchFilter) {
        const branches = String(d.branches || '').toLowerCase();
        if (!branches.includes('all') && !branches.includes(branchFilter.toLowerCase())) {
          return false;
        }
      }

      // 4. CTC Package Tier Filter
      const pkgNum = Number(d.pkg) || 0;
      if (ctcFilter === 'superDream' && pkgNum < 15) return false;
      if (ctcFilter === 'dream' && pkgNum < 10) return false;
      if (ctcFilter === 'standard' && (pkgNum < 6 || pkgNum >= 10)) return false;
      if (ctcFilter === 'entry' && (pkgNum <= 0 || pkgNum >= 6)) return false;

      // 5. CGPA Cutoff Filter
      const cutoff = Number(d.cgpa) || 0;
      if (cgpaFilter === 'nocutoff' && cutoff > 0) return false;
      if (cgpaFilter === 'min6' && cutoff < 6.0) return false;
      if (cgpaFilter === 'min7' && cutoff < 7.0) return false;
      if (cgpaFilter === 'min8' && cutoff < 8.0) return false;

      // 6. Text Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSearch =
          d.company.toLowerCase().includes(q) ||
          (d.branches && d.branches.toLowerCase().includes(q)) ||
          (d.notes && d.notes.toLowerCase().includes(q)) ||
          (d.mode && d.mode.toLowerCase().includes(q)) ||
          (d.date && String(d.date).toLowerCase().includes(q));
        if (!matchesSearch) return false;
      }

      return true;
    });

    // Sorting
    list = [...list].sort((a, b) => {
      if (sortBy === 'date_asc') return new Date(a.date || 0) - new Date(b.date || 0);
      if (sortBy === 'date_desc') return new Date(b.date || 0) - new Date(a.date || 0);
      if (sortBy === 'pkg_desc') return (Number(b.pkg) || 0) - (Number(a.pkg) || 0);
      if (sortBy === 'company_asc') return (a.company || '').localeCompare(b.company || '');
      if (sortBy === 'cgpa_asc') return (Number(a.cgpa) || 0) - (Number(b.cgpa) || 0);
      return 0;
    });

    return list;
  }, [drives, search, statusFilter, modeFilter, branchFilter, ctcFilter, cgpaFilter, sortBy]);

  // Pagination State (Default 10 rows per page per user requirement)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Automatically reset to Page 1 whenever search, filter, or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, modeFilter, branchFilter, ctcFilter, cgpaFilter, sortBy]);

  const totalFiltered = filteredDrives.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalFiltered);

  const paginatedDrives = useMemo(() => {
    return filteredDrives.slice(startIndex, endIndex);
  }, [filteredDrives, startIndex, endIndex]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (drive) => {
    setEditingItem(drive);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this drive record?')) {
      await deleteDrive(id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Master selection helpers
  const allFilteredSelected = filteredDrives.length > 0 && filteredDrives.every(d => selectedIds.has(d.id));
  const someFilteredSelected = filteredDrives.some(d => selectedIds.has(d.id)) && !allFilteredSelected;

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredDrives.forEach(d => next.delete(d.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredDrives.forEach(d => next.add(d.id));
        return next;
      });
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(new Set(filteredDrives.map(d => d.id)));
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
    if (!window.confirm(`Are you sure you want to permanently delete all ${count} selected drive record(s)? This action cannot be undone.`)) {
      return;
    }
    setIsBulkProcessing(true);
    try {
      const ids = Array.from(selectedIds);
      for (const id of ids) {
        await deleteDrive(id);
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} selected drive(s)`, '✓', 'info');
    } catch (err) {
      showToast(`Error during bulk deletion: ${err.message}`, '!', 'error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Delete All Filtered
  const handleDeleteAllFiltered = async () => {
    const count = filteredDrives.length;
    if (count === 0) return;
    const filterContext = isFiltered
      ? `all ${count} drive record(s) matching your active filters`
      : `ALL ${count} drive records in the database`;
    if (!window.confirm(`DANGER: Are you sure you want to permanently delete ${filterContext}?\n\nThis will remove scheduled recruitment drives and cannot be undone.`)) {
      return;
    }
    setIsBulkProcessing(true);
    try {
      const ids = filteredDrives.map(d => d.id);
      for (const id of ids) {
        await deleteDrive(id);
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} drive record(s)`, '✓', 'info');
    } catch (err) {
      showToast(`Error during bulk deletion: ${err.message}`, '!', 'error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Export Selected / Filtered with Proper Columns
  const handleExport = async (format) => {
    const itemsToExport = selectedIds.size > 0
      ? filteredDrives.filter(d => selectedIds.has(d.id))
      : filteredDrives;

    if (itemsToExport.length === 0) {
      showToast('No drive records available to export', '!', 'warning');
      return;
    }

    const filename = `BPUT_Placement_Drives_${new Date().toISOString().split('T')[0]}`;
    const title = 'Biju Patnaik University of Technology (BPUT), Odisha';
    const subtitle = `Placement Drives & Corporate Recruitment Registry (${itemsToExport.length} Drives)`;

    const headers = [
      'Sl No.',
      'Company Name',
      'Drive Date',
      'CTC Offered (LPA)',
      'Drive Mode',
      'Eligible Branches',
      'Eligibility Cutoff',
      'Status',
      'Drive Notes'
    ];

    const rows = itemsToExport.map((d, idx) => [
      idx + 1,
      d.company || '—',
      d.date || '—',
      d.pkg ? `${d.pkg} LPA` : 'Competitive',
      d.mode || 'On-Campus',
      d.branches || 'All Branches',
      d.cgpa ? `Min ${d.cgpa} CGPA` : 'No Cutoff',
      d.status || 'Upcoming',
      d.notes || '—'
    ]);

    const excelData = itemsToExport.map((d, idx) => ({
      'Sl No.': idx + 1,
      'Company Name': d.company || '—',
      'Drive Date': d.date || '—',
      'CTC Package': d.pkg ? `${d.pkg} LPA` : 'Competitive',
      'Drive Mode': d.mode || 'On-Campus',
      'Eligible Branches': d.branches || 'All Branches',
      'CGPA Cutoff': d.cgpa || 'None',
      'Drive Status': d.status || 'Upcoming',
      'Notes / Details': d.notes || '—'
    }));

    try {
      if (format === 'excel') {
        exportToExcel({
          data: excelData,
          headers,
          sheetName: 'Placement Drives',
          filename: `${filename}.xlsx`,
        });
        showToast(`Exported ${itemsToExport.length} drive record(s) to Excel (.xlsx)`, '✓', 'success');
      } else if (format === 'pdf') {
        exportToPDF({
          title,
          subtitle,
          headers,
          rows,
          filename: `${filename}.pdf`,
          orientation: 'landscape'
        });
        showToast(`Exported ${itemsToExport.length} drive record(s) to PDF (.pdf)`, '✓', 'success');
      } else if (format === 'word') {
        await exportToWord({
          title,
          subtitle,
          headers,
          rows,
          filename: `${filename}.docx`
        });
        showToast(`Exported ${itemsToExport.length} drive record(s) to Word (.docx)`, '✓', 'success');
      }
    } catch (err) {
      showToast(`Export failed: ${err.message}`, '!', 'error');
    }
  };

  return (
    <div className="page active" id="page-drives">
      {/* Quick Status / Package Tier Pills */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === '' && ctcFilter === '' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => { setStatusFilter(''); setCtcFilter(''); }}
          style={{ borderRadius: 'var(--radius-full)' }}
        >
          All Drives ({counts.total})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === 'Upcoming' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setStatusFilter(statusFilter === 'Upcoming' ? '' : 'Upcoming')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: '#3b82f6', color: statusFilter === 'Upcoming' ? undefined : '#2563eb' }}
        >
          Upcoming Drives ({counts.upcoming})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === 'Ongoing' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setStatusFilter(statusFilter === 'Ongoing' ? '' : 'Ongoing')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: '#f59e0b', color: statusFilter === 'Ongoing' ? undefined : '#d97706' }}
        >
          Ongoing Assessment ({counts.ongoing})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === 'Completed' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setStatusFilter(statusFilter === 'Completed' ? '' : 'Completed')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: '#10b981', color: statusFilter === 'Completed' ? undefined : '#059669' }}
        >
          Historical / Completed ({counts.completed})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${ctcFilter === 'dream' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setCtcFilter(ctcFilter === 'dream' ? '' : 'dream')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: 'var(--konark-gold)', color: ctcFilter === 'dream' ? undefined : 'var(--primary)' }}
        >
          Dream Offers ≥10 LPA ({counts.highPkg})
        </button>
      </div>

      {/* Advanced Filter Toolbar */}
      <div className="card" style={{ marginBottom: '18px', padding: '14px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search Box with Search Icon & Clear Button */}
          <div className="search-box" style={{ position: 'relative', flex: '1 1 260px', minWidth: '220px' }}>
            <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              type="text"
              placeholder="Search companies, eligible disciplines, job notes..."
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

          {/* Discipline / Branch Filter */}
          <select
            className="filter-select"
            value={branchFilter}
            onChange={e => setBranchFilter(e.target.value)}
            style={{ flex: '1 1 160px', minWidth: '140px', margin: 0 }}
          >
            <option value="">All Disciplines</option>
            <option value="CSE">CSE Eligible</option>
            <option value="ECE">ECE Eligible</option>
            <option value="EE">EE Eligible</option>
            <option value="ME">ME Eligible</option>
            <option value="CE">CE Eligible</option>
          </select>

          {/* Drive Mode Filter */}
          <select
            className="filter-select"
            value={modeFilter}
            onChange={e => setModeFilter(e.target.value)}
            style={{ flex: '1 1 140px', minWidth: '120px', margin: 0 }}
          >
            <option value="">All Modes</option>
            <option value="On-Campus">On-Campus</option>
            <option value="Off-Campus">Off-Campus</option>
            <option value="Virtual">Virtual / Pool</option>
          </select>

          {/* CTC Package Tier Filter */}
          <select
            className="filter-select"
            value={ctcFilter}
            onChange={e => setCtcFilter(e.target.value)}
            style={{ flex: '1 1 160px', minWidth: '140px', margin: 0 }}
          >
            <option value="">All CTC Tiers</option>
            <option value="superDream">Super Dream (≥ 15 LPA)</option>
            <option value="dream">Dream (≥ 10 LPA)</option>
            <option value="standard">Standard (6 – 10 LPA)</option>
            <option value="entry">Entry (&lt; 6 LPA)</option>
          </select>

          {/* CGPA Cutoff Filter */}
          <select
            className="filter-select"
            value={cgpaFilter}
            onChange={e => setCgpaFilter(e.target.value)}
            style={{ flex: '1 1 150px', minWidth: '130px', margin: 0 }}
          >
            <option value="">All Cutoffs</option>
            <option value="nocutoff">No Cutoff</option>
            <option value="min6">Min 6.0+ CGPA</option>
            <option value="min7">Min 7.0+ CGPA</option>
            <option value="min8">Min 8.0+ CGPA</option>
          </select>

          {/* Status Filter */}
          <select
            className="filter-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{ flex: '1 1 130px', minWidth: '110px', margin: 0 }}
          >
            <option value="">All Statuses (Active &amp; Historical)</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Ongoing">Ongoing</option>
            <option value="Completed">Historical / Completed</option>
          </select>

          {/* Sort By */}
          <select
            className="filter-select"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{ flex: '1 1 170px', minWidth: '140px', margin: 0 }}
          >
            <option value="date_asc">Drive Date (Earliest)</option>
            <option value="date_desc">Drive Date (Latest)</option>
            <option value="pkg_desc">CTC: High to Low</option>
            <option value="company_asc">Company (A – Z)</option>
            <option value="cgpa_asc">Cutoff: Low to High</option>
          </select>

          {/* Result Counter & Action Group */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto', flexWrap: 'wrap' }}>
            <span className="tag" style={{ background: 'var(--surface-alt)', border: '1px solid var(--border-light)', fontSize: '11px', fontWeight: 700 }}>
              Showing: {filteredDrives.length} of {drives.length}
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
            {filteredDrives.length > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDeleteAllFiltered}
                disabled={isBulkProcessing}
                style={{ fontSize: '11px', padding: '4px 10px', height: 'auto', fontWeight: 700, color: '#be123c', borderColor: '#fca5a5' }}
                title="Delete all placement drives matching current view"
              >
                Delete All ({filteredDrives.length})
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
                    {selectedIds.size > 0 ? `Export Selected (${selectedIds.size})` : `Export All Visible (${filteredDrives.length})`}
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
              + Schedule Drive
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
              ✓ {selectedIds.size} Drive(s) Selected
            </span>

            {!allFilteredSelected && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleSelectAllFiltered}
                style={{ fontWeight: 700, fontSize: '11px', padding: '4px 10px' }}
              >
                Select All {filteredDrives.length} Filtered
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
              title="Permanently delete all selected drive records"
            >
              Delete Selected ({selectedIds.size})
            </button>
          </div>
        </div>
      )}

      {/* Drives Cards Grid */}
      <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
        {paginatedDrives.length > 0 ? (
          paginatedDrives.map(d => (
            <div
              key={d.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: selectedIds.has(d.id) ? '1.5px solid var(--konark-red, #873731)' : undefined,
                boxShadow: selectedIds.has(d.id) ? '0 4px 16px rgba(135, 55, 49, 0.2)' : undefined,
                transition: 'all 0.2s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--primary-light)',
                        color: 'var(--primary)',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '15px',
                      }}
                    >
                      {d.company.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 800 }}>
                        {d.company}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Drive Date: <strong>{d.date}</strong>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(d.id)}
                      onChange={() => handleToggleRow(d.id)}
                      style={{ cursor: 'pointer', transform: 'scale(1.2)' }}
                      title={`Select ${d.company}`}
                    />
                    <span
                      className={`tag ${
                        d.status === 'Upcoming'
                          ? 'tag-eligible'
                          : d.status === 'Ongoing'
                          ? 'tag-intraining'
                          : 'tag-placed'
                      }`}
                    >
                      {d.status}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--surface-alt)',
                    padding: '12px',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '14px',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                    fontSize: '12.5px',
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>CTC OFFERED</span>
                    <strong style={{ color: 'var(--emerald-dark)', fontSize: '14px' }}>
                      {d.pkg ? `${d.pkg} LPA` : 'Competitive'}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>DRIVE MODE</span>
                    <strong>{d.mode}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>ELIGIBILITY CUTOFF</span>
                    <strong>{d.cgpa ? `Min ${d.cgpa} CGPA` : 'No Cutoff'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>BRANCHES</span>
                    <strong>{d.branches || 'All Branches'}</strong>
                  </div>
                </div>

                {d.notes && (
                  <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '14px' }}>
                    {d.notes}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => handleOpenEdit(d)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => handleDelete(d.id)}
                  style={{ color: 'var(--rose-dark)' }}
                >
                  ✕ Remove
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            No recruitment drives found matching criteria
          </div>
        )}
      </div>

      {/* Standardized Pagination & Rows per page Footer */}
      <div
        className="card no-print"
        style={{
          marginTop: '20px',
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          background: 'var(--surface-alt, #faf8f5)',
          border: '1px solid var(--border-light, #e2dcd2)',
        }}
      >
        {/* Summary & Page Size */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-muted, #6b554e)', fontWeight: 600 }}>
            {totalFiltered > 0 ? (
              <>
                Showing rows <strong>{startIndex + 1}</strong> to <strong>{endIndex}</strong> of{' '}
                <strong>{totalFiltered}</strong> recruitment drives
              </>
            ) : (
              '0 drives found'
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

      <DriveModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingItem}
      />
    </div>
  );
}

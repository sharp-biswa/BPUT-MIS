import { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import TrainingModal from '../components/Modals/TrainingModal';
import { exportToExcel, exportToPDF, exportToWord } from '../services/exportService';

export default function Training() {
  const { trainingPrograms, deleteTraining, isMainAdmin, currentUser, globalBatch, showToast } = useApp();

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
  const [modeFilter, setModeFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [enrollmentFilter, setEnrollmentFilter] = useState('');
  const [trainerFilter, setTrainerFilter] = useState('');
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

  // Extract unique trainers / agencies
  const availableTrainers = useMemo(() => {
    const set = new Set();
    trainingPrograms.forEach(t => {
      if (t.trainer && t.trainer.trim()) set.add(t.trainer.trim());
    });
    return Array.from(set).sort();
  }, [trainingPrograms]);

  // Status and mode counts for quick pills
  const counts = useMemo(() => {
    const c = { total: trainingPrograms.length, inProgress: 0, completed: 0, online: 0, offline: 0, hybrid: 0 };
    trainingPrograms.forEach(t => {
      const enrolled = Number(t.enrolled) || 1;
      const comp = Number(t.completed) || 0;
      const prog = Math.round((comp / enrolled) * 100);

      if (prog >= 100) c.completed++;
      else if (prog > 0) c.inProgress++;

      const m = (t.mode || '').toLowerCase();
      if (m === 'online') c.online++;
      else if (m === 'offline') c.offline++;
      else if (m === 'hybrid') c.hybrid++;
    });
    return c;
  }, [trainingPrograms]);

  const isFiltered = Boolean(
    search ||
    modeFilter ||
    branchFilter ||
    statusFilter ||
    enrollmentFilter ||
    trainerFilter ||
    sortBy !== 'name_asc'
  );

  const handleResetFilters = () => {
    setSearch('');
    setModeFilter('');
    setBranchFilter('');
    setStatusFilter('');
    setEnrollmentFilter('');
    setTrainerFilter('');
    setSortBy('name_asc');
  };

  const filteredPrograms = useMemo(() => {
    let list = trainingPrograms.filter(t => {
      const enrolled = Number(t.enrolled) || 1;
      const completed = Number(t.completed) || 0;
      const progress = Math.min(100, Math.round((completed / enrolled) * 100));

      // 1. Delivery Mode Filter
      if (modeFilter && (t.mode || '').toLowerCase() !== modeFilter.toLowerCase()) return false;

      // 2. Branch / Discipline Eligibility Filter
      if (branchFilter) {
        const b = String(t.branches || '').toLowerCase();
        if (!b.includes('all') && !b.includes(branchFilter.toLowerCase())) {
          return false;
        }
      }

      // 3. Completion Stage Filter
      if (statusFilter === 'completed' && progress < 100) return false;
      if (statusFilter === 'in_progress' && (progress <= 0 || progress >= 100)) return false;
      if (statusFilter === 'upcoming' && progress > 0) return false;

      // 4. Enrollment Size Filter
      if (enrollmentFilter === 'large' && enrolled < 100) return false;
      if (enrollmentFilter === 'medium' && (enrolled < 50 || enrolled >= 100)) return false;
      if (enrollmentFilter === 'small' && enrolled >= 50) return false;

      // 5. Trainer / Agency Filter
      if (trainerFilter && t.trainer !== trainerFilter) return false;

      // 6. Text Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSearch =
          t.name.toLowerCase().includes(q) ||
          (t.trainer && t.trainer.toLowerCase().includes(q)) ||
          (t.branches && t.branches.toLowerCase().includes(q)) ||
          (t.mode && t.mode.toLowerCase().includes(q));
        if (!matchesSearch) return false;
      }

      return true;
    });

    // Sorting
    list = [...list].sort((a, b) => {
      const aProg = ((Number(a.completed) || 0) / (Number(a.enrolled) || 1)) * 100;
      const bProg = ((Number(b.completed) || 0) / (Number(b.enrolled) || 1)) * 100;

      if (sortBy === 'name_asc') return (a.name || '').localeCompare(b.name || '');
      if (sortBy === 'name_desc') return (b.name || '').localeCompare(a.name || '');
      if (sortBy === 'progress_desc') return bProg - aProg;
      if (sortBy === 'progress_asc') return aProg - bProg;
      if (sortBy === 'enrolled_desc') return (Number(b.enrolled) || 0) - (Number(a.enrolled) || 0);
      if (sortBy === 'date_asc') return new Date(a.start || 0) - new Date(b.start || 0);
      if (sortBy === 'date_desc') return new Date(b.start || 0) - new Date(a.start || 0);
      return 0;
    });

    return list;
  }, [trainingPrograms, search, modeFilter, branchFilter, statusFilter, enrollmentFilter, trainerFilter, sortBy]);

  // Pagination State (Default 10 rows per page per user requirement)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Automatically reset to Page 1 whenever search, filter, or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, modeFilter, branchFilter, statusFilter, enrollmentFilter, trainerFilter, sortBy]);

  const totalFiltered = filteredPrograms.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalFiltered);

  const paginatedPrograms = useMemo(() => {
    return filteredPrograms.slice(startIndex, endIndex);
  }, [filteredPrograms, startIndex, endIndex]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this training program?')) {
      await deleteTraining(id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Master selection helpers
  const allFilteredSelected = filteredPrograms.length > 0 && filteredPrograms.every(t => selectedIds.has(t.id));
  const someFilteredSelected = filteredPrograms.some(t => selectedIds.has(t.id)) && !allFilteredSelected;

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredPrograms.forEach(t => next.delete(t.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredPrograms.forEach(t => next.add(t.id));
        return next;
      });
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(new Set(filteredPrograms.map(t => t.id)));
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
    if (!window.confirm(`Are you sure you want to permanently delete all ${count} selected training program(s)? This action cannot be undone.`)) {
      return;
    }
    setIsBulkProcessing(true);
    try {
      const ids = Array.from(selectedIds);
      for (const id of ids) {
        await deleteTraining(id);
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} selected training program(s)`, '✓', 'info');
    } catch (err) {
      showToast(`Error during bulk deletion: ${err.message}`, '!', 'error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Delete All Filtered
  const handleDeleteAllFiltered = async () => {
    const count = filteredPrograms.length;
    if (count === 0) return;
    const filterContext = isFiltered
      ? `all ${count} training program(s) matching your active filters`
      : `ALL ${count} training programs in the database`;
    if (!window.confirm(`DANGER: Are you sure you want to permanently delete ${filterContext}?\n\nThis will remove syllabus modules and candidate completion tracking.`)) {
      return;
    }
    setIsBulkProcessing(true);
    try {
      const ids = filteredPrograms.map(t => t.id);
      for (const id of ids) {
        await deleteTraining(id);
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} training program(s)`, '✓', 'info');
    } catch (err) {
      showToast(`Error during bulk deletion: ${err.message}`, '!', 'error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Export Selected / Filtered with Proper Columns
  const handleExport = async (format) => {
    const itemsToExport = selectedIds.size > 0
      ? filteredPrograms.filter(t => selectedIds.has(t.id))
      : filteredPrograms;

    if (itemsToExport.length === 0) {
      showToast('No training records available to export', '!', 'warning');
      return;
    }

    const filename = `BPUT_Training_Programs_${new Date().toISOString().split('T')[0]}`;
    const title = 'Biju Patnaik University of Technology (BPUT), Odisha';
    const subtitle = `Vocational & Technical Training Programs Roster (${itemsToExport.length} Modules)`;

    const headers = [
      'Sl No.',
      'Program Name',
      'Trainer / Agency',
      'Target Disciplines',
      'Mode',
      'Timeline',
      'Enrolled',
      'Completed',
      'Progress (%)'
    ];

    const rows = itemsToExport.map((t, idx) => {
      const enrolled = Number(t.enrolled) || 1;
      const completed = Number(t.completed) || 0;
      const progress = Math.min(100, Math.round((completed / enrolled) * 100));
      return [
        idx + 1,
        t.name || '—',
        t.trainer || 'Institutional Mentor',
        t.branches || 'All Batches',
        t.mode || 'Hybrid',
        `${t.start || '—'} ${t.end ? `to ${t.end}` : ''}`,
        enrolled,
        completed,
        `${progress}%`
      ];
    });

    const excelData = itemsToExport.map((t, idx) => {
      const enrolled = Number(t.enrolled) || 1;
      const completed = Number(t.completed) || 0;
      const progress = Math.min(100, Math.round((completed / enrolled) * 100));
      return {
        'Sl No.': idx + 1,
        'Program Name': t.name || '—',
        'Trainer / Training Agency': t.trainer || 'Institutional Mentor',
        'Target Disciplines': t.branches || 'All Batches',
        'Training Mode': t.mode || 'Hybrid',
        'Start Date': t.start || '—',
        'End Date': t.end || '—',
        'Enrolled Students': enrolled,
        'Completed Students': completed,
        'Completion Rate (%)': `${progress}%`
      };
    });

    try {
      if (format === 'excel') {
        exportToExcel({
          data: excelData,
          headers,
          sheetName: 'Training Programs',
          filename: `${filename}.xlsx`,
        });
        showToast(`Exported ${itemsToExport.length} training program(s) to Excel (.xlsx)`, '✓', 'success');
      } else if (format === 'pdf') {
        exportToPDF({
          title,
          subtitle,
          headers,
          rows,
          filename: `${filename}.pdf`,
          orientation: 'landscape'
        });
        showToast(`Exported ${itemsToExport.length} training program(s) to PDF (.pdf)`, '✓', 'success');
      } else if (format === 'word') {
        await exportToWord({
          title,
          subtitle,
          headers,
          rows,
          filename: `${filename}.docx`
        });
        showToast(`Exported ${itemsToExport.length} training program(s) to Word (.docx)`, '✓', 'success');
      }
    } catch (err) {
      showToast(`Export failed: ${err.message}`, '!', 'error');
    }
  };

  return (
    <div className="page active" id="page-training">
      {/* Quick Status / Mode Pills */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === '' && modeFilter === '' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => { setStatusFilter(''); setModeFilter(''); }}
          style={{ borderRadius: 'var(--radius-full)' }}
        >
          All Programs ({counts.total})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === 'in_progress' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setStatusFilter(statusFilter === 'in_progress' ? '' : 'in_progress')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: '#f59e0b', color: statusFilter === 'in_progress' ? undefined : '#d97706' }}
        >
          In Progress ({counts.inProgress})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${statusFilter === 'completed' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setStatusFilter(statusFilter === 'completed' ? '' : 'completed')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: '#10b981', color: statusFilter === 'completed' ? undefined : '#059669' }}
        >
          Historical / Completed ({counts.completed})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${modeFilter === 'Online' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setModeFilter(modeFilter === 'Online' ? '' : 'Online')}
          style={{ borderRadius: 'var(--radius-full)' }}
        >
          Online ({counts.online})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${modeFilter === 'Offline' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setModeFilter(modeFilter === 'Offline' ? '' : 'Offline')}
          style={{ borderRadius: 'var(--radius-full)' }}
        >
          Classroom ({counts.offline})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${modeFilter === 'Hybrid' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setModeFilter(modeFilter === 'Hybrid' ? '' : 'Hybrid')}
          style={{ borderRadius: 'var(--radius-full)', borderColor: 'var(--konark-gold)', color: modeFilter === 'Hybrid' ? undefined : 'var(--primary)' }}
        >
          Hybrid ({counts.hybrid})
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
              placeholder="Search training modules, trainers, agencies..."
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

          {/* Discipline / Target Branches */}
          <select
            className="filter-select"
            value={branchFilter}
            onChange={e => setBranchFilter(e.target.value)}
            style={{ flex: '1 1 160px', minWidth: '140px', margin: 0 }}
          >
            <option value="">All Disciplines</option>
            <option value="CSE">CSE (Computer Science)</option>
            <option value="ECE">ECE (Electronics)</option>
            <option value="EE">EE (Electrical)</option>
            <option value="ME">ME (Mechanical)</option>
            <option value="CE">CE (Civil)</option>
          </select>

          {/* Delivery Mode Filter */}
          <select
            className="filter-select"
            value={modeFilter}
            onChange={e => setModeFilter(e.target.value)}
            style={{ flex: '1 1 140px', minWidth: '120px', margin: 0 }}
          >
            <option value="">All Delivery Modes</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline / Classroom</option>
            <option value="Hybrid">Hybrid</option>
          </select>

          {/* Completion Stage Filter */}
          <select
            className="filter-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{ flex: '1 1 150px', minWidth: '130px', margin: 0 }}
          >
            <option value="">All Completion Stages (Active &amp; Historical)</option>
            <option value="in_progress">In Progress (1% – 99%)</option>
            <option value="completed">Historical / Completed (100%)</option>
            <option value="upcoming">Upcoming / Enrolling (0%)</option>
          </select>

          {/* Cohort Size / Enrollment Filter */}
          <select
            className="filter-select"
            value={enrollmentFilter}
            onChange={e => setEnrollmentFilter(e.target.value)}
            style={{ flex: '1 1 150px', minWidth: '130px', margin: 0 }}
          >
            <option value="">All Cohort Sizes</option>
            <option value="large">Large Cohort (≥ 100)</option>
            <option value="medium">Medium Cohort (50 – 99)</option>
            <option value="small">Specialized Cohort (&lt; 50)</option>
          </select>

          {/* Trainer / Agency Filter */}
          <select
            className="filter-select"
            value={trainerFilter}
            onChange={e => setTrainerFilter(e.target.value)}
            style={{ flex: '1 1 170px', minWidth: '150px', margin: 0 }}
          >
            <option value="">All Trainers / Agencies</option>
            {availableTrainers.map(tr => (
              <option key={tr} value={tr}>
                {tr}
              </option>
            ))}
          </select>

          {/* Sort By */}
          <select
            className="filter-select"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{ flex: '1 1 170px', minWidth: '140px', margin: 0 }}
          >
            <option value="name_asc">Program Name (A – Z)</option>
            <option value="name_desc">Program Name (Z – A)</option>
            <option value="progress_desc">Progress: High to Low</option>
            <option value="enrolled_desc">Enrolled: High to Low</option>
            <option value="date_asc">Start Date (Earliest)</option>
            <option value="date_desc">Start Date (Latest)</option>
          </select>

          {/* Result Counter & Action Group */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto', flexWrap: 'wrap' }}>
            <span className="tag" style={{ background: 'var(--surface-alt)', border: '1px solid var(--border-light)', fontSize: '11px', fontWeight: 700 }}>
              Showing: {filteredPrograms.length} of {trainingPrograms.length}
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
            {filteredPrograms.length > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDeleteAllFiltered}
                disabled={isBulkProcessing}
                style={{ fontSize: '11px', padding: '4px 10px', height: 'auto', fontWeight: 700, color: '#be123c', borderColor: '#fca5a5' }}
                title="Delete all training programs matching current view"
              >
                Delete All ({filteredPrograms.length})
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
                    {selectedIds.size > 0 ? `Export Selected (${selectedIds.size})` : `Export All Visible (${filteredPrograms.length})`}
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
              + Add Program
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
              ✓ {selectedIds.size} Program(s) Selected
            </span>

            {!allFilteredSelected && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleSelectAllFiltered}
                style={{ fontWeight: 700, fontSize: '11px', padding: '4px 10px' }}
              >
                Select All {filteredPrograms.length} Filtered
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
              title="Permanently delete all selected training records"
            >
              Delete Selected ({selectedIds.size})
            </button>
          </div>
        </div>
      )}

      {/* Training Programs Grid */}
      <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
        {paginatedPrograms.length > 0 ? (
          paginatedPrograms.map(t => {
            const enrolled = Number(t.enrolled) || 1;
            const completed = Number(t.completed) || 0;
            const progress = Math.min(100, Math.round((completed / enrolled) * 100));

            return (
              <div
                key={t.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: selectedIds.has(t.id) ? '1.5px solid var(--konark-red, #873731)' : undefined,
                  boxShadow: selectedIds.has(t.id) ? '0 4px 16px rgba(135, 55, 49, 0.2)' : undefined,
                  transition: 'all 0.2s ease',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 800 }}>
                        {t.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Trainer: <strong>{t.trainer || 'Institutional Mentor'}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(t.id)}
                        onChange={() => handleToggleRow(t.id)}
                        style={{ cursor: 'pointer', transform: 'scale(1.2)' }}
                        title={`Select ${t.name}`}
                      />
                      <span className="tag tag-eligible" style={{ display: 'inline-block' }}>
                        {t.mode || 'Hybrid'}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--surface-alt)',
                      padding: '12px',
                      borderRadius: 'var(--radius-sm)',
                      marginBottom: '14px',
                      fontSize: '12.5px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Target Disciplines:</span>
                      <strong>{t.branches || 'All Batches'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Timeline:</span>
                      <span>
                        {t.start || '—'} {t.end ? `to ${t.end}` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Progress Section */}
                  <div style={{ marginBottom: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                      <span>Completion Progress ({completed}/{enrolled})</span>
                      <strong style={{ color: 'var(--primary)' }}>{progress}%</strong>
                    </div>
                    <div style={{ height: '7px', background: 'var(--surface-alt)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${progress}%`,
                          background: 'var(--primary-gradient)',
                          borderRadius: '999px',
                          transition: 'width 0.4s ease',
                        }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => handleOpenEdit(t)}>
                    Edit
                  </button>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => handleDelete(t.id)}
                    style={{ color: 'var(--rose-dark)' }}
                  >
                    ✕ Remove
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            No training programs matching criteria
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
                <strong>{totalFiltered}</strong> training programs
              </>
            ) : (
              '0 programs found'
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

      <TrainingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingItem}
      />
    </div>
  );
}

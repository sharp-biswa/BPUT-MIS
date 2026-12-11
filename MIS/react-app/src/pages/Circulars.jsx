import { useState, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useApp } from '../context/AppContext';
import CircularModal from '../components/Modals/CircularModal';

export default function Circulars() {
  const { circulars, addCircular, updateCircular, deleteCircular, isMainAdmin, currentUser, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Multi-selection state
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isProcessing, setIsProcessing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const isAdmin = currentUser?.role === 'Main Admin' || currentUser?.role === 'Sub Admin';

  const filteredCirculars = useMemo(() => {
    return circulars.filter(c => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.referenceNo && c.referenceNo.toLowerCase().includes(q)) ||
        (c.issuer && c.issuer.toLowerCase().includes(q));
      const matchesStatus = !statusFilter || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [circulars, search, statusFilter]);

  // Master checkbox selection helpers
  const allFilteredSelected =
    filteredCirculars.length > 0 &&
    filteredCirculars.every(c => selectedIds.has(c.id));
  const someFilteredSelected =
    filteredCirculars.some(c => selectedIds.has(c.id)) && !allFilteredSelected;

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredCirculars.forEach(c => next.delete(c.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredCirculars.forEach(c => next.add(c.id));
        return next;
      });
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(new Set(filteredCirculars.map(c => c.id)));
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

  const handleOpenAdd = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  // Single notice deletion
  const handleDelete = async (id) => {
    const item = circulars.find(c => c.id === id);
    if (window.confirm(`Delete notice "${item?.title || id}" permanently?`)) {
      await deleteCircular(id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Delete all selected notices
  const handleDeleteSelected = async () => {
    const count = selectedIds.size;
    if (count === 0) return;
    if (
      window.confirm(
        `Are you sure you want to permanently delete all ${count} selected notice(s)? This action cannot be undone.`
      )
    ) {
      setIsProcessing(true);
      try {
        const idsToDelete = Array.from(selectedIds);
        for (const id of idsToDelete) {
          await deleteCircular(id);
        }
        setSelectedIds(new Set());
        showToast(`Successfully deleted ${count} selected notice(s)`, '✓', 'info');
      } catch (err) {
        showToast(`Failed during bulk deletion: ${err.message}`, '!', 'error');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  // Delete all filtered circulars
  const handleDeleteAllFiltered = async () => {
    const count = filteredCirculars.length;
    if (count === 0) return;
    const filterContext = (search || statusFilter)
      ? `all ${count} circular(s) matching the current search & filters`
      : `ALL ${count} circular(s) in the database`;

    if (
      window.confirm(
        `DANGER: Are you sure you want to permanently delete ${filterContext}?\n\nThis will remove all corresponding gazettes from the university portal and cannot be undone.`
      )
    ) {
      setIsProcessing(true);
      try {
        for (const c of filteredCirculars) {
          await deleteCircular(c.id);
        }
        setSelectedIds(new Set());
        showToast(`Successfully removed all ${count} notice(s)`, '✓', 'info');
      } catch (err) {
        showToast(`Failed during mass deletion: ${err.message}`, '!', 'error');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  // Bulk status update across selected notices
  const handleBatchStatusUpdate = async (newStatus) => {
    const selectedList = circulars.filter(c => selectedIds.has(c.id));
    if (selectedList.length === 0) return;

    setIsProcessing(true);
    try {
      for (const item of selectedList) {
        await updateCircular(item.id, {
          ...item,
          status: newStatus,
        });
      }
      showToast(`Updated status to "${newStatus}" for ${selectedList.length} notice(s)!`, '✓', 'success');
    } catch (err) {
      showToast(`Failed to update notices status: ${err.message}`, '!', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Export selected or filtered notices to Excel (.xlsx)
  const handleExportExcel = () => {
    const toExport = selectedIds.size > 0
      ? circulars.filter(c => selectedIds.has(c.id))
      : filteredCirculars;

    if (toExport.length === 0) {
      showToast('No notices available to export', '!', 'warning');
      return;
    }

    const rows = toExport.map(c => ({
      'Date': c.date ? new Date(c.date).toLocaleDateString('en-IN') : '—',
      'Reference No': c.referenceNo || '—',
      'Title': c.title || '',
      'Issuer': c.issuer || '—',
      'Status': c.status || 'Active',
      'Document Link': c.link || '—',
      'Description / Gazette Notice': c.description || '—',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Notices');
    const filename = `BPUT_Notices_Export_${Date.now()}.xlsx`;
    XLSX.writeFile(wb, filename);
    showToast(`Exported ${toExport.length} notices to ${filename}`, '✓', 'success');
  };

  return (
    <div className="page active" id="page-circulars">
      {/* Unified Circulars Action Bar */}
      <div
        className="card circulars-unified-action-bar"
        style={{
          marginBottom: '18px',
          padding: '16px 20px',
          background: 'var(--surface, #ffffff)',
          borderRadius: 'var(--radius-lg, 12px)',
          border: selectedIds.size > 0 ? '1.5px solid var(--konark-red, #873731)' : '1px solid var(--border-light, #e2e8f0)',
          boxShadow: selectedIds.size > 0 ? '0 6px 20px rgba(135, 55, 49, 0.12)' : 'var(--shadow-sm)',
          transition: 'all 0.25s ease',
        }}
      >
        {/* Top Controls Row: Search, Filter, Counts & New Circular */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: selectedIds.size > 0 ? '14px' : '0',
            paddingBottom: selectedIds.size > 0 ? '12px' : '0',
            borderBottom: selectedIds.size > 0 ? '1px solid var(--border-light, #e2e8f0)' : 'none',
          }}
        >
          {/* Search Box & Status Filter */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', flex: 1, minWidth: '300px' }}>
            <div className="search-box" style={{ minWidth: '240px', flex: 1 }}>
              <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                type="text"
                placeholder="Search notices by title, issuer, reference number, or content..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', fontSize: '13px' }}
              />
            </div>

            <select
              className="filter-select"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{ minWidth: '150px' }}
            >
              <option value="">All Statuses</option>
              <option value="Active">Active Notices</option>
              <option value="Archived">Archived Notices</option>
              <option value="Draft">Draft Notices</option>
            </select>

            {(search || statusFilter) && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                }}
                style={{ fontSize: '11px', padding: '5px 10px', height: 'auto', borderRadius: 'var(--radius-sm)' }}
                title="Reset active search and filters"
              >
                ✕ Reset
              </button>
            )}
          </div>

          {/* Notice Count Badge, Export & Add New Action */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              className="tag"
              style={{
                fontSize: '11px',
                background: (search || statusFilter) ? 'rgba(200, 150, 62, 0.15)' : 'var(--surface-alt, #f8fafc)',
                color: (search || statusFilter) ? 'var(--primary, #c8963e)' : 'var(--text-muted)',
                fontWeight: 700,
                border: '1px solid var(--border-light, #e2e8f0)',
                padding: '4px 10px',
              }}
            >
              {filteredCirculars.length} of {circulars.length} Notices
            </span>

            {selectedIds.size === 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleExportExcel}
                disabled={filteredCirculars.length === 0}
                style={{ fontWeight: 700, fontSize: '12px' }}
                title="Export filtered notices to formatted Excel spreadsheet"
              >
                Export Excel
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleOpenAdd}
                style={{ fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                + Issue Notice
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Batch Operations Row: Only shown when circulars are selected */}
        {selectedIds.size > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            {/* Left: Deselect All & Live Selection Counter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDeselectAll}
                title="Deselect all notices"
                style={{ fontWeight: 700, fontSize: '12px' }}
              >
                ✓ Deselect All
              </button>

              <span
                style={{
                  background: 'var(--konark-red, #873731)',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '12px',
                  padding: '4px 12px',
                  borderRadius: 'var(--radius-full, 9999px)',
                  letterSpacing: '0.3px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 6px rgba(135, 55, 49, 0.3)',
                }}
              >
                ✓ {selectedIds.size} Notice(s) Selected
              </span>
            </div>

            {/* Right: Operational Actions (Status Updates, Export Selected, Delete Selected, Clear) */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => handleBatchStatusUpdate('Active')}
                    disabled={isProcessing}
                    title="Bulk changes the status of selected notices to Active"
                    style={{ fontWeight: 700, fontSize: '12px' }}
                  >
                    Mark Active
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => handleBatchStatusUpdate('Archived')}
                    disabled={isProcessing}
                    title="Bulk archives selected notices"
                    style={{ fontWeight: 700, fontSize: '12px' }}
                  >
                    Mark Archived
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => handleBatchStatusUpdate('Draft')}
                    disabled={isProcessing}
                    title="Bulk reverts selected notices to Draft"
                    style={{ fontWeight: 700, fontSize: '12px' }}
                  >
                    Mark Draft
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={handleDeleteSelected}
                    disabled={isProcessing}
                    style={{ color: '#be123c', borderColor: '#fca5a5', fontWeight: 700, fontSize: '12px' }}
                    title="Permanently delete all selected notices in a single batch operation with confirmation"
                  >
                    Delete Selected ({selectedIds.size})
                  </button>
                </>
              )}

              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={handleExportExcel}
                style={{ fontWeight: 700, fontSize: '12px' }}
                title="Exports the selected notices into a formatted Excel spreadsheet (.xlsx)"
              >
                Export ({selectedIds.size})
              </button>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDeselectAll}
                title="Deselects all notices"
                style={{ fontSize: '12px', padding: '5px 10px', color: 'var(--text-muted)' }}
              >
                ✕ Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Circulars Registry Data Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrapper" style={{ maxHeight: 'calc(100vh - 270px)', overflowY: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '44px', textAlign: 'center', padding: '10px 8px' }}>
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    ref={el => {
                      if (el) el.indeterminate = someFilteredSelected;
                    }}
                    onChange={handleToggleSelectAll}
                    title={allFilteredSelected ? 'Deselect all' : 'Select all'}
                    style={{ accentColor: 'var(--konark-red)', cursor: 'pointer', width: '16px', height: '16px' }}
                  />
                </th>
                <th>Date</th>
                <th>Ref No.</th>
                <th>Title &amp; Notice</th>
                <th>Issuer</th>
                <th>Status</th>
                <th>Document Link</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCirculars.length > 0 ? (
                filteredCirculars.map(c => {
                  const isSelected = selectedIds.has(c.id);

                  return (
                    <tr
                      key={c.id}
                      onClick={() => handleToggleRow(c.id)}
                      style={{
                        background: isSelected ? 'rgba(200, 150, 62, 0.08)' : undefined,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      {/* Checkbox Cell */}
                      <td
                        style={{ textAlign: 'center', padding: '10px 8px' }}
                        onClick={e => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleRow(c.id)}
                          style={{ accentColor: 'var(--konark-red)', cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                      </td>

                      {/* Date */}
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 600, fontSize: '13px' }}>
                        {c.date ? new Date(c.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>

                      {/* Ref No */}
                      <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '12px' }}>
                        {c.referenceNo || '—'}
                      </td>

                      {/* Title & Description */}
                      <td>
                        <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-main)' }}>
                          {c.title}
                        </div>
                        {c.description && (
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', maxWidth: '480px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {c.description}
                          </div>
                        )}
                      </td>

                      {/* Issuer */}
                      <td style={{ fontSize: '12.5px' }}>{c.issuer || '—'}</td>

                      {/* Status */}
                      <td>
                        <span
                          className={`tag ${
                            c.status === 'Active'
                              ? 'tag-eligible'
                              : c.status === 'Archived'
                              ? 'tag-placed'
                              : 'tag-noteligible'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>

                      {/* Document Link */}
                      <td onClick={e => e.stopPropagation()}>
                        {c.link ? (
                          <a
                            href={c.link}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: 'var(--konark-red)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <span>View</span>
                            <span style={{ fontSize: '11px' }}>→</span>
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td onClick={e => e.stopPropagation()}>
                        {isAdmin ? (
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleOpenEdit(c)}
                              title="Edit Notice"
                              style={{ padding: '3px 8px', fontSize: '12px' }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm btn-icon"
                              onClick={() => handleDelete(c.id)}
                              style={{ color: '#be123c', borderColor: '#fca5a5', padding: '3px 8px' }}
                              title="Delete Notice"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center', display: 'block' }}>Read Only</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                    
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>No notices found</div>
                    <div style={{ fontSize: '12px', marginTop: '4px' }}>Try resetting search filters or publishing a new official notice.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CircularModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingItem}
      />
    </div>
  );
}

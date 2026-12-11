import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { BrochureAPI } from '../services/api';

export default function Miscellaneous() {
  const {
    cohorts,
    startCohort,
    endCohort,
    updateCohort,
    deleteCohort,
    refreshAllData,
    clearSystemCache,
    isMainAdmin,
    showToast,
  } = useApp();

  const [loadingBatch, setLoadingBatch] = useState(null);
  const [clearingCache, setClearingCache] = useState(false);
  const [refreshingDb, setRefreshingDb] = useState(false);
  const [newBatchYear, setNewBatchYear] = useState('');

  // Cohort Edit State
  const [editingCohort, setEditingCohort] = useState(null);
  const [cohortEditName, setCohortEditName] = useState('');
  const [cohortEditPlacementStatus, setCohortEditPlacementStatus] = useState('');
  const [cohortEditRemarks, setCohortEditRemarks] = useState('');
  const [cohortEditStatus, setCohortEditStatus] = useState('Upcoming');
  const [savingCohort, setSavingCohort] = useState(false);

  // Institutional Placement Brochure State
  const [brochureInfo, setBrochureInfo] = useState(null);
  const [allBrochures, setAllBrochures] = useState([]);
  const [uploadingBrochure, setUploadingBrochure] = useState(false);
  const [brochureFile, setBrochureFile] = useState(null);
  const [brochureTitle, setBrochureTitle] = useState('');
  const [brochureYear, setBrochureYear] = useState('2026-2027');

  // Edit / Update Brochure State
  const [editingBrochure, setEditingBrochure] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editYear, setEditYear] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchBrochures = async () => {
    try {
      const active = await BrochureAPI.getActive();
      setBrochureInfo(active);
      if (active && active.title) setBrochureTitle(active.title);
      if (active && active.academicYear) setBrochureYear(active.academicYear);

      try {
        const list = await BrochureAPI.getAll();
        if (Array.isArray(list) && list.length > 0) {
          setAllBrochures(list);
        } else if (active) {
          setAllBrochures([{ ...active, isActive: true }]);
        }
      } catch (listErr) {
        if (active) {
          setAllBrochures([{ ...active, isActive: true }]);
        }
      }
    } catch (err) {
      console.error('Failed to load active brochure:', err);
    }
  };

  useEffect(() => {
    fetchBrochures();
  }, [isMainAdmin]);

  const handleRefreshDb = async () => {
    setRefreshingDb(true);
    try {
      if (refreshAllData) await refreshAllData();
      await fetchBrochures();
      showToast('Successfully synchronized with PostgreSQL database.', '', 'success');
    } catch (err) {
      showToast('Database synchronization error: ' + err.message, '', 'error');
    } finally {
      setRefreshingDb(false);
    }
  };

  const handleBrochureUpload = async (e) => {
    e.preventDefault();
    if (!brochureFile) {
      showToast('Please select a valid PDF brochure file to upload.', '', 'warning');
      return;
    }
    if (!brochureFile.name.toLowerCase().endsWith('.pdf')) {
      showToast('Only PDF documents (.pdf) are permitted.', '', 'warning');
      return;
    }

    const formData = new FormData();
    formData.append('brochure', brochureFile);
    formData.append('title', brochureTitle || 'CUPGS, BPUT, Odisha - Institutional Placement Brochure');
    formData.append('academicYear', brochureYear || '2026-2027');

    setUploadingBrochure(true);
    try {
      const res = await BrochureAPI.uploadBrochure(formData);
      showToast(res.message || 'Placement brochure successfully updated and published.', '', 'success');
      setBrochureFile(null);
      const fileInput = document.getElementById('brochure-file-input');
      if (fileInput) fileInput.value = '';
      await fetchBrochures();
    } catch (err) {
      showToast(err.message || 'Failed to upload brochure.', '', 'error');
    } finally {
      setUploadingBrochure(false);
    }
  };

  const handleActivate = async (id) => {
    setActionLoadingId(id);
    try {
      const res = await BrochureAPI.activate(id);
      showToast(res.message || 'Brochure set as active published edition.', '', 'success');
      await fetchBrochures();
    } catch (err) {
      showToast(err.message || 'Failed to activate brochure.', '', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleArchive = async (id) => {
    setActionLoadingId(id);
    try {
      const res = await BrochureAPI.archive(id);
      showToast(res.message || 'Brochure moved to archives.', '', 'success');
      await fetchBrochures();
    } catch (err) {
      showToast(err.message || 'Failed to archive brochure.', '', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (id, fileName) => {
    if (!window.confirm(`Are you sure you want to permanently delete the brochure "${fileName}"? This action cannot be undone.`)) return;
    setActionLoadingId(id);
    try {
      const res = await BrochureAPI.delete(id);
      showToast(res.message || 'Brochure successfully deleted.', '', 'success');
      await fetchBrochures();
    } catch (err) {
      showToast(err.message || 'Failed to delete brochure.', '', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleStartEdit = (b) => {
    setEditingBrochure(b);
    setEditTitle(b.title || '');
    setEditYear(b.academicYear || '');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingBrochure) return;
    setActionLoadingId(editingBrochure.id);
    try {
      const res = await BrochureAPI.update(editingBrochure.id, {
        title: editTitle,
        academicYear: editYear,
      });
      showToast(res.message || 'Brochure details updated successfully.', '', 'success');
      setEditingBrochure(null);
      await fetchBrochures();
    } catch (err) {
      showToast(err.message || 'Failed to update brochure.', '', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleStartCohort = async (batchYear) => {
    if (!window.confirm(`Activate Placement Season for Batch ${batchYear}? This will reflect on the Welcome Portal as an Active Placement Season.`)) return;
    setLoadingBatch(batchYear);
    try {
      await startCohort(batchYear);
    } finally {
      setLoadingBatch(null);
    }
  };

  const handleEndCohort = async (batchYear) => {
    if (!window.confirm(`Conclude and Archive Placement Season for Batch ${batchYear}? This will mark all placements and internships as completed for this cohort.`)) return;
    setLoadingBatch(batchYear);
    try {
      await endCohort(batchYear);
    } finally {
      setLoadingBatch(null);
    }
  };

  const handleAddNewCohort = async (e) => {
    e.preventDefault();
    const yr = Number(newBatchYear);
    if (!yr || yr < 2020 || yr > 2040) {
      showToast('Please enter a valid 4-digit graduation year', '', 'warning');
      return;
    }
    setLoadingBatch(yr);
    try {
      await startCohort(yr);
      setNewBatchYear('');
    } finally {
      setLoadingBatch(null);
    }
  };

  const handleStartCohortEdit = (c) => {
    setEditingCohort(c);
    setCohortEditName(c.cohortName || `Class of ${c.batchYear}`);
    setCohortEditPlacementStatus(c.placementStatus || '');
    setCohortEditRemarks(c.remarks || '');
    setCohortEditStatus(c.status || 'Upcoming');
  };

  const handleSaveCohortEdit = async (e) => {
    e.preventDefault();
    if (!editingCohort) return;
    setSavingCohort(true);
    try {
      await updateCohort(editingCohort.batchYear, {
        cohortName: cohortEditName,
        placementStatus: cohortEditPlacementStatus,
        remarks: cohortEditRemarks,
        status: cohortEditStatus,
      });
      setEditingCohort(null);
    } catch (err) {
      // toast shown in context
    } finally {
      setSavingCohort(false);
    }
  };

  const handleDeleteCohort = async (batchYear) => {
    if (!window.confirm(`Permanently delete Cohort ${batchYear} from the database? This action cannot be undone.`)) return;
    setLoadingBatch(batchYear);
    try {
      await deleteCohort(batchYear);
    } finally {
      setLoadingBatch(null);
    }
  };

  const handleClearCache = async () => {
    if (!window.confirm('Flush server application runtime cache? Database records remain untouched.')) return;
    setClearingCache(true);
    try {
      await clearSystemCache();
    } catch (err) {
      showToast(err.message || 'Failed to clear cache', '', 'error');
    } finally {
      setClearingCache(false);
    }
  };

  // Dynamic Cohort Categories from live DB
  const activeCohorts = cohorts.filter(c => c.status === 'Active');
  const completedCohorts = cohorts.filter(c => c.status === 'Completed');
  const upcomingCohorts = cohorts.filter(c => c.status === 'Upcoming');

  return (
    <div className="page active" id="page-miscellaneous">
      {/* Header Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, var(--surface) 0%, rgba(200, 150, 62, 0.08) 100%)',
          borderLeft: '4px solid var(--konark-red)',
          marginBottom: '24px',
          padding: '24px 28px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-main)' }}>
                Miscellaneous &amp; Placement Cohort Lifecycle Operations
              </h2>
            </div>
            <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: 'var(--text-muted)', maxWidth: '820px', lineHeight: '1.5' }}>
              Control institutional placement seasons by batch year directly synchronized with the PostgreSQL database. Currently{' '}
              <strong style={{ color: 'var(--text-main)' }}>
                {activeCohorts.length > 0 ? `Batch ${activeCohorts.map(c => c.batchYear).join(', ')} is Active` : 'No cohort is currently active'}
              </strong>{' '}
              on the public Welcome Portal, with{' '}
              <strong style={{ color: 'var(--text-main)' }}>
                {completedCohorts.length} completed {completedCohorts.length === 1 ? 'batch' : 'batches'}
              </strong>{' '}
              ({completedCohorts.map(c => c.batchYear).join(', ') || 'none'}) preserved for official NAAC/NBA compliance audits, and{' '}
              <strong style={{ color: 'var(--text-main)' }}>
                {upcomingCohorts.length} upcoming {upcomingCohorts.length === 1 ? 'batch' : 'batches'}
              </strong>{' '}
              in preparation.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleRefreshDb}
              disabled={refreshingDb}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'linear-gradient(135deg, var(--konark-red) 0%, #aa463e 100%)',
                color: '#fff',
                border: 'none',
              }}
              title="Synchronize live state with PostgreSQL database"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10" />
                <polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              <span>{refreshingDb ? 'Syncing...' : 'Sync with Database'}</span>
            </button>
            <button
              className="btn btn-outline btn-sm"
              onClick={handleClearCache}
              disabled={clearingCache}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <span>{clearingCache ? 'Flushing...' : 'Flush Runtime Cache'}</span>
            </button>
          </div>
        </div>
      </div>


      {/* Cohort Lifecycle Management Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
            Institutional Placement Batches
          </h3>

          {/* Add / Initialize Cohort */}
          <form onSubmit={handleAddNewCohort} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="number"
              placeholder="e.g. 2029"
              value={newBatchYear}
              onChange={e => setNewBatchYear(e.target.value)}
              style={{ width: '110px', padding: '6px 10px', fontSize: '12.5px' }}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={!newBatchYear || loadingBatch}>
              + Initialize Cohort
            </button>
          </form>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '18px' }}>
          {cohorts.map((c) => {
            const isActive = c.status === 'Active';
            const isCompleted = c.status === 'Completed';
            const isUpcoming = c.status === 'Upcoming';

            const statusColor = isActive
              ? '#10b981'
              : isCompleted
              ? 'var(--konark-red)'
              : 'var(--konark-gold)';

            const statusBg = isActive
              ? 'rgba(16, 185, 129, 0.1)'
              : isCompleted
              ? 'rgba(135, 55, 49, 0.1)'
              : 'rgba(200, 150, 62, 0.1)';

            return (
              <div
                key={c.batchYear}
                className="card"
                style={{
                  padding: '20px',
                  borderTop: `4px solid ${statusColor}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: 'var(--shadow-card)',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Graduation Cohort
                      </div>
                      <h4 style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: 800, color: 'var(--text-main)' }}>
                        Batch {c.batchYear}
                      </h4>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {c.cohortName}
                      </div>
                    </div>

                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '16px',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        background: statusBg,
                        color: statusColor,
                        border: `1px solid ${statusColor}40`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: statusColor }}></span>
                      {c.status.toUpperCase()}
                    </span>
                  </div>

                  <div style={{ fontSize: '12px', color: 'var(--text-main)', fontWeight: 600, marginBottom: '14px', background: 'var(--surface-alt)', padding: '8px 12px', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Lifecycle: </span>
                    {c.placementStatus}
                  </div>

                  {/* Cohort Live Metrics */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '16px', textAlign: 'center' }}>
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border-light)', padding: '8px 4px', borderRadius: '6px' }}>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>CANDIDATES</div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
                        {c.totalRegistered || 0}
                      </div>
                    </div>
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border-light)', padding: '8px 4px', borderRadius: '6px' }}>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>PLACED</div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>
                        {c.totalPlaced || 0}
                      </div>
                    </div>
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border-light)', padding: '8px 4px', borderRadius: '6px' }}>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>SUCCESS RATE</div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--konark-red)', marginTop: '2px' }}>
                        {c.placementRate || 0}%
                      </div>
                    </div>
                  </div>

                  {c.remarks && (
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: '16px', lineHeight: '1.4' }}>
                      &ldquo;{c.remarks}&rdquo;
                    </div>
                  )}
                </div>

                {/* Lifecycle Controls & Actions */}
                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {isCompleted && (
                    <div style={{ width: '100%', padding: '10px 12px', background: 'rgba(135, 55, 49, 0.08)', border: '1px solid rgba(135, 55, 49, 0.25)', borderRadius: '6px' }}>
                      <div style={{ color: 'var(--konark-red)', fontWeight: 800, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>Concluded &amp; Archived for NAAC/NBA Audits</span>
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.4 }}>
                        {c.totalPlaced || 0} confirmed offers finalized ({c.placementRate || 0}% placement rate out of {c.totalRegistered || 0} candidates). {c.remarks || 'Regular cycle concluded. Candidates with standing backlogs transition to subsequent active placement drives.'}
                      </div>
                    </div>
                  )}

                  {isActive && (
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '11.5px', color: '#065f46', background: 'rgba(16, 185, 129, 0.1)', padding: '6px 10px', borderRadius: '4px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                        {c.remarks || `Active recruitment season ongoing (${c.totalRegistered || 0} registered candidates, ${c.totalPlaced || 0} confirmed offers secured).`}
                      </div>
                      <button
                        className="btn btn-sm btn-outline"
                        style={{ borderColor: 'var(--konark-red)', color: 'var(--konark-red)', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                        onClick={() => handleEndCohort(c.batchYear)}
                        disabled={loadingBatch === c.batchYear}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="4" y="4" width="16" height="16" rx="2" />
                        </svg>
                        <span>{loadingBatch === c.batchYear ? 'Updating...' : 'End / Conclude Season'}</span>
                      </button>
                    </div>
                  )}

                  {isUpcoming && (
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--surface-alt)', padding: '8px 10px', borderRadius: '4px', border: '1px solid var(--border-light)' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '3px' }}>Pre-Placement Preparation Stage</div>
                        <div>{c.remarks || 'Profile KYC verification, aptitude mock assessments, and corporate bootcamps active.'}</div>
                      </div>
                      <button
                        className="btn btn-sm"
                        style={{ background: '#10b981', color: '#fff', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                        onClick={() => handleStartCohort(c.batchYear)}
                        disabled={loadingBatch === c.batchYear}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                        <span>{loadingBatch === c.batchYear ? 'Updating...' : 'Start Placement Season'}</span>
                      </button>
                    </div>
                  )}

                  {/* Card Management Controls: Edit & Delete */}
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', paddingTop: '6px', borderTop: '1px dashed var(--border-light)' }}>
                    {isCompleted && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        style={{ fontSize: '11px', padding: '4px 8px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => handleStartCohort(c.batchYear)}
                        disabled={loadingBatch === c.batchYear}
                        title="Reactivate placement season for this batch"
                      >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="23 4 23 10 17 10" />
                          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                        </svg>
                        <span>Reactivate</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      style={{ fontSize: '11px', padding: '4px 8px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      onClick={() => handleStartCohortEdit(c)}
                      title="Edit cohort title, lifecycle label, and remarks in database"
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                      <span>Edit Details</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      style={{ fontSize: '11px', padding: '4px 8px', borderColor: '#ef4444', color: '#ef4444', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      onClick={() => handleDeleteCohort(c.batchYear)}
                      disabled={loadingBatch === c.batchYear}
                      title="Permanently delete this cohort from database"
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Institutional Placement Brochure Management Card */}
      <div
        className="card"
        style={{
          background: 'var(--surface)',
          borderTop: '4px solid var(--konark-red)',
          marginBottom: '24px',
          padding: '24px 28px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--konark-red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-main)' }}>
                Institutional Placement Brochure Management
              </h3>
            </div>
            <p style={{ margin: '4px 0 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Manage, publish, update metadata, archive, and delete official CUPGS Placement Brochures accessible to corporate recruiters on the public Welcome Portal.
            </p>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '9999px',
              fontSize: '11px',
              fontWeight: 700,
              background: 'rgba(16, 185, 129, 0.12)',
              color: '#059669',
              border: '1px solid rgba(16, 185, 129, 0.3)',
            }}
          >
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span>
            Live on Public Portal
          </span>
        </div>

        {/* Top Section: Active Overview & Upload Form */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '28px' }}>
          {/* Active Brochure Overview */}
          <div
            style={{
              background: 'var(--surface-alt)',
              border: '1.5px solid var(--border-light)',
              borderRadius: '10px',
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--konark-gold)', fontWeight: 800, letterSpacing: '0.04em', marginBottom: '6px' }}>
                Active Published Brochure
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-main)', marginBottom: '10px' }}>
                {brochureInfo?.title || 'CUPGS, BPUT, Odisha - Institutional Placement Brochure'}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                <div>
                  <span style={{ display: 'block', fontSize: '10.5px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>File Name</span>
                  <strong style={{ color: 'var(--text-main)' }}>{brochureInfo?.fileName || 'CUPGS_Placement_Brochure.pdf'}</strong>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '10.5px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>File Size</span>
                  <strong style={{ color: 'var(--text-main)' }}>{brochureInfo?.formattedSize || '32.97 MB'}</strong>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '10.5px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Academic Cohort</span>
                  <strong style={{ color: 'var(--text-main)' }}>{brochureInfo?.academicYear || '2026-2027'}</strong>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '10.5px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Last Updated</span>
                  <strong style={{ color: 'var(--text-main)' }}>
                    {brochureInfo?.updatedAt ? new Date(brochureInfo.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Current Season'}
                  </strong>
                </div>
              </div>
            </div>

            <a
              href="/api/brochures/download"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
              style={{
                borderColor: 'var(--konark-red)',
                color: 'var(--konark-red)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '8px 14px',
                fontSize: '12px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Download / Preview Active PDF</span>
            </a>
          </div>

          {/* Upload & Update Brochure Form (Main Admin) */}
          <div
            style={{
              background: 'var(--surface-alt)',
              border: '1.5px solid var(--border-light)',
              borderRadius: '10px',
              padding: '18px 20px',
            }}
          >
            <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--konark-red)', fontWeight: 800, letterSpacing: '0.04em', marginBottom: '6px' }}>
              Publish Updated Brochure
            </div>
            <p style={{ margin: '0 0 14px 0', fontSize: '11.5px', color: 'var(--text-muted)' }}>
              Select a new brochure PDF from your system. Uploading automatically archives the previous brochure and updates the live public download link immediately.
            </p>

            <form onSubmit={handleBrochureUpload}>
              <div style={{ marginBottom: '10px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
                  Select PDF File * (.pdf only)
                </label>
                <input
                  type="file"
                  id="brochure-file-input"
                  accept="application/pdf"
                  onChange={e => setBrochureFile(e.target.files[0] || null)}
                  style={{
                    width: '100%',
                    padding: '7px 10px',
                    fontSize: '11.5px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-light)',
                    background: 'var(--surface)',
                    color: 'var(--text-main)',
                  }}
                  disabled={uploadingBrochure || !isMainAdmin}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '10px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
                    Brochure Title
                  </label>
                  <input
                    type="text"
                    value={brochureTitle}
                    onChange={e => setBrochureTitle(e.target.value)}
                    placeholder="e.g. CUPGS Placement Brochure"
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      fontSize: '11.5px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-light)',
                      background: 'var(--surface)',
                      color: 'var(--text-main)',
                    }}
                    disabled={uploadingBrochure || !isMainAdmin}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={brochureYear}
                    onChange={e => setBrochureYear(e.target.value)}
                    placeholder="2026-2027"
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      fontSize: '11.5px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-light)',
                      background: 'var(--surface)',
                      color: 'var(--text-main)',
                    }}
                    disabled={uploadingBrochure || !isMainAdmin}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={uploadingBrochure || !brochureFile || !isMainAdmin}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, var(--konark-red) 0%, #aa463e 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '9px 14px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: uploadingBrochure || !brochureFile || !isMainAdmin ? 'not-allowed' : 'pointer',
                  opacity: uploadingBrochure || !brochureFile || !isMainAdmin ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <span>{uploadingBrochure ? 'Uploading & Updating Database...' : 'Upload & Publish New Brochure'}</span>
              </button>
              {!isMainAdmin && (
                <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '4px', textAlign: 'center' }}>
                  * Authorization restricted: Main Admin only.
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Row Format: Brochure Repository & Archived Editions */}
        <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div>
              <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--text-main)' }}>
                Brochure Repository &amp; Archived Editions
              </h4>
              <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                Row-by-row archive of active and historical placement brochures. Update metadata, switch active version, or delete obsolete editions.
              </p>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--surface-alt)', padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--border-light)' }}>
              Total Records: {allBrochures.length || (brochureInfo ? 1 : 0)}
            </span>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid var(--border-light)', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--surface-alt)', borderBottom: '1.5px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Document / Title</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Cohort</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>File Size</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700, textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Last Modified</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(allBrochures.length > 0 ? allBrochures : (brochureInfo ? [brochureInfo] : [])).map((b, idx) => {
                  const isActive = b.isActive || (brochureInfo && brochureInfo.id === b.id);
                  const isCurrentAction = actionLoadingId === b.id;

                  return (
                    <tr
                      key={b.id || idx}
                      style={{
                        borderBottom: '1px solid var(--border-light)',
                        background: isActive ? 'rgba(16, 185, 129, 0.03)' : 'transparent',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      {/* Document Details */}
                      <td style={{ padding: '12px 14px', maxWidth: '300px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '12.5px', marginBottom: '2px' }}>
                          {b.title || 'Institutional Placement Brochure'}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                          {b.fileName || 'CUPGS_Placement_Brochure.pdf'}
                        </div>
                      </td>

                      {/* Cohort */}
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        <span style={{ padding: '3px 8px', borderRadius: '4px', background: 'var(--surface-alt)', border: '1px solid var(--border-light)', fontSize: '11.5px', fontWeight: 600, color: 'var(--text-main)' }}>
                          {b.academicYear || '2026-2027'}
                        </span>
                      </td>

                      {/* File Size */}
                      <td style={{ padding: '12px 14px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {b.formattedSize || (b.fileSize ? `${(b.fileSize / (1024 * 1024)).toFixed(2)} MB` : '32.97 MB')}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '12px 14px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {isActive ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 8px',
                              borderRadius: '9999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              background: 'rgba(16, 185, 129, 0.12)',
                              color: '#059669',
                              border: '1px solid rgba(16, 185, 129, 0.3)',
                            }}
                          >
                            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#10b981' }}></span>
                            Active
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 8px',
                              borderRadius: '9999px',
                              fontSize: '11px',
                              fontWeight: 600,
                              background: 'var(--surface-alt)',
                              color: 'var(--text-muted)',
                              border: '1px solid var(--border-light)',
                            }}
                          >
                            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--text-muted)' }}></span>
                            Archived
                          </span>
                        )}
                      </td>

                      {/* Last Modified */}
                      <td style={{ padding: '12px 14px', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontSize: '11.5px' }}>
                        {b.updatedAt ? new Date(b.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Current Season'}
                      </td>

                      {/* Row Actions */}
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                          {/* Download */}
                          <a
                            href={b.id ? BrochureAPI.getDownloadUrlById(b.id) : '/api/brochures/download'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-outline"
                            style={{
                              fontSize: '11px',
                              padding: '4px 8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              textDecoration: 'none',
                            }}
                            title="Download Brochure PDF"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="7 10 12 15 17 10" />
                              <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                            <span>Download</span>
                          </a>

                          {/* Edit / Update Metadata */}
                          <button
                            type="button"
                            onClick={() => handleStartEdit(b)}
                            disabled={!isMainAdmin || isCurrentAction}
                            className="btn btn-sm btn-outline"
                            style={{
                              fontSize: '11px',
                              padding: '4px 8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                            title="Update Brochure Title & Cohort"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                            <span>Update</span>
                          </button>

                          {/* Toggle Active / Archive Status */}
                          {isActive ? (
                            <button
                              type="button"
                              onClick={() => handleArchive(b.id)}
                              disabled={!isMainAdmin || isCurrentAction}
                              className="btn btn-sm btn-outline"
                              style={{
                                fontSize: '11px',
                                padding: '4px 8px',
                                borderColor: 'var(--konark-gold)',
                                color: 'var(--konark-gold)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                              title="Archive Active Brochure"
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="21 8 21 21 3 21 3 8" />
                                <rect x="1" y="3" width="22" height="5" />
                                <line x1="10" y1="12" x2="14" y2="12" />
                              </svg>
                              <span>Archive</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleActivate(b.id)}
                              disabled={!isMainAdmin || isCurrentAction}
                              className="btn btn-sm"
                              style={{
                                fontSize: '11px',
                                padding: '4px 8px',
                                background: '#10b981',
                                color: '#ffffff',
                                border: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                              title="Set and Publish as Active Brochure"
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              <span>Set Active</span>
                            </button>
                          )}

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDelete(b.id, b.fileName || b.title)}
                            disabled={!isMainAdmin || isCurrentAction}
                            className="btn btn-sm btn-outline"
                            style={{
                              fontSize: '11px',
                              padding: '4px 8px',
                              borderColor: '#ef4444',
                              color: '#ef4444',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                            title="Permanently Delete Brochure"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Edit Brochure Modal */}
        {editingBrochure && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              background: 'rgba(0, 0, 0, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '20px',
            }}
          >
            <div
              className="card"
              style={{
                width: '100%',
                maxWidth: '480px',
                background: 'var(--surface)',
                borderTop: '4px solid var(--konark-red)',
                padding: '24px',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
                    Update Brochure Metadata
                  </h4>
                  <p style={{ margin: '4px 0 0 0', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    File: <strong style={{ color: 'var(--text-main)' }}>{editingBrochure.fileName}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingBrochure(null)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: '16px',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                  title="Close modal"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveEdit}>
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '5px' }}>
                    Brochure Title
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: '12.5px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-light)',
                      background: 'var(--surface-alt)',
                      color: 'var(--text-main)',
                    }}
                  />
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '5px' }}>
                    Academic Cohort Year
                  </label>
                  <input
                    type="text"
                    value={editYear}
                    onChange={e => setEditYear(e.target.value)}
                    required
                    placeholder="e.g. 2026-2027"
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: '12.5px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-light)',
                      background: 'var(--surface-alt)',
                      color: 'var(--text-main)',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setEditingBrochure(null)}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '7px 14px' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={actionLoadingId === editingBrochure.id}
                    style={{
                      padding: '7px 16px',
                      background: 'linear-gradient(135deg, var(--konark-red) 0%, #aa463e 100%)',
                      color: '#fff',
                      border: 'none',
                    }}
                  >
                    {actionLoadingId === editingBrochure.id ? 'Saving Changes...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

        {/* Edit Cohort Modal */}
        {editingCohort && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              background: 'rgba(0, 0, 0, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '20px',
            }}
          >
            <div
              className="card"
              style={{
                width: '100%',
                maxWidth: '520px',
                background: 'var(--surface)',
                borderTop: '4px solid var(--konark-red)',
                padding: '24px',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
                    Edit Placement Cohort - Batch {editingCohort.batchYear}
                  </h4>
                  <p style={{ margin: '4px 0 0 0', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    Update database records for this graduation cohort. Changes will immediately sync to the Welcome Portal and transition protocol.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCohort(null)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: '16px',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                  title="Close modal"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveCohortEdit}>
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '5px' }}>
                    Cohort Name / Designation
                  </label>
                  <input
                    type="text"
                    value={cohortEditName}
                    onChange={e => setCohortEditName(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: '12.5px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-light)',
                      background: 'var(--surface-alt)',
                      color: 'var(--text-main)',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '10px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '5px' }}>
                      Lifecycle Label
                    </label>
                    <input
                      type="text"
                      value={cohortEditPlacementStatus}
                      onChange={e => setCohortEditPlacementStatus(e.target.value)}
                      placeholder="e.g. In Progress (Active Season)"
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: '12.5px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-light)',
                        background: 'var(--surface-alt)',
                        color: 'var(--text-main)',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '5px' }}>
                      Cohort Status
                    </label>
                    <select
                      value={cohortEditStatus}
                      onChange={e => setCohortEditStatus(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: '12.5px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-light)',
                        background: 'var(--surface-alt)',
                        color: 'var(--text-main)',
                      }}
                    >
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                      <option value="Upcoming">Upcoming</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '5px' }}>
                    Institutional Remarks / Protocol Notes
                  </label>
                  <textarea
                    rows={3}
                    value={cohortEditRemarks}
                    onChange={e => setCohortEditRemarks(e.target.value)}
                    placeholder="Official remarks, recruitment notes, or compliance status..."
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-light)',
                      background: 'var(--surface-alt)',
                      color: 'var(--text-main)',
                      resize: 'vertical',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setEditingCohort(null)}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '7px 14px' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={savingCohort}
                    style={{
                      padding: '7px 16px',
                      background: 'linear-gradient(135deg, var(--konark-red) 0%, #aa463e 100%)',
                      color: '#fff',
                      border: 'none',
                    }}
                  >
                    {savingCohort ? 'Saving Changes...' : 'Save to Database'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      {/* Dynamic Institutional Cohort Transition Protocol Advisory */}
      <div className="card" style={{ padding: '20px 24px', background: 'var(--surface-alt)', borderLeft: '4px solid var(--konark-gold)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
          <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 800, color: 'var(--text-main)' }}>
            Institutional Cohort Transition Protocol
          </h4>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              color: 'var(--text-muted)',
              background: 'var(--surface)',
              padding: '3px 8px',
              borderRadius: '9999px',
              border: '1px solid var(--border-light)',
            }}
          >
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span>
            PostgreSQL Live Sync
          </span>
        </div>

        <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: '1.7' }}>
          {cohorts.map((c) => {
            const statusColor = c.status === 'Active' ? '#10b981' : c.status === 'Completed' ? 'var(--konark-red)' : 'var(--konark-gold)';

            return (
              <li key={c.batchYear} style={{ marginBottom: '6px' }}>
                <strong style={{ color: 'var(--text-main)' }}>Batch {c.batchYear} ({c.cohortName}):</strong> Marked as{' '}
                <em style={{ fontWeight: 700, color: statusColor, fontStyle: 'normal' }}>
                  {c.status}
                </em>{' '}
                &mdash; <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{c.placementStatus}</span>.{' '}
                {c.status === 'Completed' ? (
                  <span>
                    All industrial internships and institutional placements ({c.totalPlaced || 0} confirmed offers, {c.placementRate || 0}% placement rate out of {c.totalRegistered || 0} candidates) are finalized. {c.remarks || 'Their data is permanently preserved for official NAAC/NBA compliance audits.'}
                  </span>
                ) : c.status === 'Active' ? (
                  <span>
                    This cohort is currently in prime placement season with {c.totalRegistered || 0} registered candidates ({c.totalPlaced || 0} confirmed placements secured). {c.remarks || 'Active recruitment drives and corporate allocations are processing in real time.'}
                  </span>
                ) : (
                  <span>
                    {c.remarks || 'Pre-placement onboarding phase: profile KYC verification, aptitude mock assessments, and corporate bootcamps active.'} ({c.totalRegistered || 0} candidates registered).
                  </span>
                )}
              </li>
            );
          })}
          <li style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed var(--border-light)' }}>
            <strong style={{ color: 'var(--text-main)' }}>Public Welcome Page Sync:</strong> Real-time synchronization active. Any cohort lifecycle transition or brochure update committed here instantly updates the public Welcome Portal banner, statistics, and recruiter download links directly from the PostgreSQL database without requiring a redeployment.
          </li>
        </ul>
      </div>
    </div>
  );
}

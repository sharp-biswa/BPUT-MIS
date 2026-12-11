import { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { InternshipDrivesAPI, InternshipApplicationsAPI, StudentsAPI } from '../services/api';
import InternshipDriveModal from '../components/Modals/InternshipDriveModal';
import CandidateDossier from '../components/Common/CandidateDossier';
import { exportToExcel, exportToPDF, exportToWord } from '../services/exportService';

export default function InternshipDrives() {
  const { isMainAdmin, currentUser, showToast } = useApp();

  // Normalize HOD's assigned department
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

  // Active Main Tab: 'drives' or 'applications'
  // Default to 'applications' for Sub-Admin HoD so they directly see their department queue!
  const [activeTab, setActiveTab] = useState(isMainAdmin ? 'drives' : 'applications');

  // Drives state
  const [drives, setDrives] = useState([]);
  const [loadingDrives, setLoadingDrives] = useState(true);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [editingDrive, setEditingDrive] = useState(null);

  // Applications state
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);

  // Filters for Drives
  const [driveSearch, setDriveSearch] = useState('');
  const [driveStatusFilter, setDriveStatusFilter] = useState('');
  const [driveBranchFilter, setDriveBranchFilter] = useState('');

  // Filters for Applications
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('');
  const [appDriveFilter, setAppDriveFilter] = useState('');
  const [appBranchFilter, setAppBranchFilter] = useState(userDeptBranch || '');

  // Dossier Modal state
  const [dossierStudent, setDossierStudent] = useState(null);
  const [dossierLoading, setDossierLoading] = useState(false);

  // Review & Sanction action modals
  const [reviewModalApp, setReviewModalApp] = useState(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewActionType, setReviewActionType] = useState('Recommend'); // 'Recommend' or 'Reject'
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [sanctionModalApp, setSanctionModalApp] = useState(null);
  const [sanctionRemarks, setSanctionRemarks] = useState('');
  const [sanctionAutoEnroll, setSanctionAutoEnroll] = useState(true);
  const [sanctionSubmitting, setSanctionSubmitting] = useState(false);

  // Export dropdown
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef(null);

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

  // Load Drives & Applications
  const loadData = async () => {
    try {
      setLoadingDrives(true);
      const drvs = await InternshipDrivesAPI.getAll();
      setDrives(Array.isArray(drvs) ? drvs : []);
    } catch (e) {
      console.warn('Could not load drives:', e.message);
    } finally {
      setLoadingDrives(false);
    }

    try {
      setLoadingApps(true);
      const apps = await InternshipApplicationsAPI.getAll();
      setApplications(Array.isArray(apps) ? apps : []);
    } catch (e) {
      console.warn('Could not load applications:', e.message);
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered Drives
  const filteredDrives = useMemo(() => {
    return drives.filter(d => {
      if (driveStatusFilter && d.status !== driveStatusFilter) return false;
      if (driveBranchFilter) {
        const b = (d.eligibleBranches || d.department || '').toUpperCase();
        if (!b.includes(driveBranchFilter) && !b.includes('ALL')) return false;
      }
      if (driveSearch.trim()) {
        const q = driveSearch.toLowerCase();
        const comp = (d.company || '').toLowerCase();
        const role = (d.role || '').toLowerCase();
        const desc = (d.description || '').toLowerCase();
        if (!comp.includes(q) && !role.includes(q) && !desc.includes(q)) return false;
      }
      return true;
    });
  }, [drives, driveSearch, driveStatusFilter, driveBranchFilter]);

  // Filtered Applications
  const filteredApplications = useMemo(() => {
    return applications.filter(a => {
      // HoD Department restriction
      const effectiveBranch = userDeptBranch || appBranchFilter;
      if (effectiveBranch && a.department !== effectiveBranch) return false;

      // Drive filter
      if (appDriveFilter && String(a.driveId) !== String(appDriveFilter)) return false;

      // Status filter
      if (appStatusFilter) {
        if (appStatusFilter === 'Pending HoD' && a.hodStatus !== 'Pending') return false;
        if (appStatusFilter === 'Recommended HoD' && a.hodStatus !== 'Recommended') return false;
        if (appStatusFilter === 'Approved Officer' && a.placementStatus !== 'Approved') return false;
        if (appStatusFilter === 'Rejected' && a.status !== 'Rejected by HoD' && a.status !== 'Rejected by Placement Officer') return false;
      }

      // Search query
      if (appSearch.trim()) {
        const q = appSearch.toLowerCase();
        const name = (a.studentName || '').toLowerCase();
        const reg = (a.regNo || '').toLowerCase();
        const comp = (a.company || '').toLowerCase();
        const role = (a.driveRole || '').toLowerCase();
        if (!name.includes(q) && !reg.includes(q) && !comp.includes(q) && !role.includes(q)) return false;
      }

      return true;
    });
  }, [applications, userDeptBranch, appBranchFilter, appDriveFilter, appStatusFilter, appSearch]);

  // Metrics for counters
  const counts = useMemo(() => {
    const activeDrivesCount = drives.filter(d => d.status === 'Active').length;
    const totalApps = applications.length;
    const pendingHod = applications.filter(a => a.hodStatus === 'Pending').length;
    const approvedOfficer = applications.filter(a => a.placementStatus === 'Approved').length;
    return {
      activeDrivesCount,
      totalApps,
      pendingHod,
      approvedOfficer,
    };
  }, [drives, applications]);

  // Handle Drive save (Create or Update)
  const handleSaveDrive = async (formData) => {
    if (editingDrive?.id) {
      await InternshipDrivesAPI.update(editingDrive.id, formData);
      showToast(`Drive updated: ${formData.company}`, '✓', 'success');
    } else {
      await InternshipDrivesAPI.create(formData);
      showToast(`Campus drive published: ${formData.company}`, '✓', 'success');
    }
    loadData();
  };

  // Handle Drive delete
  const handleDeleteDrive = async (id, company) => {
    if (window.confirm(`Delete the internship drive for "${company}"?`)) {
      await InternshipDrivesAPI.remove(id);
      showToast(`Drive deleted: ${company}`, '✓', 'success');
      loadData();
    }
  };

  // Open Dossier for candidate
  const handleOpenDossier = async (application) => {
    setDossierLoading(true);
    setDossierStudent(null);
    try {
      const data = await InternshipApplicationsAPI.getStudentDossier(application.id);
      if (data?.student) {
        setDossierStudent({
          ...data.student,
          applicationData: application,
          driveData: data.drive,
        });
      } else {
        // Fallback placeholder object if student row is minimal
        setDossierStudent({
          name: application.studentName,
          regno: application.regNo,
          branch: application.department,
          cgpa: application.cgpa,
          activeBacklogs: application.backlogs,
          email: application.email,
          phone: application.phone,
          applicationData: application,
        });
      }
    } catch (err) {
      showToast('Could not fetch student dossier: ' + err.message, '!', 'error');
    } finally {
      setDossierLoading(false);
    }
  };

  // Submit HoD Recommendation
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModalApp) return;
    setReviewSubmitting(true);
    try {
      await InternshipApplicationsAPI.hodReview(reviewModalApp.id, {
        action: reviewActionType,
        remarks: reviewRemarks,
      });
      showToast(
        reviewActionType === 'Recommend'
          ? `Candidate recommended: ${reviewModalApp.studentName}`
          : `Application rejected: ${reviewModalApp.studentName}`,
        '✓',
        'success'
      );
      setReviewModalApp(null);
      setReviewRemarks('');
      loadData();
    } catch (err) {
      showToast('Review failed: ' + err.message, '!', 'error');
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Submit Placement Officer Sanction & Signature
  const handleSanctionSubmit = async (e) => {
    e.preventDefault();
    if (!sanctionModalApp) return;
    setSanctionSubmitting(true);
    try {
      await InternshipApplicationsAPI.placementSanction(sanctionModalApp.id, {
        action: 'Approve',
        remarks: sanctionRemarks,
        autoEnrollTracker: sanctionAutoEnroll,
      });
      showToast(`Official sanction & sign-off granted for ${sanctionModalApp.studentName}!`, '✓', 'success');
      setSanctionModalApp(null);
      setSanctionRemarks('');
      loadData();
    } catch (err) {
      showToast('Sanction failed: ' + err.message, '!', 'error');
    } finally {
      setSanctionSubmitting(false);
    }
  };

  // Export applications to Excel/PDF
  const handleExportApplications = (format) => {
    const title = 'CUPGS BPUT - Official Internship Drive Student Applications';
    const subtitle = `Generated on ${new Date().toLocaleDateString('en-IN')} • Total: ${filteredApplications.length} Candidates`;
    const headers = ['Reg. No', 'Candidate Name', 'Discipline', 'Company', 'Role', 'CGPA', 'HoD Clearance', 'T&P Sanction', 'Approval Ref'];
    const rows = filteredApplications.map(a => [
      a.regNo || '—',
      a.studentName || '—',
      a.department || '—',
      a.company || '—',
      a.driveRole || '—',
      a.cgpa != null ? a.cgpa : '—',
      a.hodStatus || 'Pending',
      a.placementStatus || 'Pending',
      a.approvalRefNo || '—',
    ]);

    const excelData = filteredApplications.map(a => ({
      'Reg. No': a.regNo || '—',
      'Candidate Name': a.studentName || '—',
      'Discipline': a.department || '—',
      'Company': a.company || '—',
      'Role': a.driveRole || '—',
      'CGPA': a.cgpa != null ? a.cgpa : '—',
      'HoD Clearance': a.hodStatus || 'Pending',
      'HoD Remarks': a.hodRemarks || '—',
      'T&P Sanction': a.placementStatus || 'Pending',
      'Signed By': a.signedByOfficer || '—',
      'Approval Ref': a.approvalRefNo || '—',
      'Applied Date': a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-IN') : '—',
    }));

    if (format === 'excel') {
      exportToExcel({
        data: excelData,
        headers,
        sheetName: 'InternshipApplications',
        filename: 'CUPGS_Internship_Applications.xlsx',
      });
      showToast('Exported to Excel (.xlsx)', '✓', 'success');
    } else if (format === 'pdf') {
      exportToPDF({
        title,
        subtitle,
        headers,
        rows,
        filename: 'CUPGS_Internship_Applications.pdf',
        orientation: 'landscape',
      });
      showToast('Exported to PDF (.pdf)', '✓', 'success');
    } else if (format === 'word') {
      exportToWord({
        title,
        subtitle,
        headers,
        rows,
        filename: 'CUPGS_Internship_Applications.docx',
      });
      showToast('Exported to Word (.docx)', '✓', 'success');
    }
  };

  return (
    <div className="page active" id="page-internship-drives">
      {/* Page Title & Context Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--primary)', letterSpacing: '0.05em' }}>
              Directorate of Training &amp; Placement
            </span>
            <span>•</span>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
              {isMainAdmin ? 'Central Placement Secretariat' : `Department of ${userDeptBranch || currentUser?.department || 'Engineering'}`}
            </span>
          </div>
          <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)', margin: '4px 0 0 0', fontSize: '22px' }}>
            Campus Internship Drives &amp; Dossier Clearance
          </h2>
        </div>

        {/* Quick Tabs Toggle */}
        <div style={{ display: 'flex', background: 'var(--surface)', padding: '4px', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--border-light)' }}>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'drives' ? 'btn-primary' : 'btn-outline'}`}
            style={{ border: 'none', borderRadius: 'var(--radius-sm)', padding: '6px 16px', fontWeight: 700 }}
            onClick={() => setActiveTab('drives')}
          >
            🏢 Campus Hosted Drives ({counts.activeDrivesCount})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'applications' ? 'btn-primary' : 'btn-outline'}`}
            style={{ border: 'none', borderRadius: 'var(--radius-sm)', padding: '6px 16px', fontWeight: 700 }}
            onClick={() => setActiveTab('applications')}
          >
            📋 Student Applications &amp; Clearance ({applications.length})
            {counts.pendingHod > 0 && (
              <span style={{ marginLeft: '6px', background: '#ef4444', color: '#fff', fontSize: '10px', padding: '1px 6px', borderRadius: '999px', fontWeight: 800 }}>
                {counts.pendingHod} New
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Metric Cards Banner */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px', marginBottom: '20px' }}>
        <div className="card" style={{ padding: '14px 18px', borderLeft: '4px solid var(--primary)' }}>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
            Active Campus Drives
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary)', marginTop: '4px' }}>
            {counts.activeDrivesCount}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Broadcasting live on Welcome Page
          </div>
        </div>

        <div className="card" style={{ padding: '14px 18px', borderLeft: '4px solid #c8963e' }}>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
            Total Applications Received
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#92400e', marginTop: '4px' }}>
            {counts.totalApps}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Registered via student portal cards
          </div>
        </div>

        <div className="card" style={{ padding: '14px 18px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
            Pending HoD Clearance
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#b45309', marginTop: '4px' }}>
            {counts.pendingHod}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Awaiting academic dossier review
          </div>
        </div>

        <div className="card" style={{ padding: '14px 18px', borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
            Officially Sanctioned &amp; Signed
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#047857', marginTop: '4px' }}>
            {counts.approvedOfficer}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Vetted with T&amp;P institutional sign-off
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          TAB 1: CAMPUS HOSTED INTERNSHIP DRIVES
          ══════════════════════════════════════════════════ */}
      {activeTab === 'drives' && (
        <div>
          {/* Controls bar */}
          <div className="card" style={{ padding: '14px', marginBottom: '18px' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: '1 1 240px' }}>
                <input
                  type="text"
                  placeholder="Search company, technical role, description..."
                  value={driveSearch}
                  onChange={e => setDriveSearch(e.target.value)}
                  style={{ width: '100%', margin: 0, fontSize: '13px' }}
                />
              </div>

              <select
                value={driveBranchFilter}
                onChange={e => setDriveBranchFilter(e.target.value)}
                style={{ minWidth: '160px' }}
              >
                <option value="">All Disciplines</option>
                <option value="CSE">CSE</option>
                <option value="ECE">ECE</option>
                <option value="EE">EE</option>
                <option value="ME">ME</option>
                <option value="CE">CE</option>
              </select>

              <select
                value={driveStatusFilter}
                onChange={e => setDriveStatusFilter(e.target.value)}
                style={{ minWidth: '140px' }}
              >
                <option value="">All Statuses</option>
                <option value="Active">Active (Live)</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Expired">Expired</option>
                <option value="Closed">Closed</option>
              </select>

              {isMainAdmin && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ marginLeft: 'auto', padding: '8px 16px', fontWeight: 800 }}
                  onClick={() => {
                    setEditingDrive(null);
                    setDriveModalOpen(true);
                  }}
                >
                  + Host Internship Drive
                </button>
              )}
            </div>
          </div>

          {/* Drives Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
            {filteredDrives.map(d => (
              <div
                key={d.id}
                className="card"
                style={{
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  borderTop: `4px solid ${d.status === 'Active' ? 'var(--primary)' : '#94a3b8'}`,
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16.5px', color: 'var(--primary)', fontWeight: 800 }}>
                      {d.company}
                    </h3>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text)', marginTop: '2px' }}>
                      {d.role}
                    </div>
                  </div>
                  <span
                    className={`tag ${
                      d.status === 'Active'
                        ? 'tag-placed'
                        : d.status === 'Upcoming'
                        ? 'tag-eligible'
                        : 'tag-noteligible'
                    }`}
                  >
                    {d.status}
                  </span>
                </div>

                <div style={{ fontSize: '11px', color: '#873731', fontWeight: 800, marginBottom: '10px' }}>
                  Target: {d.eligibleBranches || d.department || 'All CUPGS Disciplines'}
                </div>

                <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5', flex: 1, marginBottom: '14px' }}>
                  {d.description || 'Campus corporate research internship sanctioned under BPUT MoU scheme.'}
                </p>

                {d.eligibility && (
                  <div style={{ fontSize: '11.5px', background: 'rgba(0,0,0,0.03)', padding: '6px 10px', borderRadius: '4px', marginBottom: '12px' }}>
                    <strong>Eligibility:</strong> {d.eligibility}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11.5px', marginBottom: '14px', borderTop: '1px solid var(--border-light)', paddingTop: '10px' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Stipend: </span>
                    <strong style={{ color: d.stipend > 0 ? '#059669' : 'inherit' }}>
                      {d.stipendText || (d.stipend > 0 ? `₹${d.stipend.toLocaleString()}/mo` : 'Unpaid')}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Duration: </span>
                    <span>{d.duration || '8 Weeks'}</span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Mode: </span>
                    <span>{d.workMode || 'On-site'}</span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Deadline: </span>
                    <span style={{ color: 'var(--rose-dark)', fontWeight: 700 }}>
                      {d.applicationDeadline ? new Date(d.applicationDeadline).toLocaleDateString('en-IN') : 'Open'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '11.5px', fontWeight: 700 }}
                    onClick={() => {
                      setAppDriveFilter(String(d.id));
                      setActiveTab('applications');
                    }}
                  >
                    👥 {d.applicantCount || 0} Student Applicants
                  </button>

                  {isMainAdmin && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 10px', fontSize: '11px' }}
                        onClick={() => {
                          setEditingDrive(d);
                          setDriveModalOpen(true);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 10px', fontSize: '11px', color: 'var(--rose-dark)' }}
                        onClick={() => handleDeleteDrive(d.id, d.company)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {filteredDrives.length === 0 && !loadingDrives && (
            <div className="card" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
              <h4>No internship drives found matching your criteria</h4>
              <p style={{ fontSize: '13px', marginTop: '6px' }}>
                {isMainAdmin ? 'Click "+ Host Internship Drive" to post a new campus opportunity.' : 'Check back as the Directorate posts new campus drives.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 2: STUDENT APPLICATIONS & HOD CLEARANCE
          ══════════════════════════════════════════════════ */}
      {activeTab === 'applications' && (
        <div>
          {/* Sub-Admin HoD Announcement Notice */}
          {!isMainAdmin && userDeptBranch && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 18px',
                background: 'rgba(135, 55, 49, 0.08)',
                borderRadius: 'var(--radius-md)',
                border: '1.5px solid var(--primary)',
                marginBottom: '16px',
              }}
            >
              <div>
                <strong style={{ color: 'var(--primary)', fontSize: '13.5px' }}>
                  🎓 Department of {userDeptBranch} — Candidate Academic Dossier Clearance Queue
                </strong>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#6b554e' }}>
                  Click any candidate's <strong>Registration Number</strong> to toggle and verify their full BPUT academic dossier, SGPA progression, and backlogs before recommending to the Central Placement Officer.
                </p>
              </div>
              <span className="tag tag-placed" style={{ fontWeight: 800 }}>
                HoD Portal Active
              </span>
            </div>
          )}

          {/* Filter Toolbar */}
          <div className="card" style={{ padding: '14px', marginBottom: '18px' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: '1 1 240px' }}>
                <input
                  type="text"
                  placeholder="Search candidate name, reg no, company..."
                  value={appSearch}
                  onChange={e => setAppSearch(e.target.value)}
                  style={{ width: '100%', margin: 0, fontSize: '13px' }}
                />
              </div>

              {isMainAdmin && (
                <select
                  value={appBranchFilter}
                  onChange={e => setAppBranchFilter(e.target.value)}
                  style={{ minWidth: '150px' }}
                >
                  <option value="">All Disciplines</option>
                  <option value="CSE">CSE</option>
                  <option value="ECE">ECE</option>
                  <option value="EE">EE</option>
                  <option value="ME">ME</option>
                  <option value="CE">CE</option>
                </select>
              )}

              <select
                value={appDriveFilter}
                onChange={e => setAppDriveFilter(e.target.value)}
                style={{ minWidth: '160px' }}
              >
                <option value="">All Hosted Drives</option>
                {drives.map(d => (
                  <option key={d.id} value={d.id}>{d.company} — {d.role}</option>
                ))}
              </select>

              <select
                value={appStatusFilter}
                onChange={e => setAppStatusFilter(e.target.value)}
                style={{ minWidth: '170px' }}
              >
                <option value="">All Clearance Stages</option>
                <option value="Pending HoD">Pending HoD Clearance</option>
                <option value="Recommended HoD">Recommended by HoD</option>
                <option value="Approved Officer">Officially Sanctioned &amp; Signed</option>
                <option value="Rejected">Rejected</option>
              </select>

              {(appSearch || appStatusFilter || appDriveFilter || (isMainAdmin && appBranchFilter)) && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setAppSearch('');
                    setAppStatusFilter('');
                    setAppDriveFilter('');
                    if (isMainAdmin) setAppBranchFilter('');
                  }}
                >
                  Clear Filters
                </button>
              )}

              {/* Export menu */}
              <div style={{ position: 'relative', marginLeft: 'auto' }} ref={exportMenuRef}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowExportMenu(!showExportMenu)}
                >
                  📥 Export Roster ({filteredApplications.length})
                </button>

                {showExportMenu && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: '100%',
                      marginTop: '4px',
                      background: 'var(--surface)',
                      border: '1.5px solid var(--border-light)',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                      zIndex: 50,
                      minWidth: '180px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => { handleExportApplications('excel'); setShowExportMenu(false); }}
                      style={{ width: '100%', padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '12px' }}
                    >
                      Export to Excel (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={() => { handleExportApplications('pdf'); setShowExportMenu(false); }}
                      style={{ width: '100%', padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '12px' }}
                    >
                      Export to PDF (.pdf)
                    </button>
                    <button
                      type="button"
                      onClick={() => { handleExportApplications('word'); setShowExportMenu(false); }}
                      style={{ width: '100%', padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '12px' }}
                    >
                      Export to Word (.docx)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Applications Data Table */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrapper" style={{ maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Registration No</th>
                    <th>Candidate</th>
                    <th>Discipline</th>
                    <th>Target Internship Drive</th>
                    <th>CGPA / Standing</th>
                    <th>Applied Date</th>
                    <th>HoD Clearance</th>
                    <th>T&amp;P Sanction &amp; Sign</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications.length > 0 ? (
                    filteredApplications.map(app => (
                      <tr key={app.id}>
                        {/* Registration Number - Clickable Dossier Trigger */}
                        <td>
                          <button
                            type="button"
                            onClick={() => handleOpenDossier(app)}
                            title="Click to inspect Candidate Academic Dossier"
                            style={{
                              background: 'rgba(135, 55, 49, 0.08)',
                              border: '1px solid var(--primary)',
                              borderRadius: '4px',
                              padding: '3px 8px',
                              cursor: 'pointer',
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              color: 'var(--primary)',
                              fontSize: '12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <span>{app.regNo}</span>
                            <span style={{ fontSize: '10px' }}>🔍</span>
                          </button>
                        </td>

                        {/* Candidate Name */}
                        <td>
                          <div style={{ fontWeight: 700 }}>{app.studentName}</div>
                          {app.email && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{app.email}</div>}
                        </td>

                        {/* Discipline */}
                        <td>
                          <span className={`tag tag-${(app.department || 'cse').toLowerCase()}`}>
                            {app.department}
                          </span>
                        </td>

                        {/* Target Drive */}
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{app.company}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{app.driveRole}</div>
                        </td>

                        {/* CGPA & Backlogs */}
                        <td>
                          <div style={{ fontWeight: 800, color: app.cgpa >= 7.5 ? '#059669' : app.cgpa >= 6.5 ? '#d97706' : '#dc2626' }}>
                            {app.cgpa != null ? `${Number(app.cgpa).toFixed(2)} CGPA` : '—'}
                          </div>
                          <div style={{ fontSize: '11px', color: app.backlogs > 0 ? '#ef4444' : '#10b981', fontWeight: 600 }}>
                            {app.backlogs > 0 ? `${app.backlogs} Active Backlog(s)` : '0 Backlogs'}
                          </div>
                        </td>

                        {/* Applied Date */}
                        <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {app.createdAt ? new Date(app.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                        </td>

                        {/* HoD Clearance Status */}
                        <td>
                          <span
                            className={`tag ${
                              app.hodStatus === 'Recommended'
                                ? 'tag-placed'
                                : app.hodStatus === 'Rejected'
                                ? 'tag-noteligible'
                                : 'tag-eligible'
                            }`}
                            title={app.hodRemarks || 'Pending HoD evaluation'}
                          >
                            {app.hodStatus === 'Recommended' ? '✓ Recommended' : app.hodStatus === 'Rejected' ? '✕ Rejected' : '⏳ Pending'}
                          </span>
                          {app.hodRemarks && (
                            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '2px', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              "{app.hodRemarks}"
                            </div>
                          )}
                        </td>

                        {/* Placement Officer Sanction & Signature */}
                        <td>
                          <span
                            className={`tag ${
                              app.placementStatus === 'Approved'
                                ? 'tag-placed'
                                : app.placementStatus === 'Rejected'
                                ? 'tag-noteligible'
                                : 'tag-eligible'
                            }`}
                            title={app.signedByOfficer ? `Signed by: ${app.signedByOfficer} (${app.approvalRefNo})` : 'Pending Placement Officer sanction'}
                          >
                            {app.placementStatus === 'Approved' ? '✓ Sanctioned & Signed' : app.placementStatus === 'Rejected' ? '✕ Declined' : '⏳ Pending'}
                          </span>
                          {app.approvalRefNo && (
                            <div style={{ fontSize: '10px', fontFamily: 'monospace', color: 'var(--primary)', marginTop: '2px', fontWeight: 700 }}>
                              {app.approvalRefNo}
                            </div>
                          )}
                        </td>

                        {/* Actions */}
                        <td>
                          <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: '4px 8px', fontSize: '11px' }}
                              onClick={() => handleOpenDossier(app)}
                              title="Inspect full student academic dossier"
                            >
                              Dossier
                            </button>

                            {/* Sub-Admin (HoD) recommendation button */}
                            {(!isMainAdmin || userDeptBranch) && app.hodStatus === 'Pending' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ padding: '4px 8px', fontSize: '11px' }}
                                onClick={() => {
                                  setReviewModalApp(app);
                                  setReviewActionType('Recommend');
                                  setReviewRemarks('Academic record verified. Eligible and recommended for campus internship.');
                                }}
                              >
                                HoD Clearance
                              </button>
                            )}

                            {/* Placement Officer Sanction & Signature button */}
                            {isMainAdmin && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{
                                  padding: '4px 8px',
                                  fontSize: '11px',
                                  background: app.placementStatus === 'Approved' ? '#047857' : 'var(--primary)',
                                  color: '#fff',
                                }}
                                onClick={() => {
                                  setSanctionModalApp(app);
                                  setSanctionRemarks(app.placementRemarks || 'Vetted by CUPGS Directorate of Training & Placement under BPUT institutional placement guidelines.');
                                  setSanctionAutoEnroll(true);
                                }}
                              >
                                {app.placementStatus === 'Approved' ? '✓ Resign / View' : '✍️ Sanction & Sign'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-muted)' }}>
                        {loadingApps ? 'Loading applications from database...' : 'No student applications found for this criteria.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          MODAL: INTERNSHIP DRIVE CREATION / EDITING
          ══════════════════════════════════════════════════ */}
      {driveModalOpen && (
        <InternshipDriveModal
          isOpen={driveModalOpen}
          initialData={editingDrive}
          onClose={() => setDriveModalOpen(false)}
          onSave={handleSaveDrive}
        />
      )}

      {/* ══════════════════════════════════════════════════
          MODAL: HOD CLEARANCE & RECOMMENDATION
          ══════════════════════════════════════════════════ */}
      {reviewModalApp && (
        <div className="modal-overlay open" onClick={() => setReviewModalApp(null)}>
          <div className="modal-box" style={{ maxWidth: '520px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0, color: 'var(--primary)', fontFamily: 'var(--font-heading)' }}>
                Department HoD Academic Clearance
              </h3>
              <button className="modal-close" onClick={() => setReviewModalApp(null)}>✕</button>
            </div>

            <form onSubmit={handleReviewSubmit} style={{ padding: '16px' }}>
              <div style={{ background: 'rgba(135, 55, 49, 0.05)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '14px', fontSize: '12.5px' }}>
                <div><strong>Candidate:</strong> {reviewModalApp.studentName} ({reviewModalApp.regNo})</div>
                <div><strong>Department:</strong> {reviewModalApp.department}</div>
                <div><strong>Applied For:</strong> {reviewModalApp.company} — {reviewModalApp.driveRole}</div>
                <div><strong>Academic Standing:</strong> {reviewModalApp.cgpa != null ? `${reviewModalApp.cgpa} CGPA` : 'N/A'} • {reviewModalApp.backlogs || 0} Backlog(s)</div>
              </div>

              <div className="input-group" style={{ marginBottom: '12px' }}>
                <label>Clearance Decision *</label>
                <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 700, color: '#059669' }}>
                    <input
                      type="radio"
                      name="actionType"
                      checked={reviewActionType === 'Recommend'}
                      onChange={() => {
                        setReviewActionType('Recommend');
                        setReviewRemarks('Academic record verified. Eligible and recommended for campus internship.');
                      }}
                    />
                    Recommend for Internship
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 700, color: '#dc2626' }}>
                    <input
                      type="radio"
                      name="actionType"
                      checked={reviewActionType === 'Reject'}
                      onChange={() => {
                        setReviewActionType('Reject');
                        setReviewRemarks('Academic eligibility criteria not fulfilled.');
                      }}
                    />
                    Decline / Reject
                  </label>
                </div>
              </div>

              <div className="input-group">
                <label>Department Remarks &amp; Clearance Notes *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Enter remarks regarding candidate's academic standing, discipline, and internship clearance..."
                  value={reviewRemarks}
                  onChange={e => setReviewRemarks(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setReviewModalApp(null)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn ${reviewActionType === 'Recommend' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ color: reviewActionType === 'Reject' ? '#dc2626' : undefined }}
                  disabled={reviewSubmitting}
                >
                  {reviewSubmitting ? 'Submitting...' : `Confirm ${reviewActionType}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          MODAL: PLACEMENT OFFICER SANCTION & SIGNATURE
          ══════════════════════════════════════════════════ */}
      {sanctionModalApp && (
        <div className="modal-overlay open" onClick={() => setSanctionModalApp(null)}>
          <div className="modal-box" style={{ maxWidth: '560px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ margin: 0, color: 'var(--primary)', fontFamily: 'var(--font-heading)' }}>
                  Placement Officer Sanction &amp; Institutional Sign-off
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                  Centralized institutional clearance by BPUT CUPGS Directorate of Training &amp; Placement.
                </p>
              </div>
              <button className="modal-close" onClick={() => setSanctionModalApp(null)}>✕</button>
            </div>

            <form onSubmit={handleSanctionSubmit} style={{ padding: '16px' }}>
              <div style={{ background: 'rgba(200, 150, 62, 0.08)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '14px', fontSize: '12.5px', border: '1px solid rgba(200, 150, 62, 0.3)' }}>
                <div><strong>Candidate:</strong> {sanctionModalApp.studentName} (Reg: {sanctionModalApp.regNo})</div>
                <div><strong>Company &amp; Role:</strong> {sanctionModalApp.company} — {sanctionModalApp.driveRole}</div>
                <div>
                  <strong>HoD Clearance Status:</strong>{' '}
                  <span className={`tag ${sanctionModalApp.hodStatus === 'Recommended' ? 'tag-placed' : 'tag-eligible'}`} style={{ padding: '2px 6px', fontSize: '11px' }}>
                    {sanctionModalApp.hodStatus || 'Pending'}
                  </span>
                  {sanctionModalApp.hodRemarks && <span> ({sanctionModalApp.hodRemarks})</span>}
                </div>
              </div>

              <div className="input-group" style={{ marginBottom: '14px' }}>
                <label>Institutional Sanction Remarks</label>
                <textarea
                  rows={3}
                  required
                  value={sanctionRemarks}
                  onChange={e => setSanctionRemarks(e.target.value)}
                  placeholder="Official approval remarks sanctioned under university placement statutes..."
                />
              </div>

              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px dashed #cbd5e1', marginBottom: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '12.5px' }}>
                  <input
                    type="checkbox"
                    checked={sanctionAutoEnroll}
                    onChange={e => setSanctionAutoEnroll(e.target.checked)}
                    style={{ marginTop: '3px' }}
                  />
                  <div>
                    <strong>Automatically Enroll in Central Internship Tracker</strong>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Creates an authorized active engagement in the Internship Tracker (/internships) with mentor sign-off.
                    </div>
                  </div>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Signatory: <strong>{currentUser?.name || 'Placement Officer'}</strong>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setSanctionModalApp(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={sanctionSubmitting}>
                    {sanctionSubmitting ? 'Signing...' : '✍️ Execute Official Sanction & Sign'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          MODAL: STUDENT ACADEMIC DOSSIER VIEWER
          ══════════════════════════════════════════════════ */}
      {dossierLoading && (
        <div className="modal-overlay open">
          <div className="modal-box" style={{ padding: '36px', textAlign: 'center', maxWidth: '300px' }}>
            <div style={{ fontSize: '24px', marginBottom: '10px' }}>⏳</div>
            <h4>Retrieving Academic Dossier...</h4>
          </div>
        </div>
      )}

      {dossierStudent && (
        <div className="modal-overlay open" onClick={() => setDossierStudent(null)}>
          <div
            className="modal-box"
            style={{ maxWidth: '960px', width: '95%', maxHeight: '92vh', overflowY: 'auto', padding: '20px' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1.5px solid var(--border-light)', paddingBottom: '10px' }}>
              <div>
                <span className="tag tag-placed" style={{ fontWeight: 800, fontSize: '11px' }}>
                  Master Academic Dossier Record
                </span>
                <h3 style={{ margin: '4px 0 0 0', fontFamily: 'var(--font-heading)', color: 'var(--primary)' }}>
                  {dossierStudent.name} ({dossierStudent.regno || dossierStudent.regNo})
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setDossierStudent(null)}
              >
                ✕ Close Dossier
              </button>
            </div>

            {/* Candidate Dossier Component */}
            <CandidateDossier
              student={dossierStudent}
              onClose={() => setDossierStudent(null)}
              showActions={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}

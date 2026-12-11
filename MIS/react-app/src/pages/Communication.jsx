import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import MessagePreviewModal from '../components/Modals/MessagePreviewModal';
import StudentFilterBar from '../components/Common/StudentFilterBar';
import { filterStudentsList, INITIAL_STUDENT_FILTERS } from '../utils/studentFilter';

export default function Communication() {
  const {
    students,
    messageLogs,
    broadcastMessage,
    approveBroadcast,
    rejectBroadcast,
    globalBatch,
    isMainAdmin,
    currentUser,
    showToast,
  } = useApp();

  const [channel, setChannel] = useState('email');
  const [audienceMode, setAudienceMode] = useState('all');
  const [filters, setFilters] = useState(INITIAL_STUDENT_FILTERS);
  const [selectedStudentIds, setSelectedStudentIds] = useState(new Set());
  const [expandedReqId, setExpandedReqId] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const targetStudentId = searchParams.get('studentId');

  // Local candidate search within Broadcast page (does not disturb any other page)
  const [candidateSearch, setCandidateSearch] = useState('');

  // Local message history filters within Broadcast page (does not disturb any other page)
  const [historySearch, setHistorySearch] = useState('');
  const [historyChannel, setHistoryChannel] = useState('');
  const [historyStatus, setHistoryStatus] = useState('');

  // Expandable & Resizable Candidate Box State
  const [candidateListHeight, setCandidateListHeight] = useState(180);
  const [isCandidateListExpanded, setIsCandidateListExpanded] = useState(false);
  const [isHorizontalExpanded, setIsHorizontalExpanded] = useState(false);
  const [isHoveringBottomEdge, setIsHoveringBottomEdge] = useState(false);
  const [isHoveringRightEdge, setIsHoveringRightEdge] = useState(false);
  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const startHeightRef = useRef(180);

  const handleMouseDownResize = (e) => {
    e.preventDefault();
    isDraggingRef.current = true;
    startYRef.current = e.clientY;
    startHeightRef.current = candidateListHeight;

    const handleMouseMove = (moveEvent) => {
      if (!isDraggingRef.current) return;
      const deltaY = moveEvent.clientY - startYRef.current;
      const newHeight = Math.max(140, Math.min(750, startHeightRef.current + deltaY));
      setCandidateListHeight(newHeight);
      setIsCandidateListExpanded(newHeight > 220);
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const toggleCandidateListExpand = () => {
    if (isCandidateListExpanded) {
      setCandidateListHeight(180);
      setIsCandidateListExpanded(false);
    } else {
      setCandidateListHeight(450);
      setIsCandidateListExpanded(true);
    }
  };

  // Resolved candidate when navigating directly from Drilldown or selected in Broadcast
  const focusedStudent = useMemo(() => {
    if (!targetStudentId) return null;
    return students.find(s => String(s.id) === String(targetStudentId)) || null;
  }, [targetStudentId, students]);

  const [subject, setSubject] = useState('Campus Recruitment Drive Notification: Immediate Action Required');
  const [body, setBody] = useState(
    'Dear Student,\n\nPlease be advised that the upcoming recruitment drive schedule has been finalized. Ensure your official documentation, academic transcripts, and updated CV are ready for verification in the portal.\n\nTraining & Placement Cell\nConstituent College • BPUT'
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  // Set candidate personalized defaults when in focused candidate mode
  useEffect(() => {
    if (focusedStudent) {
      setSubject(`Placement Notification — ${focusedStudent.name} (${focusedStudent.regno})`);
      setBody(
        `Dear ${focusedStudent.name},\n\nPlease review your updated academic dossier and placement records in the university portal. Contact the Training & Placement Cell if you have any questions.\n\nTraining & Placement Cell\nConstituent College • BPUT`
      );
      setSelectedStudentIds(new Set([focusedStudent.id]));
    }
  }, [focusedStudent]);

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

  // Department-scoped & Cohort-scoped student pool (CSE HOD -> only CSE candidates; Topbar Cohort -> only that batch)
  const scopedStudents = useMemo(() => {
    let pool = students;
    if (userDeptBranch) {
      pool = pool.filter(s => s.branch === userDeptBranch);
    }
    if (globalBatch) {
      pool = pool.filter(s => String(s.passYear || s.batch) === String(globalBatch));
    }
    return pool;
  }, [students, userDeptBranch, globalBatch]);

  // Matching students filtered by Global Topbar Cohort + Student Filters + Audience Cohort + Local Candidate Search
  const matchingStudents = useMemo(() => {
    if (focusedStudent) {
      return [focusedStudent];
    }
    let list = filterStudentsList(students, filters, userDeptBranch);

    // 1. Topbar Cohort / Batch filter
    if (globalBatch) {
      list = list.filter(s => String(s.passYear || s.batch) === String(globalBatch));
    }

    // 2. Audience Cohort Filter
    if (audienceMode === 'placed') {
      list = list.filter(s => s.status === 'Placed');
    } else if (audienceMode === 'unplaced') {
      list = list.filter(s => s.status !== 'Placed');
    }

    // 3. Local Candidate Search
    if (candidateSearch.trim()) {
      const q = candidateSearch.toLowerCase();
      list = list.filter(s =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.regno && s.regno.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.branch && s.branch.toLowerCase().includes(q))
      );
    }

    return list;
  }, [students, filters, userDeptBranch, audienceMode, focusedStudent, candidateSearch, globalBatch]);

  // Keep selectedStudentIds aligned whenever matching criteria change
  useMemo(() => {
    if (focusedStudent) {
      setSelectedStudentIds(new Set([focusedStudent.id]));
    } else {
      setSelectedStudentIds(new Set(matchingStudents.map(s => s.id)));
    }
  }, [matchingStudents, focusedStudent]);

  const toggleStudent = (id) => {
    setSelectedStudentIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedStudentIds(new Set(matchingStudents.map(s => s.id)));
    } else {
      setSelectedStudentIds(new Set());
    }
  };

  // Selected target recipients
  const targetRecipients = useMemo(() => {
    return matchingStudents.filter(s => selectedStudentIds.has(s.id));
  }, [matchingStudents, selectedStudentIds]);

  const recipientCount = targetRecipients.length;

  // Pending approval requests for Main Admin
  const pendingRequests = useMemo(() => {
    return messageLogs.filter(m => m.status === 'Pending');
  }, [messageLogs]);

  // Filtered message history: Combines candidate focus, channel, status, and search filters
  const displayedMessageLogs = useMemo(() => {
    let logs = messageLogs;

    // 1. If focused on a single candidate, show THAT person's messages only
    if (focusedStudent) {
      logs = logs.filter(log => {
        let recs = [];
        try {
          recs = typeof log.recipients === 'string' ? JSON.parse(log.recipients) : (log.recipients || []);
        } catch {
          recs = [];
        }
        const matchedRecipient = Array.isArray(recs) && recs.some(r =>
          (r.id && String(r.id) === String(focusedStudent.id)) ||
          (r.regno && focusedStudent.regno && String(r.regno).toLowerCase() === String(focusedStudent.regno).toLowerCase()) ||
          (r.email && focusedStudent.email && String(r.email).toLowerCase() === String(focusedStudent.email).toLowerCase())
        );
        const matchedText =
          (log.subject && (log.subject.includes(focusedStudent.name) || (focusedStudent.regno && log.subject.includes(focusedStudent.regno)))) ||
          (log.body && (log.body.includes(focusedStudent.name) || (focusedStudent.regno && log.body.includes(focusedStudent.regno))));
        return matchedRecipient || matchedText;
      });
    }

    // 2. Channel filter
    if (historyChannel) {
      logs = logs.filter(l => l.channel?.toLowerCase() === historyChannel.toLowerCase());
    }

    // 3. Status filter
    if (historyStatus) {
      logs = logs.filter(l => l.status === historyStatus);
    }

    // 4. Text Search
    if (historySearch.trim()) {
      const q = historySearch.toLowerCase();
      logs = logs.filter(l =>
        (l.subject && l.subject.toLowerCase().includes(q)) ||
        (l.body && l.body.toLowerCase().includes(q)) ||
        (l.senderName && l.senderName.toLowerCase().includes(q)) ||
        (l.rejectionReason && l.rejectionReason.toLowerCase().includes(q)) ||
        (typeof l.recipients === 'string' && l.recipients.toLowerCase().includes(q)) ||
        (Array.isArray(l.recipients) && l.recipients.some(r => (r.name && r.name.toLowerCase().includes(q)) || (r.regno && r.regno.toLowerCase().includes(q))))
      );
    }

    return logs;
  }, [messageLogs, focusedStudent, historyChannel, historyStatus, historySearch]);

  const templates = [
    {
      name: 'Drive Notification',
      subject: 'Recruitment Drive Announcement: Comprehensive Schedule & Eligibility',
      body: 'Dear Candidate,\n\nA new campus placement drive has been registered for your eligible discipline. Check your eligibility criteria and submit your candidacy before the designated deadline.\n\nRegards,\nPlacement Officer',
    },
    {
      name: 'Document Verification',
      subject: 'Mandatory Action: Academic Credential Verification Deadline',
      body: 'Dear Candidate,\n\nPlease verify your 10th, 12th, and B.Tech semester marksheets in your student dossier. Discrepancies may affect your recruitment shortlist.\n\nRegards,\nT&P Cell',
    },
    {
      name: 'Interview Shortlist',
      subject: 'Congratulations: Shortlisted for Technical Interview Round',
      body: 'Dear Candidate,\n\nYou have successfully cleared the preliminary assessment round! Your interview schedule has been dispatched. Please report in formal corporate attire.\n\nRegards,\nPlacement Office',
    },
    {
      name: 'Training Attendance',
      subject: 'Notice: Mandatory Attendance for Skill Development Bootcamp',
      body: 'Dear Student,\n\nAttendance in the ongoing corporate readiness & coding module is strictly tracked. Consistent presence is mandatory to remain eligible for upcoming placement drives.\n\nRegards,\nTraining Cell',
    },
  ];

  const whatsappTemplates = [
    {
      name: 'Drive Alert',
      body: 'Dear {name}, registration for the upcoming campus recruitment drive is now live for {branch} students. Please confirm your participation in the portal.',
    },
    {
      name: 'Technical Interview',
      body: 'Hello {name}, your technical interview for campus placement has been scheduled. Please report in formal corporate attire with required marksheets.',
    },
    {
      name: 'Academic Credentials',
      body: 'Hello {name} ({regno}), please submit your verified academic credentials and research certificates to the T&P cell before the deadline.',
    },
    {
      name: 'Bootcamp Attendance',
      body: 'Dear {name}, mandatory corporate readiness training is underway. Regular attendance is required to maintain placement drive eligibility.',
    },
  ];

  const activeTemplates = channel === 'whatsapp' ? whatsappTemplates : templates;

  const applyTemplate = (tpl) => {
    if (channel === 'email') setSubject(tpl.subject || '');
    setBody(tpl.body);
    showToast(`Loaded ${channel.toUpperCase()} template: ${tpl.name}`, '✓', 'info');
  };

  const handleSubmit = async () => {
    if (!body.trim()) {
      showToast('Message body cannot be empty', '!', 'error');
      return;
    }

    if (recipientCount === 0) {
      showToast('Please select at least one recipient candidate before submitting.', '!', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      await broadcastMessage({
        channel,
        subject: channel === 'email' ? subject : undefined,
        body,
        message: body,
        recipientCount,
        recipients: targetRecipients.map(s => ({
          id: s.id,
          name: s.name,
          email: s.email,
          mobile: s.mobile,
          regno: s.regno,
          branch: userDeptBranch || s.branch,
          cgpa: s.cgpa,
          batch: s.passYear || s.batch,
          whatsappOptIn: s.whatsappOptIn !== false,
        })),
      });
    } catch (err) {
      showToast(err.message || 'Error processing request', '!', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id) => {
    setProcessingId(id);
    try {
      await approveBroadcast(id);
    } catch (err) {
      showToast(err.message || 'Failed to approve broadcast', '!', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Enter reason for rejection (optional):', '');
    if (reason === null) return; // User cancelled
    setProcessingId(id);
    try {
      await rejectBroadcast(id, reason);
    } catch (err) {
      showToast(err.message || 'Failed to reject broadcast', '!', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="page active" id="page-communicate">
      {/* DIRECT CANDIDATE FOCUS BANNER */}
      {focusedStudent && (
        <div
          className="card"
          style={{
            marginBottom: '20px',
            padding: '16px 20px',
            background: 'linear-gradient(135deg, rgba(200, 150, 62, 0.12), rgba(135, 55, 49, 0.08))',
            border: '1.5px solid var(--konark-gold, #c8963e)',
            borderRadius: 'var(--radius-lg, 12px)',
            boxShadow: '0 4px 16px rgba(200, 150, 62, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-main)' }}>
                  Direct Candidate Messaging: {focusedStudent.name}
                </span>
                <span className="tag" style={{ background: 'var(--konark-gold, #c8963e)', color: '#fff', fontSize: '11px', fontWeight: 800 }}>
                  {focusedStudent.regno}
                </span>
                <span className={`tag tag-${(focusedStudent.branch || '').toLowerCase()}`} style={{ fontSize: '11px' }}>
                  {focusedStudent.branch}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                Email: <strong>{focusedStudent.email}</strong> • Mobile: <strong>{focusedStudent.mobile || '—'}</strong> • Status: <strong>{focusedStudent.status}</strong> • Pass Year: <strong>{focusedStudent.passYear || focusedStudent.batch}</strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setSearchParams({})}
            style={{ fontWeight: 700, fontSize: '12px', borderColor: 'var(--konark-gold, #c8963e)' }}
            title="Clear single-candidate filter and show global broadcast interface"
          >
            ✕ Exit Single-Student Mode (Show All Cohorts)
          </button>
        </div>
      )}

      {/* 1. MAIN ADMIN: PENDING APPROVAL QUEUE */}
      {isMainAdmin && pendingRequests.length > 0 && (
        <div className="card" style={{ marginBottom: '24px', border: '2px solid #c8963e', background: 'rgba(200, 150, 62, 0.04)' }}>
          <div className="card-header" style={{ borderBottom: '1px solid rgba(200, 150, 62, 0.2)' }}>
            <div>
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c8963e' }}>
                HOD Broadcast Approval Queue
                <span className="nav-pill" style={{ background: '#c8963e', color: '#fff', fontSize: '11px', padding: '2px 8px' }}>
                  {pendingRequests.length} Pending
                </span>
              </div>
              <div className="card-subtitle">
                Requests submitted by departmental Sub Admins (HODs) awaiting your authorization before official dispatch
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '16px' }}>
            {pendingRequests.map(req => (
              <div
                key={req.id}
                style={{
                  background: 'var(--surface-card, #fff)',
                  border: '1px solid var(--border-light, #e2e8f0)',
                  borderRadius: 'var(--radius-md, 8px)',
                  padding: '16px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                  <div>
                    <span style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-main)' }}>
                      {req.subject || '(No Subject)'}
                    </span>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Requested by <strong>{req.senderName}</strong> ({req.senderRole}) • {req.date} • Target: <strong>{req.count} candidates</strong> ({req.channel.toUpperCase()})
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => setExpandedReqId(expandedReqId === req.id ? null : req.id)}
                      style={{ fontSize: '11px', padding: '3px 8px' }}
                    >
                      {expandedReqId === req.id ? 'Hide Candidates' : `View Candidates (${req.count})`}
                    </button>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleApprove(req.id)}
                      disabled={processingId === req.id}
                      style={{ background: 'var(--emerald-dark, #059669)', border: 'none' }}
                    >
                      {processingId === req.id ? 'Dispatching...' : '✓ Approve & Send'}
                    </button>
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => handleReject(req.id)}
                      disabled={processingId === req.id}
                      style={{ color: '#ef4444', borderColor: '#ef4444' }}
                    >
                      ✗ Reject
                    </button>
                  </div>
                </div>

                {expandedReqId === req.id && (
                  <div style={{ marginBottom: '10px', padding: '10px 14px', background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #e2e8f0)', borderRadius: '6px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase' }}>
                      Selected Recipient Candidates:
                    </div>
                    {(() => {
                      let list = [];
                      try {
                        list = typeof req.recipients === 'string' ? JSON.parse(req.recipients) : (req.recipients || []);
                      } catch { list = []; }
                      if (list.length === 0) return <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No recipient candidate records stored.</div>;
                      return (
                        <div style={{ maxHeight: '130px', overflowY: 'auto' }}>
                          <table style={{ width: '100%', fontSize: '11.5px', borderCollapse: 'collapse' }}>
                            <thead>
                              <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-light)' }}>
                                <th style={{ textAlign: 'left', padding: '3px 6px' }}>Name</th>
                                <th style={{ textAlign: 'left', padding: '3px 6px' }}>Reg No</th>
                                <th style={{ textAlign: 'left', padding: '3px 6px' }}>Dept</th>
                                <th style={{ textAlign: 'left', padding: '3px 6px' }}>CGPA</th>
                                <th style={{ textAlign: 'left', padding: '3px 6px' }}>Email</th>
                              </tr>
                            </thead>
                            <tbody>
                              {list.map((r, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <td style={{ padding: '3px 6px', fontWeight: 600 }}>{r.name}</td>
                                  <td style={{ padding: '3px 6px', color: 'var(--text-muted)' }}>{r.regno || '—'}</td>
                                  <td style={{ padding: '3px 6px' }}><span className="tag" style={{ fontSize: '10px', padding: '1px 5px' }}>{r.branch}</span></td>
                                  <td style={{ padding: '3px 6px' }}>{r.cgpa ?? '—'}</td>
                                  <td style={{ padding: '3px 6px', color: 'var(--text-muted)' }}>{r.email}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()}
                  </div>
                )}

                <div
                  style={{
                    background: 'var(--surface-alt, #f8fafc)',
                    border: '1px solid var(--border-light, #e2e8f0)',
                    borderRadius: '6px',
                    padding: '10px 14px',
                    fontSize: '12.5px',
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap',
                    color: 'var(--text-main)',
                  }}
                >
                  {req.body}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. SUB ADMIN (HOD) INFORMATIONAL NOTICE */}
      {!isMainAdmin && (
        <div
          className="card"
          style={{
            marginBottom: '20px',
            borderLeft: '4px solid #873731',
            background: 'rgba(135, 55, 49, 0.05)',
            padding: '14px 18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#873731" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <div>
              <div style={{ fontWeight: 800, fontSize: '13px', color: '#873731' }}>
                Departmental HOD Broadcast Request Workflow
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                As a Sub Admin ({currentUser?.department || 'Departmental Officer'}), your broadcast requests are routed to the Main Administrator for authorization. Upon approval, messages will be officially dispatched to the student recipients via institutional email.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. MESSAGE COMPOSER & PREVIEW */}
      <div
        className="grid-2"
        style={{
          display: 'grid',
          gridTemplateColumns: isHorizontalExpanded ? '1fr' : '1.4fr 1fr',
          gap: '20px',
          marginBottom: '24px',
          transition: 'all 0.25s ease',
        }}
      >
        {/* Message Composer */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                {isMainAdmin ? 'Omnichannel Broadcast Composer' : 'Departmental Broadcast Requisition'}
              </div>
              <div className="card-subtitle">
                {isMainAdmin
                  ? 'Dispatch verified notifications directly to student cohorts'
                  : 'Submit verified student notification requests for Main Admin authorization'}
              </div>
            </div>

            {/* Channel Switcher */}
            <div style={{ display: 'flex', gap: '6px', background: 'var(--surface-alt)', padding: '4px', borderRadius: 'var(--radius-full)' }}>
              <button
                className={`btn btn-sm ${channel === 'email' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setChannel('email')}
                style={{ borderRadius: 'var(--radius-full)', border: 'none' }}
              >
                Email
              </button>
              <button
                className={`btn btn-sm ${channel === 'whatsapp' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setChannel('whatsapp')}
                style={{ borderRadius: 'var(--radius-full)', border: 'none' }}
              >
                WhatsApp
              </button>
            </div>
          </div>

          {/* Audience Cohort Filter / Direct Candidate Notice */}
          {!focusedStudent ? (
            <>
              <div style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', margin: 0 }}>
                    Target Cohort {userDeptBranch && <span style={{ color: 'var(--primary)', textTransform: 'none' }}>({userDeptBranch} Department Assigned)</span>}
                  </label>
                  {globalBatch && (
                    <span className="tag" style={{ background: 'rgba(200, 150, 62, 0.15)', color: 'var(--primary)', fontWeight: 800, fontSize: '11px' }}>
                      Cohort: Batch {globalBatch} Active
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${audienceMode === 'all' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setAudienceMode('all')}
                  >
                    All Students ({scopedStudents.length})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${audienceMode === 'placed' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setAudienceMode('placed')}
                  >
                    Placed Candidates
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${audienceMode === 'unplaced' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setAudienceMode('unplaced')}
                  >
                    Unplaced Cohort
                  </button>
                </div>
              </div>

              {/* Global Student Filters (Course, Year, Research Paper, CGPA) */}
              <StudentFilterBar
                filters={filters}
                onChange={setFilters}
                matchingCount={matchingStudents.length}
                totalCount={scopedStudents.length}
                compact={true}
              />
            </>
          ) : (
            <div
              style={{
                marginBottom: '16px',
                padding: '12px 14px',
                background: 'var(--surface-alt, #f8fafc)',
                borderRadius: '8px',
                border: '1px solid var(--border-light, #e2e8f0)',
              }}
            >
              <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--primary, #c8963e)', textTransform: 'uppercase' }}>
                Direct Recipient Target Locked:
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '2px', color: 'var(--text-main)' }}>
                {focusedStudent.name} ({focusedStudent.regno}) • {focusedStudent.branch}
              </div>
            </div>
          )}

          {/* Candidate Selection List (Individual Student Selection) */}
          <div
            style={{
              marginBottom: '18px',
              border: '1px solid var(--border-light, #e2e8f0)',
              borderRadius: 'var(--radius-md, 8px)',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                background: 'var(--surface-alt, #f8fafc)',
                borderBottom: '1px solid var(--border-light, #e2e8f0)',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  id="select-all-students"
                  checked={matchingStudents.length > 0 && selectedStudentIds.size === matchingStudents.length}
                  onChange={e => handleSelectAll(e.target.checked)}
                  disabled={matchingStudents.length === 0}
                  style={{ cursor: 'pointer' }}
                />
                <label htmlFor="select-all-students" style={{ fontWeight: 700, fontSize: '12px', cursor: 'pointer', margin: 0 }}>
                  Select All Matching ({matchingStudents.length})
                </label>
              </div>

              {!focusedStudent && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, maxWidth: '260px', margin: '0 8px' }}>
                  <input
                    type="text"
                    placeholder="Search candidate name / reg no..."
                    value={candidateSearch}
                    onChange={e => setCandidateSearch(e.target.value)}
                    style={{
                      width: '100%',
                      fontSize: '11.5px',
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-sm, 6px)',
                      border: '1px solid var(--border-light, #e2e8f0)',
                      background: 'var(--surface, #fff)',
                    }}
                  />
                  {candidateSearch && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setCandidateSearch('')}
                      style={{ fontSize: '10px', padding: '2px 6px', height: 'auto' }}
                      title="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #e2e8f0)', fontSize: '11px' }}>
                  Matching: <strong>{matchingStudents.length}</strong>
                </span>
                <span
                  className="tag"
                  style={{
                    background: recipientCount > 0 ? 'rgba(200, 150, 62, 0.15)' : '#fee2e2',
                    color: recipientCount > 0 ? 'var(--primary, #c8963e)' : '#ef4444',
                    fontWeight: 700,
                    fontSize: '11px',
                  }}
                >
                  Selected: <strong>{recipientCount}</strong>
                </span>

                {/* Minimal Expand Controls */}
                <div style={{ display: 'inline-flex', borderRadius: 'var(--radius-sm, 6px)', border: '1px solid var(--border-light, #cbd5e1)', overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => setIsHorizontalExpanded(prev => !prev)}
                    style={{
                      background: isHorizontalExpanded ? 'var(--konark-gold, #c8963e)' : 'var(--surface, #fff)',
                      color: isHorizontalExpanded ? '#fff' : 'var(--text-main, #1e293b)',
                      border: 'none',
                      padding: '4px 9px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 700,
                      lineHeight: 1,
                    }}
                    title={isHorizontalExpanded ? 'Compact width' : 'Full width'}
                  >
                    ↔
                  </button>
                  <button
                    type="button"
                    onClick={toggleCandidateListExpand}
                    style={{
                      background: isCandidateListExpanded ? 'var(--konark-gold, #c8963e)' : 'var(--surface, #fff)',
                      color: isCandidateListExpanded ? '#fff' : 'var(--text-main, #1e293b)',
                      border: 'none',
                      borderLeft: '1px solid var(--border-light, #cbd5e1)',
                      padding: '4px 9px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 700,
                      lineHeight: 1,
                    }}
                    title={isCandidateListExpanded ? 'Compact height' : 'Expand height'}
                  >
                    {isCandidateListExpanded ? '⤡' : '⤢'}
                  </button>
                </div>
              </div>
            </div>

            <div
              style={{
                maxHeight: `${candidateListHeight}px`,
                overflowY: 'auto',
                background: 'var(--surface, #fff)',
                transition: isDraggingRef.current ? 'none' : 'max-height 0.25s ease',
              }}
            >
              {matchingStudents.length > 0 ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <tbody>
                    {matchingStudents.map(s => {
                      const isSelected = selectedStudentIds.has(s.id);
                      return (
                        <tr
                          key={s.id}
                          onClick={() => toggleStudent(s.id)}
                          style={{
                            cursor: 'pointer',
                            background: isSelected ? 'rgba(200, 150, 62, 0.05)' : 'transparent',
                            borderBottom: '1px solid var(--border-light, #f1f5f9)',
                          }}
                        >
                          <td style={{ width: '36px', padding: '6px 10px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleStudent(s.id)}
                              style={{ cursor: 'pointer' }}
                            />
                          </td>
                          <td style={{ padding: '6px 8px', fontWeight: 600, color: 'var(--text-main)' }}>
                            {s.name}
                            <span style={{ color: 'var(--text-muted)', fontSize: '11px', marginLeft: '6px' }}>
                              ({s.regno})
                            </span>
                          </td>
                          <td style={{ padding: '6px 8px' }}>
                            <span className="tag" style={{ fontSize: '10px', padding: '1px 5px' }}>{s.branch}</span>
                          </td>
                          <td style={{ padding: '6px 8px', color: 'var(--text-muted)', fontSize: '11px' }}>
                            {channel === 'whatsapp' ? (
                              <span>
                                {s.mobile || 'No Mobile'}
                                {s.whatsappOptIn !== false ? (
                                  <span className="tag" style={{ marginLeft: '6px', background: '#dcfce7', color: '#166534', fontSize: '9px', padding: '0 4px' }}>
                                    Opted-In
                                  </span>
                                ) : (
                                  <span className="tag" style={{ marginLeft: '6px', background: '#fee2e2', color: '#991b1b', fontSize: '9px', padding: '0 4px' }}>
                                    No Opt-In
                                  </span>
                                )}
                              </span>
                            ) : (
                              s.email
                            )}
                          </td>
                          <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                            <span className="tag" style={{ fontSize: '10px', padding: '1px 6px' }}>
                              CGPA {s.cgpa ?? '—'}
                            </span>
                          </td>
                          <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                            <span className={`tag ${s.status === 'Placed' ? 'tag-placed' : 'tag-eligible'}`} style={{ fontSize: '10px', padding: '1px 6px' }}>
                              {s.status}
                            </span>
                          </td>
                          <td style={{ padding: '6px 10px', textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                            {!focusedStudent ? (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setSearchParams({ studentId: s.id })}
                                style={{
                                  fontSize: '10.5px',
                                  padding: '2px 8px',
                                  height: 'auto',
                                  fontWeight: 700,
                                  borderColor: 'var(--konark-gold, #c8963e)',
                                  color: 'var(--primary, #c8963e)',
                                }}
                                title="Directly message this candidate and view their personal message history"
                              >
                                Focus
                              </button>
                            ) : (
                              <span style={{ fontSize: '11px', color: 'var(--emerald-dark, #059669)', fontWeight: 800 }}>
                                ✓ Targeted
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
                  No candidate emails found matching current filters
                  {globalBatch ? ` in Cohort Batch ${globalBatch}` : ''}
                  {filters?.minCgpa || filters?.maxCgpa ? ` (CGPA: ${filters.minCgpa || '0'} – ${filters.maxCgpa || '10'})` : ''}.
                </div>
              )}
            </div>

            {/* Right Edge Expand Handle */}
            <div
              onMouseEnter={() => setIsHoveringRightEdge(true)}
              onMouseLeave={() => setIsHoveringRightEdge(false)}
              onClick={() => setIsHorizontalExpanded(prev => !prev)}
              title={isHorizontalExpanded ? 'Compact width' : 'Full width'}
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: '10px',
                width: '6px',
                cursor: 'ew-resize',
                background: isHoveringRightEdge ? 'rgba(200, 150, 62, 0.25)' : 'transparent',
                borderRight: isHoveringRightEdge ? '2px solid var(--konark-gold, #c8963e)' : 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 5,
                transition: 'all 0.15s ease',
              }}
            >
              {isHoveringRightEdge && (
                <div style={{ width: '2px', height: '30px', background: 'var(--konark-gold, #c8963e)', borderRadius: '1px' }} />
              )}
            </div>

            {/* Bottom Edge Resize Bar (Simple & Minimal Gripper) */}
            <div
              className="box-edge-resize-bar"
              onMouseEnter={() => setIsHoveringBottomEdge(true)}
              onMouseLeave={() => setIsHoveringBottomEdge(false)}
              onMouseDown={handleMouseDownResize}
              onClick={(e) => {
                if (Math.abs(e.clientY - startYRef.current) < 3) {
                  toggleCandidateListExpand();
                }
              }}
              title={isCandidateListExpanded ? 'Compact height' : 'Expand height'}
              style={{
                height: '11px',
                background: isHoveringBottomEdge ? 'rgba(200, 150, 62, 0.15)' : 'var(--surface-alt, #f8fafc)',
                borderTop: isHoveringBottomEdge ? '1.5px solid var(--konark-gold, #c8963e)' : '1px solid var(--border-light, #e2e8f0)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'ns-resize',
                userSelect: 'none',
                transition: 'background 0.15s ease, border-color 0.15s ease',
              }}
            >
              <div
                style={{
                  width: '38px',
                  height: '3.5px',
                  borderRadius: '2px',
                  background: isHoveringBottomEdge ? 'var(--konark-gold, #c8963e)' : 'var(--border-light, #cbd5e1)',
                  transition: 'background 0.15s ease',
                }}
              />
            </div>
          </div>

          {/* Subject Field (Only for Email) */}
          {channel === 'email' && (
            <div className="field-group" style={{ marginBottom: '14px' }}>
              <label>Official Broadcast Subject *</label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="e.g. Mandatory Placement Drive Assessment"
              />
            </div>
          )}

          {/* Quick Template Shortcuts */}
          <div style={{ marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {channel === 'whatsapp' ? 'Twilio Verified WhatsApp Templates:' : 'Quick Templates:'}
              </label>
              {channel === 'whatsapp' && (
                <span style={{ fontSize: '10.5px', color: '#10b981', fontWeight: 600 }}>
                  ✓ Approved Business Messaging Format
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {activeTemplates.map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => applyTemplate(t)}
                  style={{ fontSize: '11px', padding: '4px 10px' }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          {/* Message Body */}
          <div className="field-group" style={{ marginBottom: '18px' }}>
            <label>Message Content *</label>
            <textarea
              rows="6"
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Type your announcement..."
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setPreviewOpen(true)}
            >
              Preview Message
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting || recipientCount === 0}
            >
              {submitting
                ? 'Processing...'
                : recipientCount === 0
                ? 'Select At Least 1 Recipient'
                : isMainAdmin
                ? `Dispatch Broadcast (${recipientCount})`
                : `Submit Broadcast Request (${recipientCount})`}
            </button>
          </div>
        </div>

        {/* Live Preview Box Side View */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Live Dynamic Rendering</div>
              <div className="card-subtitle">Real-time candidate experience preview</div>
            </div>
            <span
              className="tag"
              style={{
                background: channel === 'email' ? 'var(--primary-light)' : 'rgba(16, 185, 129, 0.15)',
                color: channel === 'email' ? 'var(--primary)' : 'var(--emerald-dark)',
              }}
            >
              {channel.toUpperCase()}
            </span>
          </div>

          {channel === 'email' ? (
            <div
              style={{
                background: 'var(--surface-alt)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
              }}
            >
              <div style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '10px', marginBottom: '12px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  FROM: BPUT T&amp;P Central Cell &lt;{isMainAdmin ? 'admin@mis.com' : `${currentUser?.email || 'hod@college.edu'}`}&gt;
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span>TO: <strong>{recipientCount}</strong> candidate emails ({audienceMode})</span>
                  {globalBatch && (
                    <span className="tag" style={{ fontSize: '10px', padding: '1px 6px', background: 'rgba(200, 150, 62, 0.15)', color: 'var(--primary)', fontWeight: 700 }}>
                      Batch {globalBatch}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, marginTop: '8px' }}>
                  {subject || '(No Subject Provided)'}
                </div>
              </div>
              <div style={{ whiteSpace: 'pre-wrap', fontSize: '13px', lineHeight: 1.6 }}>
                {body}
              </div>
            </div>
          ) : (
            <div
              className="wa-preview-bubble-area"
              style={{
                background: '#052e16',
                border: '1px solid #166534',
                borderRadius: 'var(--radius-md)',
                padding: '20px',
              }}
            >
              <div
                style={{
                  background: '#14532d',
                  color: '#f0fdf4',
                  padding: '12px 16px',
                  borderRadius: '12px 12px 12px 2px',
                  maxWidth: '90%',
                  fontSize: '13px',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.6,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                }}
              >
                {body}
                <div style={{ textAlign: 'right', fontSize: '10.5px', color: '#86efac', marginTop: '6px' }}>
                  12:45 PM ✓✓
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. BROADCAST TRANSMISSION AUDIT & HISTORY TABLE */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              
              {focusedStudent
                ? `Message History for ${focusedStudent.name}`
                : isMainAdmin
                ? 'Transmission Audit & Request History'
                : 'My Broadcast Requisitions & Dispatch Status'}
              {focusedStudent && (
                <span className="tag" style={{ background: 'var(--konark-gold, #c8963e)', color: '#fff', fontSize: '11px', fontWeight: 800 }}>
                  Showing Only {focusedStudent.name}'s Messages
                </span>
              )}
            </div>
            <div className="card-subtitle">
              {focusedStudent
                ? `Filtered view showing only communications and broadcasts dispatched to ${focusedStudent.name} (${focusedStudent.regno}) • ${displayedMessageLogs.length} message(s) found`
                : isMainAdmin
                ? 'Comprehensive audit trail of institutional broadcasts and sub-admin requests'
                : 'Real-time status tracking (Pending / Approved / Rejected) for your submitted requests'}
            </div>
          </div>

          {focusedStudent && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSearchParams({})}
              style={{ fontSize: '11px', padding: '4px 10px', fontWeight: 700 }}
            >
              Show All Broadcasts
            </button>
          )}
        </div>

        {/* History Table Filter Controls */}
        <div
          style={{
            padding: '12px 20px',
            background: 'var(--surface-alt, #f8fafc)',
            borderBottom: '1px solid var(--border-light, #e2e8f0)',
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', flex: 1, minWidth: '280px' }}>
            <div className="search-box" style={{ minWidth: '220px', flex: 1 }}>
              <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                type="text"
                placeholder="Search history by subject, message text, sender, candidate..."
                value={historySearch}
                onChange={e => setHistorySearch(e.target.value)}
                style={{ width: '100%', fontSize: '12.5px' }}
              />
            </div>

            <select
              className="filter-select"
              value={historyChannel}
              onChange={e => setHistoryChannel(e.target.value)}
              style={{ minWidth: '130px', fontSize: '12px' }}
            >
              <option value="">All Channels</option>
              <option value="Email">Email</option>
              <option value="WhatsApp">WhatsApp</option>
            </select>

            <select
              className="filter-select"
              value={historyStatus}
              onChange={e => setHistoryStatus(e.target.value)}
              style={{ minWidth: '140px', fontSize: '12px' }}
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending Approval</option>
              <option value="Approved">Approved &amp; Dispatched</option>
              <option value="Rejected">Rejected</option>
            </select>

            {(historySearch || historyChannel || historyStatus) && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setHistorySearch('');
                  setHistoryChannel('');
                  setHistoryStatus('');
                }}
                style={{ fontSize: '11px', padding: '4px 8px' }}
              >
                ✕ Reset Filters
              </button>
            )}
          </div>

          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
            Showing <strong>{displayedMessageLogs.length}</strong> of <strong>{messageLogs.length}</strong> transmissions
          </div>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Channel</th>
                <th>Subject / Summary</th>
                <th>Requester</th>
                <th>Recipients</th>
                <th>Status</th>
                {isMainAdmin && <th>Approval Action</th>}
              </tr>
            </thead>
            <tbody>
              {displayedMessageLogs.length > 0 ? (
                displayedMessageLogs.map((log, idx) => (
                  <tr key={log.id || idx}>
                    <td style={{ color: 'var(--text-muted)' }}>{log.date}</td>
                    <td>
                      <span
                        className="tag"
                        style={{
                          background: log.channel === 'Email' ? 'var(--primary-light)' : 'rgba(16, 185, 129, 0.15)',
                          color: log.channel === 'Email' ? 'var(--primary)' : 'var(--emerald-dark)',
                        }}
                      >
                        {log.channel}
                      </span>
                    </td>
                    <td>
                      <strong>{log.subject}</strong>
                      {log.rejectionReason && (
                        <div style={{ fontSize: '11px', color: '#ef4444', marginTop: '2px' }}>
                          Reason: {log.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: '12px', fontWeight: 600 }}>{log.senderName || 'Main Admin'}</div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{log.senderRole}</div>
                    </td>
                    <td>{log.count} candidates</td>
                    <td>
                      {log.status === 'Pending' && (
                        <span
                          className="tag"
                          style={{
                            background: '#fef3c7',
                            color: '#b45309',
                            border: '1px solid #fcd34d',
                            fontWeight: 700,
                          }}
                        >
                          Pending Approval
                        </span>
                      )}
                      {(log.status === 'Approved' || log.status === 'Sent') && (
                        <span className="tag tag-placed" style={{ fontWeight: 700 }}>
                          ✓ Approved &amp; Dispatched
                        </span>
                      )}
                      {log.status === 'Rejected' && (
                        <span
                          className="tag"
                          style={{
                            background: '#fee2e2',
                            color: '#b91c1c',
                            border: '1px solid #fca5a5',
                            fontWeight: 700,
                          }}
                          title={log.rejectionReason || 'Rejected by Main Admin'}
                        >
                          ✗ Rejected
                        </span>
                      )}
                      {log.status === 'Partial' && (
                        <span
                          className="tag"
                          style={{
                            background: '#ffedd5',
                            color: '#c2410c',
                            border: '1px solid #fed7aa',
                            fontWeight: 700,
                          }}
                        >
                          Partial ({log.successCount}/{log.count})
                        </span>
                      )}
                      {log.status === 'Failed' && (
                        <span
                          className="tag"
                          style={{
                            background: '#fee2e2',
                            color: '#b91c1c',
                            fontWeight: 700,
                          }}
                        >
                          ✗ Failed
                        </span>
                      )}
                    </td>

                    {/* Main Admin Quick Action Column */}
                    {isMainAdmin && (
                      <td>
                        {log.status === 'Pending' ? (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => handleApprove(log.id)}
                              disabled={processingId === log.id}
                              style={{ padding: '3px 8px', fontSize: '11px' }}
                            >
                              Approve
                            </button>
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={() => handleReject(log.id)}
                              disabled={processingId === log.id}
                              style={{ padding: '3px 8px', fontSize: '11px', color: '#ef4444', borderColor: '#ef4444' }}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isMainAdmin ? 7 : 6} style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-muted)' }}>
                    {focusedStudent ? (
                      <div>
                        
                        <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-main)', marginBottom: '4px' }}>
                          No Previous Messages Recorded for {focusedStudent.name}
                        </div>
                        <div style={{ fontSize: '12px' }}>
                          Use the composer above to send an official {channel.toUpperCase()} message directly to {focusedStudent.email || focusedStudent.name}.
                        </div>
                      </div>
                    ) : (
                      'No broadcast transmissions recorded yet'
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <MessagePreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        channel={channel}
        subject={subject}
        message={body}
        recipientCount={recipientCount}
        cohort={globalBatch}
        recipients={targetRecipients}
      />
    </div>
  );
}

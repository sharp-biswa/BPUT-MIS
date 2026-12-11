import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { getAvailableAcademicYears } from '../../utils/studentFilter';
import {
  calculateBputPercentage,
  AICTE_SPECIALIZATIONS,
  EDUCATIONAL_PATHWAYS,
  FACULTY_MENTORS,
  decodeBputRegNo,
} from '../../utils/bputRegexHelper';

export default function StudentModal({ isOpen, onClose, initialData }) {
  const { addStudent, updateStudent, currentUser, isMainAdmin, students } = useApp();

  const userDeptBranch = (!isMainAdmin && currentUser?.department)
    ? (currentUser.department.toUpperCase().includes('COMPUTER') || currentUser.department.toUpperCase().includes('CSE') ? 'CSE'
      : currentUser.department.toUpperCase().includes('ELECTRONIC') || currentUser.department.toUpperCase().includes('ECE') ? 'ECE'
      : currentUser.department.toUpperCase().includes('ELECTRICAL') || currentUser.department.toUpperCase().includes('EE') ? 'EE'
      : currentUser.department.toUpperCase().includes('MECHANICAL') || currentUser.department.toUpperCase().includes('ME') ? 'ME'
      : currentUser.department.toUpperCase().includes('CIVIL') || currentUser.department.toUpperCase().includes('CE') ? 'CE'
      : null)
    : null;

  const initialBranch = userDeptBranch || 'CSE';

  const [activeTab, setActiveTab] = useState('identity');
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    // Tab 1: Demographics & Identity
    name: '',
    regno: '',
    branch: initialBranch,
    specialization: AICTE_SPECIALIZATIONS[initialBranch]?.[0] || '',
    degree: 'B.Tech',
    pathway: '12th Science (Regular)',
    academicYear: 4,
    passYear: 2026,
    gender: '',
    category: '',
    fatherName: '',
    dob: '',
    mobile: '',
    email: '',
    mentor: '',
    facultyEvaluator: '',

    // Tab 2: Academic Scores & SGPAs
    tenth: '',
    twelfth: '',
    diploma: '',
    gap: 0,
    backlog: 0,
    activeBacklogs: 0,
    historicalBacklogs: 0,
    sem1Sgpa: '',
    sem2Sgpa: '',
    sem3Sgpa: '',
    sem4Sgpa: '',
    sem5Sgpa: '',
    sem6Sgpa: '',
    sem7Sgpa: '',
    sem8Sgpa: '',
    sem9Sgpa: '',
    cgpa: '',
    bputPercentage: '',
    degreeStatus: 'Eligible for Degree (On Track)',
    placementRiskStatus: 'Safe',

    // Tab 3: Technical & Research
    skills: '',
    trainingAttended: '',
    certifications: '',
    hostOrganisation: '',
    internshipsCompleted: 0,
    gateQualified: 'No',
    researchPaper: false,
    researchPublication: '',
    thesisTopic: '',

    // Tab 4: Placement & Offers
    status: 'Eligible',
    selection: '',
    pkg: '',
    jobrole: '',
    ctcTier: 'Unplaced / In Pipeline',
    baseFixedPay: '',
    offerLetterReleased: 'NA',
    pdate: '',
    companiesApplied: '',
    remarks: '',
  });

  const [calculatedAge, setCalculatedAge] = useState('');
  const [autoDetectedBadge, setAutoDetectedBadge] = useState(null);

  const computeAge = (dobString) => {
    if (!dobString) {
      setCalculatedAge('');
      return;
    }
    const birth = new Date(dobString);
    if (isNaN(birth.getTime())) return;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    setCalculatedAge(`${age} years`);
  };

  const computeCgpaAndBput = (currentForm) => {
    const isLateral = String(currentForm.pathway || '').toLowerCase().includes('diploma') || String(currentForm.pathway || '').toLowerCase().includes('lateral');
    const startSem = isLateral ? 3 : 1;
    const isFormMTech = String(currentForm.degree || '').toLowerCase().includes('m.tech') || String(currentForm.degree || '').toLowerCase().includes('mtech');
    const isExit = String(currentForm.degree || '').toLowerCase().includes('exit') || String(currentForm.pathway || '').toLowerCase().includes('exit');
    const isNormalDual = (String(currentForm.degree || '').toLowerCase().includes('dual') || String(currentForm.pathway || '').toLowerCase().includes('dual')) && !isExit;

    // Normal Dual Degree has 9 semesters; Dual Degree Exit & B.Tech have 8; M.Tech has 4
    const maxSem = isFormMTech ? 4 : (isNormalDual ? 9 : 8);

    const validVals = [];
    for (let i = startSem; i <= maxSem; i++) {
      const v = currentForm[`sem${i}Sgpa`];
      if (v !== undefined && v !== null && String(v).trim() !== '' && String(v).trim().toUpperCase() !== 'NA') {
        const num = Number(v);
        if (!isNaN(num) && num > 0) {
          validVals.push(num);
        }
      }
    }

    if (validVals.length === 0) return { cgpa: currentForm.cgpa || '', bputPct: currentForm.bputPercentage || '' };
    const sum = validVals.reduce((acc, curr) => acc + curr, 0);
    const avg = Math.round((sum / validVals.length) * 100) / 100;
    const bputPct = Math.max(0, Math.round((avg - 0.5) * 1000) / 100);
    return { cgpa: avg.toFixed(2), bputPct: bputPct.toFixed(1) };
  };

  useEffect(() => {
    if (initialData) {
      const b = initialData.branch || initialBranch;
      const rawCgpa = initialData.cgpa ?? '';
      const bputPct = rawCgpa !== '' ? calculateBputPercentage(rawCgpa) : '';

      setFormData({
        name: initialData.name || '',
        regno: initialData.regno || initialData.regNo || '',
        branch: b,
        specialization: initialData.specialization || AICTE_SPECIALIZATIONS[b]?.[0] || '',
        degree: initialData.degree || 'B.Tech',
        pathway: initialData.pathway || '12th Science (Regular)',
        academicYear: initialData.academicYear !== undefined && initialData.academicYear !== null ? Number(initialData.academicYear) : (String(initialData.degree || '').toLowerCase().includes('m.tech') ? 2 : 4),
        passYear: initialData.passYear || initialData.batch || 2026,
        gender: initialData.gender || '',
        category: initialData.category || '',
        fatherName: initialData.fatherName || '',
        dob: initialData.dob || '',
        mobile: initialData.mobile || '',
        email: initialData.email || '',
        mentor: initialData.mentor || '',
        facultyEvaluator: initialData.facultyEvaluator || '',

        tenth: initialData.tenth ?? initialData.tenthPercent ?? '',
        twelfth: initialData.twelfth ?? initialData.twelfthPercent ?? '',
        diploma: initialData.diploma ?? initialData.diplomaPercent ?? '',
        gap: initialData.gap ?? initialData.yearGap ?? 0,
        backlog: initialData.backlog ?? initialData.backlogs ?? 0,
        activeBacklogs: initialData.activeBacklogs ?? initialData.backlog ?? initialData.backlogs ?? 0,
        historicalBacklogs: initialData.historicalBacklogs ?? 0,
        sem1Sgpa: initialData.sem1Sgpa ?? '',
        sem2Sgpa: initialData.sem2Sgpa ?? '',
        sem3Sgpa: initialData.sem3Sgpa ?? '',
        sem4Sgpa: initialData.sem4Sgpa ?? '',
        sem5Sgpa: initialData.sem5Sgpa ?? '',
        sem6Sgpa: initialData.sem6Sgpa ?? '',
        sem7Sgpa: initialData.sem7Sgpa ?? '',
        sem8Sgpa: initialData.sem8Sgpa ?? '',
        sem9Sgpa: initialData.sem9Sgpa ?? '',
        cgpa: rawCgpa,
        bputPercentage: initialData.bputPercentage || bputPct,
        degreeStatus: initialData.degreeStatus || 'Eligible for Degree (On Track)',
        placementRiskStatus: initialData.placementRiskStatus || 'Safe',

        skills: initialData.skills || '',
        trainingAttended: initialData.trainingAttended || '',
        certifications: initialData.certifications || '',
        hostOrganisation: initialData.hostOrganisation || '',
        internshipsCompleted: initialData.internshipsCompleted ?? 0,
        gateQualified: initialData.gateQualified || 'No',
        researchPaper: initialData.researchPaper === true || initialData.researchPaper === 'true',
        researchPublication: initialData.researchPublication || '',
        thesisTopic: initialData.thesisTopic || '',

        status: initialData.status || initialData.detailedStatus || 'Eligible',
        selection: initialData.selection || initialData.selectedCompany || '',
        pkg: initialData.pkg ?? initialData.offeredCTC ?? '',
        jobrole: initialData.jobrole || initialData.jobRole || '',
        ctcTier: initialData.ctcTier || (Number(initialData.pkg ?? initialData.offeredCTC) > 8 ? 'Super Dream (> 8 LPA)' : Number(initialData.pkg ?? initialData.offeredCTC) >= 5 ? 'Dream (5 - 8 LPA)' : Number(initialData.pkg ?? initialData.offeredCTC) > 0 ? 'Standard (< 5 LPA)' : 'Unplaced / In Pipeline'),
        baseFixedPay: initialData.baseFixedPay ?? '',
        offerLetterReleased: initialData.offerLetterReleased || 'NA',
        pdate: initialData.pdate || initialData.offerDate || '',
        companiesApplied: initialData.companiesApplied ?? '',
        remarks: initialData.remarks || '',
      });

      const r = initialData.regno || initialData.regNo;
      if (r) {
        const decoded = decodeBputRegNo(r);
        if (decoded) setAutoDetectedBadge(decoded.badgeText);
      } else {
        setAutoDetectedBadge(null);
      }

      if (initialData.dob) {
        computeAge(initialData.dob);
      } else {
        setCalculatedAge('');
      }
      setActiveTab('identity');
    } else {
      setFormData({
        name: '',
        regno: '',
        branch: initialBranch,
        specialization: AICTE_SPECIALIZATIONS[initialBranch]?.[0] || '',
        degree: 'B.Tech',
        pathway: '12th Science (Regular)',
        academicYear: 4,
        passYear: 2026,
        gender: '',
        category: '',
        fatherName: '',
        dob: '',
        mobile: '',
        email: '',
        mentor: '',
        facultyEvaluator: '',

        tenth: '',
        twelfth: '',
        diploma: '',
        gap: 0,
        backlog: 0,
        activeBacklogs: 0,
        historicalBacklogs: 0,
        sem1Sgpa: '',
        sem2Sgpa: '',
        sem3Sgpa: '',
        sem4Sgpa: '',
        sem5Sgpa: '',
        sem6Sgpa: '',
        sem7Sgpa: '',
        sem8Sgpa: '',
        sem9Sgpa: '',
        cgpa: '',
        bputPercentage: '',
        degreeStatus: 'Eligible for Degree (On Track)',
        placementRiskStatus: 'Safe',

        skills: '',
        trainingAttended: '',
        certifications: '',
        hostOrganisation: '',
        internshipsCompleted: 0,
        gateQualified: 'No',
        researchPaper: false,
        researchPublication: '',
        thesisTopic: '',

        status: 'Eligible',
        selection: '',
        pkg: '',
        jobrole: '',
        ctcTier: 'Unplaced / In Pipeline',
        baseFixedPay: '',
        offerLetterReleased: 'NA',
        pdate: '',
        companiesApplied: '',
        remarks: '',
      });
      setCalculatedAge('');
      setAutoDetectedBadge(null);
      setActiveTab('identity');
    }
  }, [initialData, isOpen, initialBranch]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let val = type === 'checkbox' ? checked : value;
    if (name === 'academicYear') val = Number(val);
    if (name === 'researchPaper') val = value === 'true' || value === true;

    setFormData(prev => {
      const next = { ...prev, [name]: val };

      // 1. Auto-detection from BPUT Registration Number
      if (name === 'regno') {
        const decoded = decodeBputRegNo(val);
        if (decoded) {
          next.degree = decoded.degree;
          next.pathway = decoded.pathway;
          next.passYear = decoded.passYear;
          next.academicYear = decoded.academicYearsMax;
          setAutoDetectedBadge(decoded.badgeText);

          if (!prev.email || prev.email.includes('@bput.ac.in')) {
            next.email = `${val.trim().toLowerCase()}@bput.ac.in`;
          }
        } else {
          setAutoDetectedBadge(null);
        }
      }

      // 2. Auto-calculation of Cumulative CGPA & BPUT Percentage when SGPAs or Pathway change
      if (name.startsWith('sem') && name.endsWith('Sgpa')) {
        const { cgpa, bputPct } = computeCgpaAndBput(next);
        next.cgpa = cgpa;
        next.bputPercentage = bputPct;
      }

      // 3. Direct CGPA manual change updates BPUT Percentage
      if (name === 'cgpa') {
        const pct = calculateBputPercentage(val);
        next.bputPercentage = pct !== null ? pct : '';
      }

      // 4. Branch Change Cascades
      if (name === 'branch') {
        next.specialization = AICTE_SPECIALIZATIONS[val]?.[0] || '';
      }

      // 5. Degree & Pathway change adjustment
      if (name === 'degree') {
        const isDegMTech = String(val || '').toLowerCase().includes('m.tech') || String(val || '').toLowerCase().includes('mtech');
        const isExit = String(val || '').toLowerCase().includes('exit');
        if (isDegMTech && prev.academicYear > 2) {
          next.academicYear = 2;
        } else if (isExit && prev.academicYear > 4) {
          next.academicYear = 4;
        }

        if (isExit) {
          next.pathway = 'Dual Degree (4th Year Exit)';
        } else if (String(val || '').toLowerCase() === 'dual degree' && String(prev.pathway || '').toLowerCase().includes('exit')) {
          next.pathway = 'Dual Degree (Continuing)';
        }

        // Recalculate CGPA across applicable semesters (4 for M.Tech, 8 for Exit/B.Tech, 9 for Normal Dual)
        const { cgpa, bputPct } = computeCgpaAndBput(next);
        next.cgpa = cgpa;
        next.bputPercentage = bputPct;
      }

      if (name === 'pathway') {
        const isPathExit = String(val || '').toLowerCase().includes('exit');
        if (isPathExit && next.degree === 'Dual Degree') {
          next.degree = 'Dual Degree (Exit)';
        } else if (String(val || '').toLowerCase().includes('continuing') && next.degree === 'Dual Degree (Exit)') {
          next.degree = 'Dual Degree';
        }

        const { cgpa, bputPct } = computeCgpaAndBput(next);
        next.cgpa = cgpa;
        next.bputPercentage = bputPct;
      }

      // 6. CTC Tier auto-classification
      if (name === 'pkg') {
        const n = Number(val);
        if (n >= 8.0) next.ctcTier = 'Super Dream (> 8 LPA)';
        else if (n >= 5.0) next.ctcTier = 'Dream (5 - 8 LPA)';
        else if (n > 0) next.ctcTier = 'Standard (< 5 LPA)';
        else next.ctcTier = 'Unplaced / In Pipeline';
      }

      return next;
    });

    if (name === 'dob') {
      computeAge(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.regno.trim()) return;

    try {
      setIsSaving(true);
      if (initialData?.id) {
        await updateStudent(initialData.id, formData);
      } else {
        await addStudent(formData);
      }
      onClose();
    } catch (err) {
      console.error('[StudentModal] Save error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const branchSpecs = AICTE_SPECIALIZATIONS[formData.branch] || [];
  const branchMentors = FACULTY_MENTORS[formData.branch] || [];
  const facultyOptions = Array.from(new Set([
    ...branchMentors,
    ...Object.values(FACULTY_MENTORS).flat(),
    ...(students || []).map(s => s.mentor).filter(Boolean),
    ...(students || []).map(s => s.facultyEvaluator).filter(Boolean),
  ])).filter(name => name && name !== 'Not Assigned');
  const isLateral = String(formData.pathway || '').toLowerCase().includes('diploma') || String(formData.pathway || '').toLowerCase().includes('lateral');
  const isMTech = String(formData.degree || '').toLowerCase().includes('m.tech') || String(formData.degree || '').toLowerCase().includes('mtech');
  const isDualDegreeExit = String(formData.degree || '').toLowerCase().includes('exit') || String(formData.pathway || '').toLowerCase().includes('exit');
  const isNormalDual = (String(formData.degree || '').toLowerCase().includes('dual') || String(formData.pathway || '').toLowerCase().includes('dual')) && !isDualDegreeExit;
  const isDualDegree = isNormalDual || isDualDegreeExit;

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div
        className="modal-box modal-xl"
        onClick={e => e.stopPropagation()}
        style={{
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: '14px',
          border: '1.5px solid rgba(200, 150, 62, 0.3)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.25)',
          padding: 0,
        }}
      >
        {/* Top Institutional Decorative Header Bar */}
        <div
          style={{
            background: 'linear-gradient(90deg, var(--konark-red, #873731) 0%, #a8433b 50%, var(--konark-gold, #c8963e) 100%)',
            height: '4px',
            width: '100%',
          }}
        />

        {/* Modal Header */}
        <div
          style={{
            padding: '16px 24px',
            background: 'var(--surface, #ffffff)',
            borderBottom: '1px solid var(--border-light, #e2dcd2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                background: initialData?.id ? 'rgba(135, 55, 49, 0.1)' : 'rgba(200, 150, 62, 0.12)',
                border: `1.5px solid ${initialData?.id ? 'rgba(135, 55, 49, 0.25)' : 'rgba(200, 150, 62, 0.35)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: initialData?.id ? 'var(--konark-red, #873731)' : 'var(--konark-gold, #c8963e)',
                fontWeight: 900,
                fontSize: '18px',
                flexShrink: 0,
              }}
            >
              {initialData?.id ? (formData.name ? formData.name.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase() : 'ST') : '+'}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--text-main, #1e293b)' }}>
                  {initialData?.id ? (formData.name || 'Candidate Profile') : 'Enroll New Scholar Dossier'}
                </h3>
                {initialData?.id && (
                  <>
                    <span
                      className="tag"
                      style={{
                        background: 'rgba(59, 130, 246, 0.12)',
                        color: '#1d4ed8',
                        border: '1px solid #bfdbfe',
                        fontWeight: 800,
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                      }}
                    >
                      {formData.regno || initialData.regNo}
                    </span>
                    <span
                      className="tag"
                      style={{
                        background: 'rgba(200, 150, 62, 0.15)',
                        color: '#92400e',
                        border: '1px solid #fed7aa',
                        fontWeight: 800,
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                      }}
                    >
                      {formData.branch} • {formData.degree}
                    </span>
                    <span
                      className="tag"
                      style={{
                        background: formData.status === 'Placed' || formData.status === 'Confirmed Offer (Placed)' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(100, 116, 139, 0.12)',
                        color: formData.status === 'Placed' || formData.status === 'Confirmed Offer (Placed)' ? '#047857' : '#475569',
                        border: `1px solid ${formData.status === 'Placed' || formData.status === 'Confirmed Offer (Placed)' ? '#a7f3d0' : '#cbd5e1'}`,
                        fontWeight: 800,
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                      }}
                    >
                      {formData.status}
                    </span>
                  </>
                )}
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--text-muted, #64748b)' }}>
                {initialData?.id
                  ? 'Official Institutional Dossier — Modify academic progression, semester marks, drives, and corporate offers.'
                  : 'Complete AICTE demographic, BPUT semester grading, and placement baseline registration.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'var(--surface-alt, #f8fafc)',
              border: '1px solid var(--border-light, #e2e8f0)',
              color: 'var(--text-muted, #64748b)',
              fontSize: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            ×
          </button>
        </div>

        {/* Form Category Tabs Navigation */}
        <div
          style={{
            padding: '12px 24px',
            background: 'var(--surface-alt, #faf8f5)',
            borderBottom: '1px solid var(--border-light, #e2dcd2)',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '10px',
          }}
        >
          {[
            { id: 'identity', label: '1. Identity & Demographics' },
            { id: 'academic', label: '2. Semester Grades & BPUT %' },
            { id: 'technical', label: '3. Technical & Research' },
            { id: 'placement', label: '4. Placement & Offers' },
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 10px',
                  fontSize: '12px',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-sm, 6px)',
                  border: isActive ? '1.5px solid var(--konark-red, #873731)' : '1.5px solid var(--border-light, rgba(135, 55, 49, 0.2))',
                  background: isActive ? 'var(--konark-red, #873731)' : 'var(--surface, #ffffff)',
                  color: isActive ? '#ffffff' : 'var(--text-muted, #6b554e)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: isActive ? '0 2px 8px rgba(135, 55, 49, 0.28)' : 'none',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Modal Form Scroll Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          <form id="student-profile-form" onSubmit={handleSubmit}>
            {/* TAB 1: Demographics & Institutional Identity */}
            {activeTab === 'identity' && (
              <div>
                <div className="form-section-title">Institutional Identity &amp; Auto-Detection</div>
              <div className="form-row c3">
                <div className="field-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Panatula Bharat"
                    required
                  />
                </div>

                <div className="field-group">
                  <label>BPUT Registration / Roll No *</label>
                  <input
                    type="text"
                    name="regno"
                    value={formData.regno}
                    onChange={handleChange}
                    placeholder="e.g. 2507114011"
                    required
                  />
                  {autoDetectedBadge && (
                    <div
                      style={{
                        marginTop: '4px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--konark-red)',
                        background: 'var(--konark-gold-light)',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      
                      <span>{autoDetectedBadge}</span>
                    </div>
                  )}
                </div>

                <div className="field-group">
                  <label>
                    Department / Branch * {userDeptBranch && <span style={{ fontSize: '11px', color: 'var(--primary)' }}>({userDeptBranch} Restricted)</span>}
                  </label>
                  <select
                    name="branch"
                    value={userDeptBranch || formData.branch}
                    onChange={handleChange}
                    disabled={!!userDeptBranch}
                    style={userDeptBranch ? { background: 'var(--surface)', cursor: 'not-allowed' } : {}}
                  >
                    <option value="CSE">CSE — Computer Science &amp; Engg</option>
                    <option value="ECE">ECE — Electronics &amp; Comm Engg</option>
                    <option value="EE">EE — Electrical Engg</option>
                    <option value="ME">ME — Mechanical Engg</option>
                    <option value="CE">CE — Civil Engg</option>
                  </select>
                </div>
              </div>

              <div className="form-row c4">
                <div className="field-group">
                  <label>Program / Degree *</label>
                  <select name="degree" value={formData.degree} onChange={handleChange}>
                    <option value="B.Tech">B.Tech (Undergraduate - 8 Sems)</option>
                    <option value="M.Tech">M.Tech (Postgraduate AICTE - 4 Sems)</option>
                    <option value="Dual Degree">Dual Degree (Integrated - 9 Sems)</option>
                    <option value="Dual Degree (Exit)">Dual Degree Exit (B.Tech Exit - 8 Sems)</option>
                  </select>
                </div>

                <div className="field-group">
                  <label>Educational Pathway *</label>
                  <select name="pathway" value={formData.pathway} onChange={handleChange}>
                    {EDUCATIONAL_PATHWAYS.map(p => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label>AICTE PG Specialization</label>
                  <select name="specialization" value={formData.specialization} onChange={handleChange}>
                    <option value="">Standard Discipline Core</option>
                    {branchSpecs.map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label>Pass-Out Year (Cohort) *</label>
                  <input
                    type="number"
                    name="passYear"
                    value={formData.passYear}
                    onChange={handleChange}
                    min="2020"
                    max="2035"
                    required
                  />
                </div>
              </div>

              {/* Dual Degree Track Mode Selector Banner */}
              {isDualDegree && (
                <div style={{
                  background: isDualDegreeExit ? 'rgba(234, 88, 12, 0.07)' : 'rgba(135, 55, 49, 0.07)',
                  border: isDualDegreeExit ? '1.5px solid #ea580c' : '1.5px solid var(--konark-red, #873731)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '16px',
                }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '12px', color: isDualDegreeExit ? '#c2410c' : 'var(--konark-red, #873731)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>🎓 {isDualDegreeExit ? 'Dual Degree Exit Option Track' : 'Normal Dual Degree Curriculum'}</span>
                      <span style={{ fontSize: '10px', background: isDualDegreeExit ? '#ea580c' : 'var(--konark-red, #873731)', color: '#fff', padding: '1px 6px', borderRadius: '999px' }}>
                        {isDualDegreeExit ? '8 Semesters Total' : '9 Semesters Total'}
                      </span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {isDualDegreeExit
                        ? 'Candidate is opting for NEP 2020 4th-Year Exit with B.Tech Degree (Evaluated across 8 Semesters).'
                        : 'Full Integrated B.Tech + M.Tech curriculum (Evaluated across 9 Semesters including final PG Sem 9).'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(prev => {
                          const next = {
                            ...prev,
                            degree: 'Dual Degree',
                            pathway: 'Dual Degree (Continuing)',
                          };
                          const { cgpa, bputPct } = computeCgpaAndBput(next);
                          next.cgpa = cgpa;
                          next.bputPercentage = bputPct;
                          return next;
                        });
                      }}
                      style={{
                        padding: '5px 12px',
                        fontSize: '11px',
                        fontWeight: !isDualDegreeExit ? 800 : 600,
                        borderRadius: '6px',
                        border: !isDualDegreeExit ? '1.5px solid var(--konark-red, #873731)' : '1px solid var(--border-light, #cbd5e1)',
                        background: !isDualDegreeExit ? 'var(--konark-red, #873731)' : '#ffffff',
                        color: !isDualDegreeExit ? '#ffffff' : 'var(--text-main)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      Normal Dual Degree (9 Sems)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(prev => {
                          const next = {
                            ...prev,
                            degree: 'Dual Degree (Exit)',
                            pathway: 'Dual Degree (4th Year Exit)',
                            academicYear: Math.min(Number(prev.academicYear) || 4, 4),
                          };
                          const { cgpa, bputPct } = computeCgpaAndBput(next);
                          next.cgpa = cgpa;
                          next.bputPercentage = bputPct;
                          return next;
                        });
                      }}
                      style={{
                        padding: '5px 12px',
                        fontSize: '11px',
                        fontWeight: isDualDegreeExit ? 800 : 600,
                        borderRadius: '6px',
                        border: isDualDegreeExit ? '1.5px solid #ea580c' : '1px solid var(--border-light, #cbd5e1)',
                        background: isDualDegreeExit ? '#ea580c' : '#ffffff',
                        color: isDualDegreeExit ? '#ffffff' : 'var(--text-main)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      Dual Degree Exit (8 Sems)
                    </button>
                  </div>
                </div>
              )}

              <div className="form-row c4">
                <div className="field-group">
                  <label>Current Academic Year *</label>
                  <select name="academicYear" value={formData.academicYear} onChange={handleChange}>
                    {getAvailableAcademicYears(formData.degree).map(yr => (
                      <option key={yr.value} value={yr.value}>
                        {yr.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label>Gender</label>
                  <select name="gender" value={formData.gender} onChange={handleChange}>
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="field-group">
                  <label>Social Category</label>
                  <select name="category" value={formData.category} onChange={handleChange}>
                    <option value="">Select Category</option>
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="EWS">EWS</option>
                  </select>
                </div>

                <div className="field-group">
                  <label>Father / Guardian Name</label>
                  <input
                    type="text"
                    name="fatherName"
                    value={formData.fatherName}
                    onChange={handleChange}
                    placeholder="Parent / Guardian"
                  />
                </div>
              </div>

              <div className="form-row c4">
                <div className="field-group">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                  />
                </div>

                <div className="field-group">
                  <label>Calculated Age</label>
                  <input
                    type="text"
                    readOnly
                    value={calculatedAge}
                    placeholder="Auto-calculated"
                    style={{ background: 'var(--surface-alt)' }}
                  />
                </div>

                <div className="field-group">
                  <label>Institutional Email *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="candidate@bput.ac.in"
                    required
                  />
                </div>

                <div className="field-group">
                  <label>Mobile Number</label>
                  <input
                    type="tel"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleChange}
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>

              <div className="form-row c2">
                <div className="field-group">
                  <label>Faculty Mentor</label>
                  <input
                    type="text"
                    name="mentor"
                    value={formData.mentor}
                    onChange={handleChange}
                    placeholder="Enter faculty mentor name (e.g. Prof. K. Ray)"
                    list="faculty-mentor-suggestions"
                  />
                  <datalist id="faculty-mentor-suggestions">
                    <option value="Not Assigned" />
                    {facultyOptions.map(m => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>
                <div className="field-group">
                  <label>Faculty Internship Evaluator</label>
                  <input
                    type="text"
                    name="facultyEvaluator"
                    value={formData.facultyEvaluator}
                    onChange={handleChange}
                    placeholder="e.g. Dr. B. Das"
                    list="faculty-evaluator-suggestions"
                  />
                  <datalist id="faculty-evaluator-suggestions">
                    {facultyOptions.map(m => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Academic Scores & Semester SGPAs */}
          {activeTab === 'academic' && (
            <div>
              <div className="form-section-title">Prior Academic History</div>
              <div className="form-row c4">
                <div className="field-group">
                  <label>10th Board %</label>
                  <input
                    type="number"
                    step="0.01"
                    name="tenth"
                    value={formData.tenth}
                    onChange={handleChange}
                    placeholder="85.50"
                  />
                </div>
                <div className="field-group">
                  <label>12th / +2 Science %</label>
                  <input
                    type="number"
                    step="0.01"
                    name="twelfth"
                    value={formData.twelfth}
                    onChange={handleChange}
                    placeholder={isLateral ? 'Exempt for Diploma Lateral' : '80.20'}
                    disabled={isLateral}
                    style={isLateral ? { background: 'var(--surface-alt)', cursor: 'not-allowed' } : {}}
                  />
                </div>
                <div className="field-group">
                  <label>Diploma % (Lateral Entry)</label>
                  <input
                    type="number"
                    step="0.01"
                    name="diploma"
                    value={formData.diploma}
                    onChange={handleChange}
                    placeholder={!isLateral ? 'N/A for 12th Regular' : '76.40'}
                  />
                </div>
                <div className="field-group">
                  <label>Academic Year Gap (Years)</label>
                  <input
                    type="number"
                    name="gap"
                    value={formData.gap}
                    onChange={handleChange}
                    min="0"
                  />
                </div>
              </div>

              {/* BPUT Semester SGPAs Section */}
              <div style={{ margin: '18px 0 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span className="form-section-title" style={{ margin: 0 }}>
                  BPUT Semester SGPAs (Sem 1 to Sem 8)
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  * SGPAs automatically compute Cumulative CGPA and BPUT % via <code>(CGPA - 0.5) * 10</code>
                </span>
              </div>

              {/* Live Score Indicator Card */}
              <div
                style={{
                  background: 'var(--surface-alt)',
                  border: '1.5px solid rgba(200, 150, 62, 0.35)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 18px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    Cumulative CGPA ({isNormalDual ? '9 Sems Total' : isDualDegreeExit ? '8 Sems (Exit Track)' : isMTech ? '4 Sems Total' : '8 Sems Total'})
                  </span>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--konark-red)' }}>
                    {formData.cgpa ? Number(formData.cgpa).toFixed(2) : '—'}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    Official BPUT Percentage
                  </span>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--emerald-dark)' }}>
                    {formData.bputPercentage ? `${formData.bputPercentage}%` : '—'}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    Degree Standing
                  </span>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)', marginTop: '4px' }}>
                    {formData.degreeStatus}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    Placement Risk
                  </span>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: formData.placementRiskStatus === 'Safe' ? 'var(--emerald-dark)' : 'var(--rose-dark)', marginTop: '4px' }}>
                    {formData.placementRiskStatus}
                  </div>
                </div>
              </div>

              {/* SGPA Input Grid */}
              <div className="form-row c4">
                <div className="field-group">
                  <label>Sem 1 SGPA {isLateral && '(Exempt)'}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="sem1Sgpa"
                    value={formData.sem1Sgpa}
                    onChange={handleChange}
                    placeholder={isLateral ? 'Exempt' : 'e.g. 7.50'}
                    disabled={isLateral}
                    style={isLateral ? { background: 'var(--surface-alt)', cursor: 'not-allowed' } : {}}
                  />
                </div>
                <div className="field-group">
                  <label>Sem 2 SGPA {isLateral && '(Exempt)'}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="sem2Sgpa"
                    value={formData.sem2Sgpa}
                    onChange={handleChange}
                    placeholder={isLateral ? 'Exempt' : 'e.g. 7.80'}
                    disabled={isLateral}
                    style={isLateral ? { background: 'var(--surface-alt)', cursor: 'not-allowed' } : {}}
                  />
                </div>
                <div className="field-group">
                  <label>Sem 3 SGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="sem3Sgpa"
                    value={formData.sem3Sgpa}
                    onChange={handleChange}
                    placeholder="e.g. 8.10"
                  />
                </div>
                <div className="field-group">
                  <label>Sem 4 SGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="sem4Sgpa"
                    value={formData.sem4Sgpa}
                    onChange={handleChange}
                    placeholder="e.g. 8.25"
                  />
                </div>
              </div>

              <div className="form-row c4">
                <div className="field-group">
                  <label>Sem 5 SGPA {isMTech && '(N/A M.Tech)'}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="sem5Sgpa"
                    value={formData.sem5Sgpa}
                    onChange={handleChange}
                    placeholder={isMTech ? 'N/A' : 'e.g. 8.40'}
                    disabled={isMTech}
                    style={isMTech ? { background: 'var(--surface-alt)', cursor: 'not-allowed' } : {}}
                  />
                </div>
                <div className="field-group">
                  <label>Sem 6 SGPA {isMTech && '(N/A M.Tech)'}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="sem6Sgpa"
                    value={formData.sem6Sgpa}
                    onChange={handleChange}
                    placeholder={isMTech ? 'N/A' : 'e.g. 8.60'}
                    disabled={isMTech}
                    style={isMTech ? { background: 'var(--surface-alt)', cursor: 'not-allowed' } : {}}
                  />
                </div>
                <div className="field-group">
                  <label>Sem 7 SGPA {isMTech && '(N/A M.Tech)'}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="sem7Sgpa"
                    value={formData.sem7Sgpa}
                    onChange={handleChange}
                    placeholder={isMTech ? 'N/A' : 'e.g. 8.50'}
                    disabled={isMTech}
                    style={isMTech ? { background: 'var(--surface-alt)', cursor: 'not-allowed' } : {}}
                  />
                </div>
                <div className="field-group">
                  <label>Sem 8 SGPA {isMTech && '(N/A M.Tech)'}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="sem8Sgpa"
                    value={formData.sem8Sgpa}
                    onChange={handleChange}
                    placeholder={isMTech ? 'N/A' : 'e.g. 8.75'}
                    disabled={isMTech}
                    style={isMTech ? { background: 'var(--surface-alt)', cursor: 'not-allowed' } : {}}
                  />
                </div>
              </div>

              {/* Dual Degree Track Semester Configuration (Sem 9 SGPA for Normal Dual, Exit indicator for Dual Degree Exit) */}
              {isNormalDual && (
                <div style={{
                  marginTop: '0.85rem',
                  padding: '0.85rem 1.15rem',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.08), rgba(217, 70, 239, 0.05))',
                  border: '1.5px solid rgba(168, 85, 247, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1.25rem',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ flex: '1 1 280px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span style={{ fontSize: '1.1rem' }}>🎓</span>
                      <strong style={{ color: '#7e22ce', fontSize: '0.92rem' }}>Normal Dual Degree (9 Semesters Total)</strong>
                      <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px', background: '#7e22ce', color: '#fff', fontWeight: 600 }}>9 Sems Required</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      Integrated Dual Degree curriculum consists of <strong>9 semesters</strong>. Enter Semester 9 SGPA to calculate complete 9-semester cumulative CGPA.
                    </p>
                  </div>
                  <div className="field-group" style={{ margin: 0, minWidth: '190px', flex: '0 0 auto' }}>
                    <label style={{ color: '#7e22ce', fontWeight: 700, fontSize: '0.82rem', marginBottom: '4px', display: 'block' }}>
                      Sem 9 SGPA * (Final Sem)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      name="sem9Sgpa"
                      value={formData.sem9Sgpa || ''}
                      onChange={handleChange}
                      placeholder="e.g. 8.90"
                      style={{
                        borderColor: '#a855f7',
                        background: '#fff',
                        fontWeight: 700,
                        fontSize: '0.95rem'
                      }}
                    />
                  </div>
                </div>
              )}

              {isDualDegreeExit && (
                <div style={{
                  marginTop: '0.85rem',
                  padding: '0.85rem 1.15rem',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, rgba(234, 88, 12, 0.08), rgba(249, 115, 22, 0.04))',
                  border: '1.5px solid rgba(234, 88, 12, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '1.3rem' }}>🚪</span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <strong style={{ color: '#c2410c', fontSize: '0.92rem' }}>Dual Degree Exit Track (8 Semesters Total)</strong>
                        <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px', background: '#ea580c', color: '#fff', fontWeight: 600 }}>4th-Year B.Tech Exit</span>
                      </div>
                      <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        Student opted for 4th-Year Exit to graduate with a <strong>B.Tech degree</strong>. Only <strong>8 semesters</strong> are evaluated. Semester 9 is exempt.
                      </p>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(234, 88, 12, 0.12)', border: '1px solid rgba(234, 88, 12, 0.3)', padding: '6px 12px', borderRadius: '8px' }}>
                    <span style={{ color: '#c2410c', fontWeight: 700, fontSize: '0.82rem' }}>Sem 9: Exempt (8 Sems Only)</span>
                  </div>
                </div>
              )}

              {/* Backlogs & Degree Status Evaluation */}
              <div className="form-row c4">
                <div className="field-group">
                  <label>Active Backlogs</label>
                  <input
                    type="number"
                    name="backlog"
                    value={formData.backlog}
                    onChange={handleChange}
                    min="0"
                  />
                </div>
                <div className="field-group">
                  <label>Historical Backlogs</label>
                  <input
                    type="number"
                    name="historicalBacklogs"
                    value={formData.historicalBacklogs}
                    onChange={handleChange}
                    min="0"
                  />
                </div>
                <div className="field-group">
                  <label>Degree Standing Status</label>
                  <select name="degreeStatus" value={formData.degreeStatus} onChange={handleChange}>
                    <option value="Eligible for Degree (On Track)">Eligible for Degree (On Track)</option>
                    <option value="Pending Backlog Clearance">Pending Backlog Clearance</option>
                    <option value="Degree Conferred">Degree Conferred</option>
                  </select>
                </div>
                <div className="field-group">
                  <label>Placement Risk Assessment</label>
                  <select name="placementRiskStatus" value={formData.placementRiskStatus} onChange={handleChange}>
                    <option value="Safe">Safe</option>
                    <option value="Low Risk">Low Risk</option>
                    <option value="High Risk (Academic Attention)">High Risk (Academic Attention)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Technical Competencies & Research */}
          {activeTab === 'technical' && (
            <div>
              <div className="form-section-title">Technical Competencies &amp; Training</div>
              <div className="form-row c2">
                <div className="field-group">
                  <label>Technical Skills (Comma-separated)</label>
                  <input
                    type="text"
                    name="skills"
                    value={formData.skills}
                    onChange={handleChange}
                    placeholder="Java, Python, React, SQL, Cloud, Docker"
                  />
                </div>
                <div className="field-group">
                  <label>Training Programs Completed</label>
                  <input
                    type="text"
                    name="trainingAttended"
                    value={formData.trainingAttended}
                    onChange={handleChange}
                    placeholder="Full Stack Java, Aptitude &amp; Soft Skills"
                  />
                </div>
              </div>

              <div className="form-row c2">
                <div className="field-group">
                  <label>Industry Certifications</label>
                  <input
                    type="text"
                    name="certifications"
                    value={formData.certifications}
                    onChange={handleChange}
                    placeholder="e.g. AWS Certified Cloud Practitioner, CTTC AutoCAD"
                  />
                </div>
                <div className="field-group">
                  <label>Internship Host Organisation</label>
                  <input
                    type="text"
                    name="hostOrganisation"
                    value={formData.hostOrganisation}
                    onChange={handleChange}
                    placeholder="e.g. CUPGS, Rooman Technologies, SACL"
                  />
                </div>
              </div>

              <div className="form-row c3">
                <div className="field-group">
                  <label>Total Internships Completed</label>
                  <input
                    type="number"
                    name="internshipsCompleted"
                    value={formData.internshipsCompleted}
                    onChange={handleChange}
                    min="0"
                  />
                </div>
                <div className="field-group">
                  <label>GATE Qualified</label>
                  <select name="gateQualified" value={formData.gateQualified} onChange={handleChange}>
                    <option value="No">No</option>
                    <option value="Yes">Yes (GATE Qualified)</option>
                  </select>
                </div>
                <div className="field-group">
                  <label>Research Paper Published</label>
                  <select name="researchPaper" value={String(formData.researchPaper)} onChange={handleChange}>
                    <option value="false">No</option>
                    <option value="true">Yes (SCOPUS / UGC-CARE)</option>
                  </select>
                </div>
              </div>

              <div className="form-row c2">
                <div className="field-group">
                  <label>Research Publication Citation / Journal Title</label>
                  <input
                    type="text"
                    name="researchPublication"
                    value={formData.researchPublication}
                    onChange={handleChange}
                    placeholder="e.g. Published in IEEE International Conference on Smart Grid 2026"
                  />
                </div>
                <div className="field-group">
                  <label>M.Tech Thesis / Dissertation Topic</label>
                  <input
                    type="text"
                    name="thesisTopic"
                    value={formData.thesisTopic}
                    onChange={handleChange}
                    placeholder="e.g. Optimizing Renewable Power Grid Integration"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Placement & Corporate Offers */}
          {activeTab === 'placement' && (
            <div>
              <div className="form-section-title">Institutional Placement Status</div>
              <div className="form-row c2">
                <div className="field-group">
                  <label>Placement Status *</label>
                  <select name="status" value={formData.status} onChange={handleChange}>
                    <option value="Eligible">Eligible (Unplaced)</option>
                    <option value="Placed">Confirmed Offer (Placed)</option>
                    <option value="On Hold">On Hold (Pending Document/Clearance)</option>
                    <option value="Result Awaited">Result Awaited (Interview Cleared)</option>
                    <option value="In Training">In Corporate Training</option>
                    <option value="Not Eligible">Not Eligible (Academic/Attendance)</option>
                    <option value="Higher Studies">Higher Studies (GATE/CAT)</option>
                    <option value="Opted Out">Opted Out</option>
                  </select>
                </div>

                <div className="field-group">
                  <label>Offer Letter Status</label>
                  <select name="offerLetterReleased" value={formData.offerLetterReleased} onChange={handleChange}>
                    <option value="NA">NA / Not Applicable</option>
                    <option value="Released">Released (Verified)</option>
                    <option value="Pending">Pending Release</option>
                  </select>
                </div>
              </div>

              {/* Placement Drives Applied - standard analogous field group */}
              <div className="form-row" style={{ marginBottom: '14px' }}>
                <div className="field-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label>Placement Drives Applied (Comma-Separated)</label>
                    {String(formData.companiesApplied || '').split(',').map(s => s.trim()).filter(Boolean).length > 0 && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'var(--konark-red, #873731)',
                          background: 'var(--konark-red-light, rgba(135, 55, 49, 0.12))',
                          padding: '2px 8px',
                          borderRadius: '4px',
                        }}
                      >
                        {String(formData.companiesApplied || '').split(',').map(s => s.trim()).filter(Boolean).length} Drives Applied
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    name="companiesApplied"
                    value={formData.companiesApplied}
                    onChange={handleChange}
                    placeholder="e.g. Tata Consultancy Services, Infosys, Wipro, Tech Mahindra"
                  />
                  {/* Visual Company Badges */}
                  {String(formData.companiesApplied || '').split(',').map(s => s.trim()).filter(Boolean).length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                      {String(formData.companiesApplied || '')
                        .split(',')
                        .map(s => s.trim())
                        .filter(Boolean)
                        .map((comp, idx) => (
                          <span
                            key={idx}
                            style={{
                              background: 'var(--surface-alt, #fbf7ee)',
                              border: '1px solid var(--border-light, rgba(135, 55, 49, 0.2))',
                              color: 'var(--text-main, #2b1b17)',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '2px 8px',
                              borderRadius: '4px',
                            }}
                          >
                            <span>{comp}</span>
                            <span
                              style={{ cursor: 'pointer', fontWeight: 800, color: 'var(--konark-red, #873731)', fontSize: '13px', lineHeight: 1 }}
                              title="Remove this company"
                              onClick={() => {
                                const arr = String(formData.companiesApplied || '')
                                  .split(',')
                                  .map(s => s.trim())
                                  .filter(Boolean)
                                  .filter((_, i) => i !== idx);
                                setFormData(prev => ({ ...prev, companiesApplied: arr.join(', ') }));
                              }}
                            >
                              ×
                            </span>
                          </span>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Corporate Internships - Standard form-row c2 with full labels */}
              <div className="form-row c2" style={{ marginBottom: '14px' }}>
                <div className="field-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label>Corporate Internships (Host Organisations)</label>
                    {String(formData.hostOrganisation || '').split(',').map(s => s.trim()).filter(Boolean).length > 0 && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'var(--konark-gold, #c8963e)',
                          background: 'var(--konark-gold-light, rgba(200, 150, 62, 0.16))',
                          padding: '2px 8px',
                          borderRadius: '4px',
                        }}
                      >
                        {String(formData.hostOrganisation || '').split(',').map(s => s.trim()).filter(Boolean).length} Host Org(s)
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    name="hostOrganisation"
                    value={formData.hostOrganisation}
                    onChange={e => {
                      const val = e.target.value;
                      const count = val.split(',').map(s => s.trim()).filter(Boolean).length;
                      setFormData(prev => ({
                        ...prev,
                        hostOrganisation: val,
                        internshipsCompleted: count > 0 ? count : prev.internshipsCompleted,
                      }));
                    }}
                    placeholder="e.g. DRDO, Tata Steel, NALCO, ISRO"
                  />
                  {/* Visual Internship Badges */}
                  {String(formData.hostOrganisation || '')
                    .split(',')
                    .map(s => s.trim())
                    .filter(Boolean)
                    .map((org, idx) => (
                      <span
                        key={idx}
                        style={{
                          background: 'var(--surface-alt, #fbf7ee)',
                          border: '1px solid var(--border-light, rgba(135, 55, 49, 0.2))',
                          color: 'var(--text-main, #2b1b17)',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '2px 8px',
                          borderRadius: '4px',
                        }}
                      >
                        <span>{org}</span>
                        <span
                          style={{ cursor: 'pointer', fontWeight: 800, color: 'var(--konark-red, #873731)', fontSize: '13px', lineHeight: 1 }}
                          title="Remove this internship"
                          onClick={() => {
                            const arr = String(formData.hostOrganisation || '')
                              .split(',')
                              .map(s => s.trim())
                              .filter(Boolean)
                              .filter((_, i) => i !== idx);
                            setFormData(prev => ({
                              ...prev,
                              hostOrganisation: arr.join(', '),
                              internshipsCompleted: arr.length,
                            }));
                          }}
                        >
                          ×
                        </span>
                      </span>
                    ))}
                </div>

                <div className="field-group">
                  <label>Total Internships Completed (Count)</label>
                  <input
                    type="number"
                    name="internshipsCompleted"
                    value={formData.internshipsCompleted}
                    onChange={handleChange}
                    min="0"
                    placeholder="e.g. 1"
                  />
                </div>
              </div>

              {/* Recruitment Offer & CTC Schema */}
              <div className="form-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Recruitment Offer &amp; CTC Schema</span>
                {(formData.status === 'Placed' || formData.selection) && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'none',
                      letterSpacing: 'normal',
                      color: 'var(--emerald-dark, #047857)',
                      background: 'var(--emerald-light, #d1fae5)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    Placed Candidate Offer
                  </span>
                )}
              </div>

              <div className="form-row c3">
                <div className="field-group">
                  <label>Selected In (Recruiter)</label>
                  <input
                    type="text"
                    name="selection"
                    value={formData.selection}
                    onChange={handleChange}
                    placeholder="e.g. Tata Consultancy Services / MEIL"
                  />
                </div>

                <div className="field-group">
                  <label>Offered Package CTC (LPA)</label>
                  <input
                    type="number"
                    step="0.01"
                    name="pkg"
                    value={formData.pkg}
                    onChange={handleChange}
                    placeholder="e.g. 4.50"
                  />
                </div>

                <div className="field-group">
                  <label>Job Designation / Role</label>
                  <input
                    type="text"
                    name="jobrole"
                    value={formData.jobrole}
                    onChange={handleChange}
                    placeholder="e.g. Graduate Engineer Trainee"
                  />
                </div>
              </div>

              <div className="form-row c3">
                <div className="field-group">
                  <label>CTC Tier</label>
                  <select name="ctcTier" value={formData.ctcTier} onChange={handleChange}>
                    <option value="Unplaced / In Pipeline">Unplaced / In Pipeline</option>
                    <option value="Super Dream (> 8 LPA)">Super Dream (&gt; 8 LPA)</option>
                    <option value="Dream (5 - 8 LPA)">Dream (5 - 8 LPA)</option>
                    <option value="Standard (< 5 LPA)">Standard (&lt; 5 LPA)</option>
                  </select>
                </div>

                <div className="field-group">
                  <label>Fixed Base Pay (LPA)</label>
                  <input
                    type="number"
                    step="0.01"
                    name="baseFixedPay"
                    value={formData.baseFixedPay}
                    onChange={handleChange}
                    placeholder="e.g. 4.00"
                  />
                </div>

                <div className="field-group">
                  <label>Offer Release Date</label>
                  <input
                    type="date"
                    name="pdate"
                    value={formData.pdate}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Administrative Remarks */}
              <div className="field-group" style={{ marginTop: '4px' }}>
                <label>Administrative Remarks / Placement Cell Notes</label>
                <textarea
                  name="remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                  rows="2"
                  placeholder="Official institutional notes, verification records or remarks..."
                />
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Modal Footer Actions Bar */}
      <div
        style={{
          padding: '14px 24px',
          background: 'var(--surface, #ffffff)',
          borderTop: '1px solid var(--border-light, #e2dcd2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px' }}>
          {activeTab !== 'identity' && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                const tabs = ['identity', 'academic', 'technical', 'placement'];
                const idx = tabs.indexOf(activeTab);
                if (idx > 0) setActiveTab(tabs[idx - 1]);
              }}
              style={{ fontWeight: 700 }}
            >
              ← Previous
            </button>
          )}
          {activeTab !== 'placement' && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                const tabs = ['identity', 'academic', 'technical', 'placement'];
                const idx = tabs.indexOf(activeTab);
                if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1]);
              }}
              style={{ fontWeight: 700 }}
            >
              Next →
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onClose}
            disabled={isSaving}
            style={{ fontWeight: 700, padding: '7px 16px' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="student-profile-form"
            className="btn btn-primary btn-sm"
            disabled={isSaving}
            style={{
              fontWeight: 800,
              padding: '7px 22px',
              background: 'var(--konark-red, #873731)',
              borderColor: 'var(--konark-red, #873731)',
              color: '#ffffff',
              boxShadow: '0 4px 14px rgba(135, 55, 49, 0.35)',
              cursor: isSaving ? 'wait' : 'pointer',
            }}
          >
            {isSaving ? 'Syncing with DB...' : (initialData?.id ? 'Save Candidate Record' : 'Enroll Candidate')}
          </button>
        </div>
      </div>
    </div>
  </div>
);
}

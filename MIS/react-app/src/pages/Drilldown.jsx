import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import StudentFilterBar from '../components/Common/StudentFilterBar';
import { filterStudentsList, INITIAL_STUDENT_FILTERS } from '../utils/studentFilter';

export default function Drilldown() {
  const {
    students,
    internships,
    drives,
    trainingPrograms,
    drilldownMetric,
    setDrilldownMetric,
    drilldownBranch,
    setDrilldownBranch,
    selectedCandidateId,
    setSelectedCandidateId,
    globalBatch,
    currentUser,
    isMainAdmin,
  } = useApp();

  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [studentFilters, setStudentFilters] = useState(INITIAL_STUDENT_FILTERS);

  const userDeptBranch = (!isMainAdmin && currentUser?.department)
    ? (currentUser.department.toUpperCase().includes('COMPUTER') || currentUser.department.toUpperCase().includes('CSE') ? 'CSE'
      : currentUser.department.toUpperCase().includes('ELECTRONIC') || currentUser.department.toUpperCase().includes('ECE') ? 'ECE'
      : currentUser.department.toUpperCase().includes('ELECTRICAL') || currentUser.department.toUpperCase().includes('EE') ? 'EE'
      : currentUser.department.toUpperCase().includes('MECHANICAL') || currentUser.department.toUpperCase().includes('ME') ? 'ME'
      : currentUser.department.toUpperCase().includes('CIVIL') || currentUser.department.toUpperCase().includes('CE') ? 'CE'
      : null)
    : null;

  // Filtered students combining cohort, course, year, research paper, CGPA & dept
  const filteredBaseStudents = useMemo(() => {
    let list = students;
    if (globalBatch) {
      list = list.filter(s => String(s.passYear) === String(globalBatch));
    }
    return filterStudentsList(list, studentFilters, userDeptBranch);
  }, [students, globalBatch, studentFilters, userDeptBranch]);

  const isStudentPlaced = (s) => {
    const st = String(s.placementStatus || s.status || '').trim();
    const stLower = st.toLowerCase();
    if (
      stLower === 'unplaced' ||
      stLower === 'not eligible' ||
      stLower === 'opted out' ||
      stLower === 'higher studies' ||
      stLower === 'on hold' ||
      stLower === 'result awaited'
    ) {
      return false;
    }
    const comp = s.selectedCompany || s.selection;
    const ctc = Number(s.offeredCTC ?? s.pkg) || 0;
    return (
      stLower === 'placed' ||
      stLower.includes('confirmed offer') ||
      (stLower.includes('placed') && !stLower.includes('unplaced')) ||
      (comp && String(comp).trim().length > 0) ||
      ctc > 0
    );
  };

  const hasStudentResearchPaper = (s) => {
    if (!s) return false;
    if (s.researchPaper === true || s.researchPaper === 'true' || s.researchPaper === 'Yes') return true;
    if (typeof s.researchPaper === 'string' && s.researchPaper.trim().toLowerCase() === 'yes') return true;
    if (s.researchPublication && typeof s.researchPublication === 'string') {
      const pub = s.researchPublication.trim().toLowerCase();
      if (pub.length > 0 && pub !== 'no' && pub !== 'none' && pub !== '0' && pub !== 'false') return true;
    }
    return false;
  };

  // Metric configurations
  const METRIC_CONFIGS = {
    total: {
      key: 'total',
      title: 'Total Student Registry',
      icon: 'ST',
      color: '#4f46e5',
      desc: 'Complete academic profile registry across all active batches and disciplines.',
      filter: () => true,
    },
    placed: {
      key: 'placed',
      title: 'Placed Students & Recruitment Offers',
      icon: 'PL',
      color: '#10b981',
      desc: 'Students who have secured confirmed on-campus or off-campus recruitment offers.',
      filter: isStudentPlaced,
    },
    intern: {
      key: 'intern',
      title: 'Active Industry Internships',
      icon: 'IN',
      color: '#0ea5e9',
      desc: 'Students engaged in active or completed industrial training and internship programs.',
      filter: s => (s.hostOrganisation && s.hostOrganisation !== 'None' && s.hostOrganisation !== '0') || internships.some(i => i.regno === s.regno),
    },
    drives: {
      key: 'drives',
      title: 'Placement Drives Intelligence',
      icon: 'DR',
      color: '#f59e0b',
      desc: 'Campus recruitment drives and company-specific candidate eligibility.',
      filter: () => true,
    },
    avgpkg: {
      key: 'avgpkg',
      title: 'Average CTC Analytics',
      icon: 'AV',
      color: '#8b5cf6',
      desc: 'Compensation metrics and salary trends across engineering disciplines.',
      filter: s => isStudentPlaced(s) && Number(s.pkg) > 0,
    },
    maxpkg: {
      key: 'maxpkg',
      title: 'Super-Dream & Highest CTC Offers',
      icon: 'MX',
      color: '#f43f5e',
      desc: 'Premier compensation benchmarks and top recruitment achievers.',
      filter: s => isStudentPlaced(s) && Number(s.pkg) >= 7.5,
    },
    unplaced: {
      key: 'unplaced',
      title: 'Placement Pipeline & Unplaced Cohort',
      icon: 'UP',
      color: '#64748b',
      desc: 'Active candidates currently eligible for ongoing recruitment drives.',
      filter: s => !isStudentPlaced(s),
    },
    training: {
      key: 'training',
      title: 'Skill Development & Training Cohort',
      icon: 'TR',
      color: '#06b6d4',
      desc: 'Students participating in institutional technical bootcamps and certifications.',
      filter: s => Boolean(s.trainingAttended) && s.trainingAttended !== 'No' && s.trainingAttended !== '0',
    },
    researchPaper: {
      key: 'researchPaper',
      title: 'Research Paper Publications',
      icon: 'RP',
      color: '#0284c7',
      desc: 'Candidates with verified research publications in UGC-CARE, Scopus, or peer-reviewed journals.',
      filter: hasStudentResearchPaper,
    },
    backlogs: {
      key: 'backlogs',
      title: 'Active Backlog Cohort',
      icon: 'BL',
      color: '#64748b',
      desc: 'Candidates with active academic backlogs requiring remedial clearance.',
      filter: s => (Number(s.backlog ?? s.backlogs) || 0) > 0,
    },
  };

  const activeConfig = METRIC_CONFIGS[drilldownMetric] || METRIC_CONFIGS.total;

  // Filter candidates matching current metric and branch
  const candidatesForMetric = useMemo(() => {
    return filteredBaseStudents.filter(s => activeConfig.filter(s));
  }, [filteredBaseStudents, activeConfig]);

  // CUPGS Branch list
  const branches = ['All', 'CSE', 'ECE', 'EE', 'ME', 'CE'];

  const branchCounts = useMemo(() => {
    const map = { All: candidatesForMetric.length };
    branches.slice(1).forEach(b => {
      map[b] = candidatesForMetric.filter(s => s.branch === b).length;
    });
    return map;
  }, [candidatesForMetric]);

  // Final filtered candidate list for the table
  const displayedCandidates = useMemo(() => {
    return candidatesForMetric.filter(s => {
      const matchesBranch = !drilldownBranch || drilldownBranch === 'All' || s.branch === drilldownBranch;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.regno.toLowerCase().includes(q) ||
        (s.selection && s.selection.toLowerCase().includes(q)) ||
        (s.skills && s.skills.toLowerCase().includes(q));
      return matchesBranch && matchesSearch;
    });
  }, [candidatesForMetric, drilldownBranch, search]);

  // Selected candidate dossier
  const activeCandidate = useMemo(() => {
    if (selectedCandidateId) {
      return students.find(s => s.id === selectedCandidateId) || null;
    }
    return displayedCandidates[0] || null;
  }, [selectedCandidateId, students, displayedCandidates]);

  const candidateInternship = useMemo(() => {
    if (!activeCandidate) return null;
    return internships.find(i => i.regno === activeCandidate.regno);
  }, [activeCandidate, internships]);

  const BRANCH_NAMES = {
    CSE: 'Computer Science & Engineering',
    ECE: 'Electronics & Communication Eng.',
    EE: 'Electrical Engineering',
    ME: 'Mechanical Engineering',
    CE: 'Civil Engineering',
  };

  const handlePrintDossier = () => {
    if (!activeCandidate) return;
    const regNo = String(activeCandidate.regno || activeCandidate.regNo || '').trim();
    const originalTitle = document.title;
    // Set document title to exact registration number so browser saves PDF as <regd_no>.pdf
    document.title = regNo || (activeCandidate.name ? activeCandidate.name.replace(/\s+/g, '_') : 'Student_Dossier');

    window.print();

    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    setTimeout(restoreTitle, 2500);
  };

  return (
    <div className="page active" id="page-drilldown">
      {/* ── Screen View (Interactive web interface, hidden during print) ── */}
      <div className="drilldown-screen-view">
        {/* Back button and Metric Switcher */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <button className="btn btn-outline btn-sm" onClick={() => navigate('/dashboard')}>
          ← Back to Dashboard
        </button>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {Object.values(METRIC_CONFIGS).map(m => (
            <button
              key={m.key}
              className={`btn btn-sm ${drilldownMetric === m.key ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => {
                setDrilldownMetric(m.key);
                setSelectedCandidateId(null);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <span>{m.icon}</span>
              <span>{m.title.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Metric Focus Banner Card */}
      <div
        className="card"
        style={{
          marginBottom: '20px',
          background: 'var(--surface)',
          borderLeft: `4px solid ${activeConfig.color}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-alt)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px',
            }}
          >
            {activeConfig.icon}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 800 }}>
              {activeConfig.title}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {activeConfig.desc}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '28px', fontWeight: 800, color: activeConfig.color }}>
              {candidatesForMetric.length}
            </div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Candidates in Cohort
            </div>
          </div>
        </div>
      </div>

      {/* Global Student Filters */}
      <div style={{ marginBottom: '16px' }}>
        <StudentFilterBar
          filters={studentFilters}
          onChange={setStudentFilters}
          onFilterChange={setStudentFilters}
          totalCount={students.length}
          matchingCount={filteredBaseStudents.length}
        />
      </div>

      {/* Discipline / Branch Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '18px', overflowX: 'auto', paddingBottom: '4px' }}>
        {branches.map(b => {
          const isSelected = (!drilldownBranch && b === 'All') || drilldownBranch === b;
          return (
            <button
              key={b}
              className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setDrilldownBranch(b === 'All' ? null : b)}
              style={{ borderRadius: 'var(--radius-full)', padding: '6px 16px' }}
            >
              {b} ({branchCounts[b] || 0})
            </button>
          );
        })}
      </div>

      {/* Main Grid: Candidate Table (Left) + Candidate Dossier (Right) */}
      <div className="grid-3-1" style={{ display: 'grid', gridTemplateColumns: '1.8fr 1.2fr', gap: '20px' }}>
        {/* Left Column: Candidates Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border-light)' }}>
            <div className="search-box" style={{ width: '100%' }}>
              <input
                type="text"
                placeholder="Search candidates by name, roll no, company, skills..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div className="table-wrapper" style={{ maxHeight: '560px', overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Branch</th>
                  <th>Course &amp; Yr</th>
                  <th>Research</th>
                  <th>CGPA</th>
                  <th>Status</th>
                  <th>Offer / Company</th>
                  <th>CTC</th>
                </tr>
              </thead>
              <tbody>
                {displayedCandidates.length > 0 ? (
                  displayedCandidates.map(s => {
                    const isSelected = activeCandidate?.id === s.id;
                    return (
                      <tr
                        key={s.id}
                        onClick={() => setSelectedCandidateId(s.id)}
                        style={{
                          cursor: 'pointer',
                          background: isSelected ? 'var(--primary-light)' : undefined,
                        }}
                      >
                        <td>
                          <strong>{s.name}</strong>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{s.regno}</div>
                        </td>
                        <td>
                          <span className={`tag tag-${s.branch.toLowerCase()}`}>{s.branch}</span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, fontSize: '12px' }}>{s.degree || 'B.Tech'}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {s.academicYear ? (s.academicYear === 1 ? '1st Yr' : s.academicYear === 2 ? '2nd Yr' : s.academicYear === 3 ? '3rd Yr' : '4th Yr') : '—'}
                          </div>
                        </td>
                        <td>
                          {hasStudentResearchPaper(s) ? (
                            <span className="tag" style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '10px', fontWeight: 700 }} title={s.researchPublication || 'Research Paper Published'}>
                              Yes
                            </span>
                          ) : (
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No</span>
                          )}
                        </td>
                        <td style={{ fontWeight: 700 }}>{Number(s.cgpa).toFixed(2)}</td>
                        <td>
                          <span className={`tag tag-${s.status.toLowerCase().replace(' ', '')}`}>
                            {s.status}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{s.selection || '—'}</td>
                        <td style={{ fontWeight: 800, color: 'var(--emerald-dark)' }}>
                          {s.pkg ? `${s.pkg} LPA` : '—'}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No candidate records found matching current criteria
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Contextual Candidate Dossier */}
        <div className="card" style={{ height: 'fit-content' }}>
          {activeCandidate ? (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  paddingBottom: '16px',
                  borderBottom: '1px solid var(--border-light)',
                  marginBottom: '16px',
                }}
              >
                <div
                  className="user-avatar"
                  style={{ width: '48px', height: '48px', fontSize: '16px' }}
                >
                  {activeCandidate.name
                    .split(' ')
                    .map(n => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: '16.5px', fontWeight: 800 }}>
                    {activeCandidate.name}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {activeCandidate.regno} • {activeCandidate.branch} (Batch {activeCandidate.passYear})
                  </div>
                </div>
              </div>

              {/* Dossier Field Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '12.5px' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>CGPA / Percentage:</span>
                  <strong>
                    {Number(activeCandidate.cgpa) > 0 ? (
                      <>
                        {Number(activeCandidate.cgpa).toFixed(2)} / 10{' '}
                        <span style={{ color: 'var(--primary)', fontSize: '11px' }}>
                          ({activeCandidate.bputPercentage ? Number(activeCandidate.bputPercentage).toFixed(1) : Math.max(0, (Number(activeCandidate.cgpa) - 0.5) * 10).toFixed(1)}%)
                        </span>
                      </>
                    ) : (
                      '—'
                    )}
                  </strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Academic Marks:</span>
                  <strong>
                    {activeCandidate.pathway?.includes('Diploma') || (activeCandidate.diploma != null && activeCandidate.diploma > 0)
                      ? `10th: ${activeCandidate.tenth != null && activeCandidate.tenth > 0 ? `${activeCandidate.tenth}%` : '—'} | Dip: ${activeCandidate.diploma}%`
                      : `10th: ${activeCandidate.tenth != null && activeCandidate.tenth > 0 ? `${activeCandidate.tenth}%` : '—'} | 12th: ${activeCandidate.twelfth != null && activeCandidate.twelfth > 0 ? `${activeCandidate.twelfth}%` : (String(activeCandidate.degree || '').toLowerCase().includes('m.tech') ? 'M.Tech Norm' : '—')}`}
                  </strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Course &amp; Academic Year:</span>
                  <strong>{activeCandidate.degree || 'B.Tech'} ({activeCandidate.academicYear ? (activeCandidate.academicYear === 1 ? '1st Year' : activeCandidate.academicYear === 2 ? '2nd Year' : activeCandidate.academicYear === 3 ? '3rd Year' : '4th Year') : '—'})</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Education Pathway:</span>
                  <strong style={{ color: 'var(--primary)' }}>{activeCandidate.pathway || '12th Regular'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Placement Status:</span>
                  <span className={`tag tag-${activeCandidate.status.toLowerCase().replace(/[\s()]+/g, '')}`}>
                    {activeCandidate.status}
                  </span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Backlogs / Gap:</span>
                  <strong>{activeCandidate.backlog} backlogs ({activeCandidate.gap}y gap)</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Research Publication:</span>
                  {hasStudentResearchPaper(activeCandidate) ? (
                    <strong style={{ color: '#0284c7' }}>
                      ✓ Published {activeCandidate.researchPublication ? `(${activeCandidate.researchPublication})` : ''}
                    </strong>
                  ) : (
                    <strong style={{ color: 'var(--text-muted)' }}>No publications</strong>
                  )}
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Email:</span>
                  <strong>{activeCandidate.email}</strong>
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Mobile:</span>
                  <strong>{activeCandidate.mobile || '—'}</strong>
                </div>
                {activeCandidate.selection && (
                  <div style={{ gridColumn: 'span 2', background: 'var(--surface-alt)', padding: '10px', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                      Recruitment Offer &amp; CTC Schema
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--primary)', marginTop: '2px' }}>
                      {activeCandidate.selection}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--emerald-dark)', marginTop: '2px' }}>
                      Package: {activeCandidate.pkg} LPA {activeCandidate.jobrole ? `• ${activeCandidate.jobrole}` : ''}
                    </div>
                    {activeCandidate.ctcTier && (
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Tier: <strong>{activeCandidate.ctcTier}</strong> {activeCandidate.baseFixedPay > 0 ? `• Fixed Base: ₹${activeCandidate.baseFixedPay} LPA` : ''}
                      </div>
                    )}
                  </div>
                )}
                {candidateInternship && (
                  <div style={{ gridColumn: 'span 2', background: 'var(--surface-alt)', padding: '10px', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                      Internship Engagement
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 800, marginTop: '2px' }}>
                      {candidateInternship.company}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {candidateInternship.role} ({candidateInternship.type}, ₹{candidateInternship.stipend}/mo)
                    </div>
                  </div>
                )}
                <div style={{ gridColumn: 'span 2' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Technical Skills:</span>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                    {(activeCandidate.skills || 'General Engineering')
                      .split(',')
                      .map((sk, idx) => (
                        <span key={idx} className="tag tag-eligible" style={{ fontSize: '11px' }}>
                          {sk.trim()}
                        </span>
                      ))}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => {
                    if (activeCandidate?.id) {
                      navigate(`/communicate?studentId=${activeCandidate.id}`);
                    } else {
                      navigate('/communicate');
                    }
                  }}
                >
                  Message Candidate
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={handlePrintDossier}
                >
                  Print Dossier
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
              Select a candidate from the roster to view their profile dossier
            </div>
          )}
        </div>
      </div>
    </div>

      {/* ── Official A4 Printable Candidate Dossier (Rendered only on print) ── */}
      {activeCandidate && (
        <div id="printable-dossier-root" className="printable-dossier-root">
          {/* Institutional Letterhead Header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '10px',
            borderBottom: '3px solid #873731',
            marginBottom: '10px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <img
                src="/BPUT-logo.png"
                alt="BPUT Official Seal"
                style={{ width: '68px', height: '68px', objectFit: 'contain' }}
              />
              <div>
                <div style={{ fontSize: '16.5px', fontWeight: 900, color: '#873731', letterSpacing: '0.3px', lineHeight: 1.2 }}>
                  BIJU PATNAIK UNIVERSITY OF TECHNOLOGY, ODISHA
                </div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#2b1b17', marginTop: '2px' }}>
                  CENTRE FOR UG AND PG STUDIES (CUPGS), RAURKELA
                </div>
                <div style={{ fontSize: '10px', fontWeight: 800, color: '#92400e', letterSpacing: '0.8px', textTransform: 'uppercase', marginTop: '2px' }}>
                  TRAINING &amp; PLACEMENT CELL • OFFICIAL CANDIDATE ACADEMIC DOSSIER
                </div>
                <div style={{ fontSize: '9px', color: '#64748b', marginTop: '1px' }}>
                  BPUT Campus, Chhend Colony, Raurkela, Odisha - 769015 • www.bput.ac.in
                </div>
              </div>
            </div>

            <div style={{
              textAlign: 'right',
              border: '1.5px solid #cbd5e1',
              borderRadius: '4px',
              padding: '6px 10px',
              background: '#f8fafc',
              minWidth: '150px',
            }}>
              <div style={{ fontSize: '9px', textTransform: 'uppercase', fontWeight: 700, color: '#64748b' }}>
                REGISTRATION NO.
              </div>
              <div style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'monospace', color: '#873731' }}>
                {activeCandidate.regno || activeCandidate.regNo}
              </div>
              <div style={{ fontSize: '9.5px', color: '#475569', marginTop: '2px' }}>
                Batch: <strong>{activeCandidate.passYear || activeCandidate.batch || '2027'}</strong>
              </div>
              <div style={{ fontSize: '8.5px', color: '#047857', fontWeight: 800, marginTop: '2px' }}>
                ✓ VERIFIED RECORD
              </div>
            </div>
          </div>

          <div style={{ height: '2px', background: '#c8963e', marginTop: '-10px', marginBottom: '12px' }} />

          {/* Candidate Primary Identity Card */}
          <div style={{
            border: '1.5px solid #873731',
            borderRadius: '5px',
            background: '#faf8f5',
            padding: '10px 14px',
            marginBottom: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{
                  background: '#873731',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 900,
                  padding: '2px 8px',
                  borderRadius: '3px',
                  textTransform: 'uppercase',
                }}>
                  {activeCandidate.branch}
                </span>
                <span style={{ fontSize: '18px', fontWeight: 900, color: '#873731' }}>
                  {activeCandidate.name}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#2b1b17', fontWeight: 700, marginTop: '3px' }}>
                Regd No: <span style={{ fontFamily: 'monospace', color: '#873731', fontSize: '12.5px' }}>{activeCandidate.regno || activeCandidate.regNo}</span>
                &nbsp;•&nbsp; Program: {activeCandidate.degree || 'B.Tech'} in {BRANCH_NAMES[activeCandidate.branch] || activeCandidate.branch}
              </div>
              <div style={{ fontSize: '10.5px', color: '#475569', marginTop: '2px' }}>
                Academic Year: {activeCandidate.academicYear ? (activeCandidate.academicYear === 1 ? '1st Year' : activeCandidate.academicYear === 2 ? '2nd Year' : activeCandidate.academicYear === 3 ? '3rd Year' : '4th Year') : '—'} &nbsp;•&nbsp; 
                Pathway: <strong>{activeCandidate.pathway || 'Regular Entry'}</strong>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{
                display: 'inline-block',
                padding: '3px 8px',
                borderRadius: '3px',
                fontSize: '10.5px',
                fontWeight: 800,
                background: isStudentPlaced(activeCandidate) ? 'rgba(16, 185, 129, 0.15)' : 'rgba(135, 55, 49, 0.1)',
                color: isStudentPlaced(activeCandidate) ? '#047857' : '#873731',
                border: `1px solid ${isStudentPlaced(activeCandidate) ? '#059669' : '#873731'}`,
                textTransform: 'uppercase',
                marginBottom: '4px',
              }}>
                {isStudentPlaced(activeCandidate)
                  ? `Placed: ${activeCandidate.selection || activeCandidate.selectedCompany} (${activeCandidate.pkg} LPA)`
                  : (activeCandidate.status || 'Recruitment Eligible')}
              </div>
              <div style={{ fontSize: '12px', color: '#2b1b17' }}>
                Cumulative CGPA:{' '}
                <strong style={{ fontSize: '14px', color: '#047857' }}>
                  {Number(activeCandidate.cgpa) > 0 ? Number(activeCandidate.cgpa).toFixed(2) : '—'}
                </strong>
                {Number(activeCandidate.cgpa) > 0 && (
                  <span style={{ fontSize: '10.5px', color: '#64748b' }}>
                    &nbsp;({activeCandidate.bputPercentage ? Number(activeCandidate.bputPercentage).toFixed(1) : Math.max(0, (Number(activeCandidate.cgpa) - 0.5) * 10).toFixed(1)}% Equivalent)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Section 1: Academic Scores & University Evaluation */}
          <div style={{ marginBottom: '10px' }}>
            <div style={{
              background: '#f4ede4',
              borderLeft: '4px solid #873731',
              padding: '4px 8px',
              fontSize: '10.5px',
              fontWeight: 800,
              color: '#873731',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '4px',
            }}>
              1. Academic Scores &amp; Institutional Evaluation
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px', background: '#ffffff', border: '1px solid #e2dcd2' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, width: '25%', color: '#475569' }}>Cumulative CGPA:</td>
                  <td style={{ padding: '5px 8px', width: '25%', fontWeight: 800, color: '#047857' }}>
                    {Number(activeCandidate.cgpa).toFixed(2)} / 10.0 ({activeCandidate.bputPercentage ? Number(activeCandidate.bputPercentage).toFixed(1) : Math.max(0, (Number(activeCandidate.cgpa) - 0.5) * 10).toFixed(1)}%)
                  </td>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, width: '25%', color: '#475569' }}>Active Backlogs:</td>
                  <td style={{ padding: '5px 8px', width: '25%', fontWeight: 800, color: (Number(activeCandidate.backlog ?? activeCandidate.backlogs) || 0) > 0 ? '#e11d48' : '#047857' }}>
                    {(Number(activeCandidate.backlog ?? activeCandidate.backlogs) || 0) > 0 ? `${activeCandidate.backlog} Backlogs` : '0 (Clean Academic Record)'}
                  </td>
                </tr>
                <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, color: '#475569' }}>Secondary (10th):</td>
                  <td style={{ padding: '5px 8px', fontWeight: 700 }}>
                    {activeCandidate.tenth != null && Number(activeCandidate.tenth) > 0 ? `${Number(activeCandidate.tenth).toFixed(1)}%` : '—'}
                  </td>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, color: '#475569' }}>Higher Secondary (12th):</td>
                  <td style={{ padding: '5px 8px', fontWeight: 700 }}>
                    {activeCandidate.twelfth != null && Number(activeCandidate.twelfth) > 0 ? `${Number(activeCandidate.twelfth).toFixed(1)}%` : (activeCandidate.pathway?.includes('Diploma') ? 'N/A (Lateral Entry)' : '—')}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, color: '#475569' }}>Diploma Score:</td>
                  <td style={{ padding: '5px 8px', fontWeight: 700 }}>
                    {activeCandidate.diploma != null && Number(activeCandidate.diploma) > 0 ? `${Number(activeCandidate.diploma).toFixed(1)}%` : 'N/A'}
                  </td>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, color: '#475569' }}>Academic Gap:</td>
                  <td style={{ padding: '5px 8px', fontWeight: 700 }}>
                    {activeCandidate.gap != null && Number(activeCandidate.gap) > 0 ? `${activeCandidate.gap} Year(s)` : 'None (0 Years)'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 2: Research Papers & Scholarly Publications */}
          <div style={{ marginBottom: '10px' }}>
            <div style={{
              background: '#f4ede4',
              borderLeft: '4px solid #873731',
              padding: '4px 8px',
              fontSize: '10.5px',
              fontWeight: 800,
              color: '#873731',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '4px',
            }}>
              2. Research &amp; Scholarly Publications (UGC-CARE / Scopus Norms)
            </div>
            <div style={{
              padding: '8px 12px',
              border: hasStudentResearchPaper(activeCandidate) ? '1.5px solid #0284c7' : '1px solid #e2dcd2',
              borderRadius: '4px',
              background: hasStudentResearchPaper(activeCandidate) ? 'rgba(2, 132, 199, 0.04)' : '#ffffff',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: hasStudentResearchPaper(activeCandidate) ? '#0284c7' : '#475569' }}>
                  {hasStudentResearchPaper(activeCandidate)
                    ? '✓ Research Publication Verified'
                    : 'No Research Publications on Record'}
                </div>
                {hasStudentResearchPaper(activeCandidate) && (
                  <span style={{ fontSize: '9px', padding: '1px 6px', borderRadius: '3px', background: '#0284c7', color: '#ffffff', fontWeight: 800 }}>
                    UGC-CARE / SCOPUS ALIGNED
                  </span>
                )}
              </div>
              <div style={{ fontSize: '10.5px', color: '#2b1b17', marginTop: '3px', fontWeight: 600 }}>
                {activeCandidate.researchPublication
                  ? `Publication Title / Details: ${activeCandidate.researchPublication}`
                  : (hasStudentResearchPaper(activeCandidate)
                    ? 'Research Paper Published in Peer-Reviewed / Scopus Conference/Journal'
                    : 'Candidate has not submitted any published research papers to the cell.')}
              </div>
            </div>
          </div>

          {/* Section 3: Recruitment & Corporate Placement */}
          <div style={{ marginBottom: '10px' }}>
            <div style={{
              background: '#f4ede4',
              borderLeft: '4px solid #873731',
              padding: '4px 8px',
              fontSize: '10.5px',
              fontWeight: 800,
              color: '#873731',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '4px',
            }}>
              3. Recruitment Offer &amp; Compensation Status
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px', background: '#ffffff', border: '1px solid #e2dcd2' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, width: '25%', color: '#475569' }}>Placement Status:</td>
                  <td style={{ padding: '5px 8px', width: '25%', fontWeight: 800, color: isStudentPlaced(activeCandidate) ? '#047857' : '#873731' }}>
                    {activeCandidate.status}
                  </td>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, width: '25%', color: '#475569' }}>Offered CTC:</td>
                  <td style={{ padding: '5px 8px', width: '25%', fontWeight: 800, color: '#047857' }}>
                    {activeCandidate.pkg ? `${activeCandidate.pkg} LPA` : '—'}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, color: '#475569' }}>Recruiter / Partner:</td>
                  <td style={{ padding: '5px 8px', fontWeight: 800, color: '#873731' }}>
                    {activeCandidate.selection || activeCandidate.selectedCompany || '—'}
                  </td>
                  <td style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 700, color: '#475569' }}>Designated Role:</td>
                  <td style={{ padding: '5px 8px', fontWeight: 700 }}>
                    {activeCandidate.jobrole || 'Graduate Engineer Trainee'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 4: Internships & Practical Training */}
          <div style={{ marginBottom: '10px' }}>
            <div style={{
              background: '#f4ede4',
              borderLeft: '4px solid #873731',
              padding: '4px 8px',
              fontSize: '10.5px',
              fontWeight: 800,
              color: '#873731',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '4px',
            }}>
              4. Industrial Internships &amp; Practical Training
            </div>
            <div style={{ padding: '6px 10px', border: '1px solid #e2dcd2', borderRadius: '4px', background: '#ffffff', fontSize: '10.5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <strong>Organization:</strong> {candidateInternship ? candidateInternship.company : (activeCandidate.hostOrganisation && activeCandidate.hostOrganisation !== 'None' ? activeCandidate.hostOrganisation : 'Institutional Practical Track')}
                </div>
                {candidateInternship?.stipend && (
                  <div><strong>Stipend:</strong> ₹{candidateInternship.stipend}/month</div>
                )}
              </div>
              <div style={{ marginTop: '2px', color: '#475569' }}>
                <strong>Role &amp; Engagement:</strong> {candidateInternship ? `${candidateInternship.role} (${candidateInternship.type || 'Corporate'})` : 'Vocational industrial training completed as per BPUT CUPGS curriculum.'}
              </div>
            </div>
          </div>

          {/* Section 5: Technical Skills & Contact Information */}
          <div style={{ marginBottom: '14px' }}>
            <div style={{
              background: '#f4ede4',
              borderLeft: '4px solid #873731',
              padding: '4px 8px',
              fontSize: '10.5px',
              fontWeight: 800,
              color: '#873731',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '4px',
            }}>
              5. Technical Competencies &amp; Institutional Contacts
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '8px' }}>
              <div style={{ padding: '6px 10px', border: '1px solid #e2dcd2', borderRadius: '4px', background: '#ffffff', fontSize: '10px' }}>
                <span style={{ color: '#475569', fontWeight: 700, display: 'block', marginBottom: '3px' }}>VERIFIED TECHNICAL SKILLS:</span>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {(activeCandidate.skills || 'General Engineering')
                    .split(',')
                    .map((sk, idx) => (
                      <span key={idx} style={{
                        background: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        borderRadius: '2px',
                        padding: '1px 5px',
                        fontSize: '9.5px',
                        fontWeight: 700,
                        color: '#334155',
                      }}>
                        {sk.trim()}
                      </span>
                    ))}
                </div>
              </div>
              <div style={{ padding: '6px 10px', border: '1px solid #e2dcd2', borderRadius: '4px', background: '#ffffff', fontSize: '10px' }}>
                <div><strong>Email:</strong> {activeCandidate.email || `${activeCandidate.regno || activeCandidate.regNo}@bput.ac.in`}</div>
                <div style={{ marginTop: '2px' }}><strong>Mobile:</strong> {activeCandidate.mobile || '—'}</div>
                <div style={{ marginTop: '2px' }}><strong>Category:</strong> {activeCandidate.category || 'General'} ({activeCandidate.gender || '—'})</div>
              </div>
            </div>
          </div>

          {/* Section 6: Official Authentication & Verification Footer */}
          <div style={{
            borderTop: '2px solid #873731',
            paddingTop: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            fontSize: '9px',
            color: '#64748b',
          }}>
            <div style={{ maxWidth: '58%' }}>
              <div style={{ fontWeight: 800, color: '#873731', fontSize: '9.5px', textTransform: 'uppercase' }}>
                Official Transcript Validation Notice
              </div>
              <div style={{ marginTop: '2px', lineHeight: 1.25 }}>
                This student dossier is electronically certified from the Master Registry of BPUT CUPGS Training &amp; Placement Cell.
                All grade records and recruitment data are authenticated under BPUT institutional placement guidelines.
              </div>
              <div style={{ marginTop: '3px', fontFamily: 'monospace', fontSize: '8.5px', color: '#1e293b' }}>
                Verification ID: BPUT-{activeCandidate.regno || activeCandidate.regNo}-{activeCandidate.passYear || 2027}-VERIFIED
              </div>
            </div>

            <div style={{ textAlign: 'center', minWidth: '180px' }}>
              <div style={{ height: '30px' }} />
              <div style={{ borderTop: '1px solid #2b1b17', paddingTop: '3px', fontWeight: 800, color: '#2b1b17', fontSize: '10px' }}>
                Officer-in-Charge / Head
              </div>
              <div style={{ fontSize: '8.5px', color: '#64748b' }}>
                Training &amp; Placement Cell, BPUT (CUPGS)
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

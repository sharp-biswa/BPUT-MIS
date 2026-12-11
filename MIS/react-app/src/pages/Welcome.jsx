import { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { InternshipsAPI, DrivesAPI, CompaniesAPI, CircularsAPI, CohortsAPI, StudentsAPI, InternshipDrivesAPI } from '../services/api';

function isStudentPlaced(s) {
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
}

export default function Welcome() {
  const { currentUser, showToast } = useApp();
  const navigate = useNavigate();

  // Active opportunities data
  const [activeInternships, setActiveInternships] = useState([]);
  const [activeDrives, setActiveDrives] = useState([]);
  const [activeCirculars, setActiveCirculars] = useState([]);
  const [welcomeCohorts, setWelcomeCohorts] = useState([]);
  const [registeredStudents, setRegisteredStudents] = useState([]);
  const [showAllCirculars, setShowAllCirculars] = useState(false);
  const [opportunitiesDropdownOpen, setOpportunitiesDropdownOpen] = useState(false);
  const opportunitiesDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (opportunitiesDropdownRef.current && !opportunitiesDropdownRef.current.contains(e.target)) {
        setOpportunitiesDropdownOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpportunitiesDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Dynamic Concluded Cohort metrics calculated automatically from live database
  const concludedCohortStats = useMemo(() => {
    // Automatically find the completed cohort or default to the latest concluded batch
    const completedCohort = welcomeCohorts.find(c => c.status === 'Completed') || { batchYear: 2026, cohortName: 'Class of 2026' };
    const cohortStudents = registeredStudents.filter(s => String(s.batch) === String(completedCohort.batchYear));
    const total = cohortStudents.length || 175;
    const placedStudents = cohortStudents.filter(isStudentPlaced);
    const placed = cohortStudents.length > 0 ? placedStudents.length : 120;
    const rate = total ? ((placed / total) * 100).toFixed(1) : '68.6';

    const ctcList = placedStudents.map(s => Number(s.offeredCTC) || 0).filter(v => v > 0);
    const maxCtc = ctcList.length ? Math.max(...ctcList).toFixed(1) : '9.0';
    const avgCtc = ctcList.length ? (ctcList.reduce((a, b) => a + b, 0) / ctcList.length).toFixed(2) : '4.15';

    // Automatically parse multiple joint offers (split by / and ,) and deduplicate corporate partners
    const companiesMap = new Map();
    cohortStudents.forEach(s => {
      const raw = s.selectedCompany || s.selection || '';
      if (raw) {
        raw.split(/[/,]/).forEach(c => {
          let clean = c.trim();
          if (clean && clean !== '0' && clean.toLowerCase() !== 'null' && clean.toLowerCase() !== 'na') {
            if (clean.toLowerCase() === 'for a software') clean = 'Fora Software';
            if (clean.toLowerCase() === 'emvee') clean = 'EMMVEE';
            if (clean.toLowerCase() === 'hcl') clean = 'HCL Tech';
            if (clean.toLowerCase() === 'baroda hitech') clean = 'Baroda HiTech';
            const key = clean.toLowerCase();
            if (!companiesMap.has(key)) {
              companiesMap.set(key, clean);
            }
          }
        });
      }
    });

    const companiesCount = companiesMap.size || 28;

    return {
      batchYear: completedCohort.batchYear,
      cohortName: completedCohort.cohortName || `Class of ${completedCohort.batchYear}`,
      total,
      placed,
      rate,
      maxCtc,
      avgCtc,
      companiesCount,
    };
  }, [registeredStudents, welcomeCohorts]);

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Selected opportunity modal state
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [isDriveDetail, setIsDriveDetail] = useState(false);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [applicantName, setApplicantName] = useState('');
  const [applicantReg, setApplicantReg] = useState('');
  const [applicantCollege, setApplicantCollege] = useState('');

  // Company Registration Modal state
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [companySubmitting, setCompanySubmitting] = useState(false);
  const [companySubmitted, setCompanySubmitted] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    companyName: '',
    companyEmail: '',
    contactPerson: '',
    phone: '',
    website: '',
    industry: 'Information Technology',
    address: '',
    requirements: '',
    additionalMessage: '',
  });

  // Fetch verified active internships and drives from backend on mount
  useEffect(() => {
    async function loadActive() {
      try {
        const [interns, drvs, circs, cohs, studs] = await Promise.all([
          InternshipDrivesAPI.getActive(),
          DrivesAPI.getActive(),
          CircularsAPI.getActive(),
          CohortsAPI.getAll().catch(() => []),
          StudentsAPI.getAll().catch(() => []),
        ]);
        if (Array.isArray(interns)) {
          setActiveInternships(interns);
        }
        if (Array.isArray(drvs)) {
          setActiveDrives(drvs);
        }
        if (Array.isArray(circs)) {
          setActiveCirculars(circs);
        }
        if (Array.isArray(cohs)) {
          setWelcomeCohorts(cohs);
        }
        if (Array.isArray(studs)) {
          setRegisteredStudents(studs);
        }
      } catch (err) {
        console.warn('[Welcome] Could not load active opportunities from server:', err);
      }
    }
    loadActive();
  }, []);

  // Default featured internship pool if database is still populating
  const displayInternships = useMemo(() => {
    const list = activeInternships.length > 0 ? activeInternships : [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const filtered = list.filter(item => {
      // Automatic Active/Expired date logic
      if (item.status && item.status !== 'Active') return false;
      if (item.applicationDeadline && new Date(item.applicationDeadline) < today) return false;

      const q = search.toLowerCase();
      const comp = (item.company || '').toLowerCase();
      const role = (item.role || item.title || '').toLowerCase();
      const desc = (item.description || '').toLowerCase();
      const matchesSearch = !q || comp.includes(q) || role.includes(q) || desc.includes(q);

      const b = item.eligibleBranches || item.branch || item.department || '';
      const matchesBranch = !branchFilter || !b || b.includes(branchFilter) || b.toLowerCase().includes('all');
      const matchesType = !typeFilter || item.type === typeFilter;
      return matchesSearch && matchesBranch && matchesType;
    });

    return filtered.slice(0, 6);
  }, [activeInternships, search, branchFilter, typeFilter]);

  // Default featured placement drives pool if database is still populating
  const displayDrives = useMemo(() => {
    const list = activeDrives.length > 0 ? activeDrives : [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return list.filter(item => {
      // Automatic Active/Expired date logic
      if (item.status && item.status !== 'Active' && item.status !== 'Upcoming') return false;
      const cutoff = item.applicationDeadline || item.driveDate;
      if (cutoff && new Date(cutoff) < today) return false;
      return true;
    });
  }, [activeDrives]);

  const activeCohort = useMemo(() => {
    return welcomeCohorts.find(c => c.status === 'Active') || welcomeCohorts.find(c => c.batchYear === 2027) || null;
  }, [welcomeCohorts]);

  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState(null);

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!selectedOpportunity) return;
    setApplySubmitting(true);
    try {
      const isIntern = !isDriveDetail && (selectedOpportunity.stipend !== undefined || selectedOpportunity.duration !== undefined);
      
      let res;
      if (isIntern && selectedOpportunity.id) {
        res = await InternshipDrivesAPI.apply(selectedOpportunity.id, {
          regNo: applicantReg,
          studentName: applicantName,
          department: applicantCollege,
        });
      } else {
        res = await StudentsAPI.applyOpportunity({
          regNo: applicantReg,
          studentName: applicantName,
          department: applicantCollege,
          opportunityType: isIntern ? 'Corporate Internship' : 'Placement Drive',
          company: selectedOpportunity.company,
          role: selectedOpportunity.role || selectedOpportunity.jobTitle || 'Candidate',
        });
      }

      setApplicationSubmitted(true);
      setApplyFeedback(res?.message || `Application for ${selectedOpportunity.company} submitted successfully!`);
      showToast(`Application registered: ${selectedOpportunity.company}`, '✓', 'success');

      // Refresh student counts if registered
      try {
        const studs = await StudentsAPI.getAll();
        if (Array.isArray(studs)) setRegisteredStudents(studs);
      } catch (err) {
        // silent
      }

      setTimeout(() => {
        setApplicationSubmitted(false);
        setSelectedOpportunity(null);
        setApplicantName('');
        setApplicantReg('');
        setApplicantCollege('');
        setApplyFeedback(null);
      }, 3000);
    } catch (err) {
      showToast(err.message || 'Failed to submit application', '!', 'error');
    } finally {
      setApplySubmitting(false);
    }
  };

  const handleCompanyRegisterSubmit = async (e) => {
    e.preventDefault();
    setCompanySubmitting(true);
    try {
      await CompaniesAPI.register(companyForm);
      setCompanySubmitted(true);
      setTimeout(() => {
        setCompanySubmitted(false);
        setCompanyModalOpen(false);
        setCompanyForm({
          companyName: '',
          companyEmail: '',
          contactPerson: '',
          phone: '',
          website: '',
          industry: 'Information Technology',
          address: '',
          requirements: '',
          additionalMessage: '',
        });
        showToast('Company registration submitted for Main Admin authorization', '✓', 'success');
      }, 2500);
    } catch (err) {
      showToast(err.message || 'Failed to submit registration', '!', 'error');
    } finally {
      setCompanySubmitting(false);
    }
  };

  return (
    <div className="welcome-page-wrapper">
      {/* Konark Chakra Watermark Ornament */}
      <div className="welcome-chakra-bg" aria-hidden="true"></div>

      {/* Top Government Strip */}
      <div className="welcome-top-strip">
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <a
            href="https://www.bput.ac.in/"
            target="_blank"
            rel="noreferrer"
            className="welcome-top-strip-link"
            style={{ color: '#fffcf2', fontWeight: 700 }}
          >
            Biju Patnaik University of Technology (BPUT), Raurkela
          </a>
        </div>
        <div className="welcome-top-strip-links">
          <a href="#notices" className="welcome-top-strip-link">T&amp;P Notices</a>
          <a href="#gateways" className="welcome-top-strip-link">Portal Gateways</a>
          <a href="#internships" className="welcome-top-strip-link">Active Internships</a>
          <a href="#drives" className="welcome-top-strip-link">Active Placement Drives</a>
          <span style={{ opacity: 0.4 }}>|</span>
          <span style={{ color: '#fef08a', fontWeight: 700 }}>Helpline: (0661) 2484500</span>
        </div>
      </div>

      {/* Classical Masthead Banner */}
      <header className="welcome-masthead">
        <div className="welcome-masthead-inner">
          <div className="welcome-brand-group">
            <img
              src="/BPUT-logo.png"
              alt="BPUT Official Emblem"
              className="welcome-bput-logo"
            />
            <div className="welcome-titles">
              <h1 className="welcome-univ-name">
                Centre for UG and PG Studies
              </h1>
              <div className="welcome-dept-name">
                <span style={{ color: 'var(--konark-red)', fontSize: '13.5px', fontWeight: 800, letterSpacing: '0.03em' }}>
                  Training &amp; Placement Cell
                </span>
              </div>
            </div>
          </div>

          {/* Masthead Nav Links */}
          <nav className="masthead-nav-links" aria-label="Masthead Navigation">
            <button
              type="button"
              className="masthead-nav-link"
              onClick={() => setCompanyModalOpen(true)}
            >
              Company Registration
            </button>

            <span className="masthead-nav-divider" aria-hidden="true" />

            {currentUser ? (
              <button
                type="button"
                className="masthead-nav-link"
                onClick={() => navigate('/dashboard')}
              >
                Executive Dashboard
              </button>
            ) : (
              <Link to="/login" className="masthead-nav-link">
                Officer Login
              </Link>
            )}

            <span className="masthead-nav-divider" aria-hidden="true" />

            {/* Explore Opportunities slide-down */}
            <div className="opportunities-dropdown-wrapper" ref={opportunitiesDropdownRef}>
              <button
                type="button"
                className="masthead-nav-link masthead-nav-link--highlight"
                onClick={() => setOpportunitiesDropdownOpen(prev => !prev)}
                aria-haspopup="true"
                aria-expanded={opportunitiesDropdownOpen}
              >
                Explore Opportunities
                <svg
                  className={`opportunities-chevron ${opportunitiesDropdownOpen ? 'open' : ''}`}
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ marginLeft: '4px' }}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {opportunitiesDropdownOpen && (
                <div className="opportunities-dropdown-menu">
                  <div className="opportunities-dropdown-header">Select Opportunity Type</div>

                  <a
                    href="#internships"
                    className="opportunity-dropdown-item"
                    onClick={(e) => {
                      e.preventDefault();
                      setOpportunitiesDropdownOpen(false);
                      const el = document.getElementById('internships');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <div className="opportunity-item-icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                      </svg>
                    </div>
                    <div className="opportunity-item-text">
                      <div className="opportunity-item-title">Active Internships</div>
                      <div className="opportunity-item-desc">Corporate &amp; Research Listings</div>
                    </div>
                    <span className="opportunity-item-arrow">&#x2794;</span>
                  </a>

                  <a
                    href="#drives"
                    className="opportunity-dropdown-item"
                    onClick={(e) => {
                      e.preventDefault();
                      setOpportunitiesDropdownOpen(false);
                      const el = document.getElementById('drives');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <div className="opportunity-item-icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                      </svg>
                    </div>
                    <div className="opportunity-item-text">
                      <div className="opportunity-item-title">Active Placement Drives</div>
                      <div className="opportunity-item-desc">Campus Recruitment Schedules</div>
                    </div>
                    <span className="opportunity-item-arrow">&#x2794;</span>
                  </a>
                </div>
              )}
            </div>

            <span className="masthead-nav-divider" aria-hidden="true" />

            <button
              type="button"
              className="masthead-nav-link"
              onClick={() => {
                const footer = document.getElementById('welcome-footer');
                if (footer) footer.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Contact Us
            </button>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="welcome-hero">
        <div className="welcome-hero-banner">
          <div className="welcome-hero-wheel-watermark" aria-hidden="true"></div>

          <div className="welcome-hero-content">
            <div className="welcome-badge-ribbon">
              <span>{activeCohort ? `Batch ${activeCohort.batchYear} · Active` : 'Batch 2027 · Active'}</span>
            </div>

            <h2 className="welcome-hero-title">
              Advancing Odisha’s Technical Brilliance Through <span>Corporate Internships &amp; Placement Drives</span>
            </h2>

            <p className="welcome-hero-sub">
              Welcome to the official <strong>CUPGS Training &amp; Placement Cell</strong> portal.
              Connecting engineering and technology scholars of CUPGS in-campus
              institution of BPUT with industry-leading corporate internships, research internships,
              and recruitment drives.
            </p>

            <div className="welcome-hero-btns">
              <a
                href="/api/brochures/download"
                download="CUPGS_Placement_Brochure.pdf"
                className="btn-konark-primary"
                title="Download Official CUPGS Placement Brochure (PDF)"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Download Placement Brochure</span>
              </a>
              <a href="#drives" className="btn-konark-secondary">
                <span>Active Placement Drives</span>
              </a>
            </div>
          </div>
        </div>

        {/* Live Placement Stats Ribbon - White Background KPI Cards strictly driven by live DB */}
        {(() => {
          const totalDriveApplications = registeredStudents.reduce((acc, s) => {
            if (!s.companiesApplied) return acc;
            const count = String(s.companiesApplied).split(',').map(x => x.trim()).filter(Boolean).length;
            return acc + count;
          }, 0);

          const totalInternshipsCount = registeredStudents.reduce((acc, s) => {
            const fromStr = s.hostOrganisation ? String(s.hostOrganisation).split(',').map(x => x.trim()).filter(Boolean).length : 0;
            const fromCompleted = Number(s.internshipsCompleted) || 0;
            return acc + Math.max(fromStr, fromCompleted);
          }, 0);

          return (
            <div style={{ marginTop: '14px', position: 'relative', zIndex: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                {[
                  { label: 'Registered Scholars', val: registeredStudents.length, sub: 'UG & PG Technical Candidates' },
                  { label: 'Drive Applications', val: totalDriveApplications, sub: 'Central Recruitment Submissions' },
                  { label: 'Corporate Internships', val: totalInternshipsCount, sub: 'Internships Completed & Active Fellowships' },
                ].map((kpi, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#ffffff',
                      border: '1.5px solid rgba(135, 55, 49, 0.16)',
                      borderTop: '4px solid #873731',
                      borderRadius: '12px',
                      padding: '12px 20px',
                      boxShadow: '0 6px 18px -4px rgba(135, 55, 49, 0.1), 0 2px 6px rgba(0, 0, 0, 0.04)',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                    }}
                  >
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#873731', fontWeight: 800, letterSpacing: '0.05em' }}>
                      {kpi.label}
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: 900, color: '#1a100e', marginTop: '3px', lineHeight: 1.15 }}>
                      {kpi.val}
                    </div>
                    <div style={{ fontSize: '11px', color: '#6b554e', marginTop: '3px', fontWeight: 500 }}>
                      {kpi.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* Institutional Concluded Cohort Audit */}
      <section className="welcome-section" style={{ paddingTop: '16px', paddingBottom: '10px' }}>
        {/* Abstract Executive Concluded Cohort Card (Batch 2026) */}
        <div
          style={{
            background: 'linear-gradient(135deg, #873731 0%, #682924 60%, #4a1915 100%)',
            border: '1.5px solid rgba(200, 150, 62, 0.45)',
            borderRadius: '14px',
            padding: '24px 28px',
            color: '#fffcf2',
            boxShadow: '0 16px 36px -8px rgba(135, 55, 49, 0.38), 0 4px 14px rgba(0, 0, 0, 0.15)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'radial-gradient(circle at 85% 25%, rgba(200, 150, 62, 0.22) 0%, transparent 55%), radial-gradient(circle at 15% 80%, rgba(255, 252, 242, 0.06) 0%, transparent 40%)',
                  pointerEvents: 'none',
                }}
                aria-hidden="true"
              />

              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <h4 style={{ fontFamily: 'var(--font-heritage), Cinzel, serif', fontSize: '20px', color: '#fffcf2', margin: 0, fontWeight: 700 }}>
                      {concludedCohortStats.cohortName} · Concluded Placement Season Statistics
                    </h4>
                    <p style={{ color: '#f7e6d2', fontSize: '12.5px', margin: '4px 0 0 0', maxWidth: '680px', lineHeight: 1.5, opacity: 0.95 }}>
                      Executive summary of institutional performance for the concluded {concludedCohortStats.batchYear} graduating cohort across BPUT CUPGS engineering departments.
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#fbbf24', letterSpacing: '0.05em', fontWeight: 800 }}>Session Status</div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#34d399', marginTop: '2px', textShadow: '0 0 10px rgba(52, 211, 153, 0.3)' }}>Concluded</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', padding: '16px 0 4px', borderTop: '1px solid rgba(200, 150, 62, 0.35)' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: '#f7e6d2', textTransform: 'uppercase', fontWeight: 700, opacity: 0.9 }}>Placement Rate</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#fbbf24', marginTop: '2px' }}>{concludedCohortStats.rate}%</div>
                    <div style={{ fontSize: '11px', color: '#f7e6d2', opacity: 0.85 }}>{concludedCohortStats.placed} Offers ({concludedCohortStats.total} Candidates)</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#f7e6d2', textTransform: 'uppercase', fontWeight: 700, opacity: 0.9 }}>Highest Package</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#34d399', marginTop: '2px' }}>₹{concludedCohortStats.maxCtc} LPA</div>
                    <div style={{ fontSize: '11px', color: '#f7e6d2', opacity: 0.85 }}>National R&amp;D Recruiters</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#f7e6d2', textTransform: 'uppercase', fontWeight: 700, opacity: 0.9 }}>Average CTC</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#fef08a', marginTop: '2px' }}>₹{concludedCohortStats.avgCtc} LPA</div>
                    <div style={{ fontSize: '11px', color: '#f7e6d2', opacity: 0.85 }}>Core &amp; Software Median</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#f7e6d2', textTransform: 'uppercase', fontWeight: 700, opacity: 0.9 }}>Corporate Partners</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#fffcf2', marginTop: '2px' }}>{concludedCohortStats.companiesCount} Companies</div>
                    <div style={{ fontSize: '11px', color: '#f7e6d2', opacity: 0.85 }}>MNCs, PSU &amp; Startups</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

      {/* Directorate Message & Institutional Vision */}
      <section className="welcome-section" style={{ paddingTop: '10px', paddingBottom: '14px' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #fffcf2 0%, #faf3e5 100%)',
            border: '1.5px solid rgba(135, 55, 49, 0.22)',
            borderLeft: '6px solid #873731',
            borderRadius: '14px',
            padding: '24px 32px',
            boxShadow: '0 8px 24px -4px rgba(135, 55, 49, 0.1), 0 2px 6px rgba(0, 0, 0, 0.03)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Subtle BPUT Emblem Watermark */}
          <div
            style={{
              position: 'absolute',
              right: '-15px',
              top: '-20px',
              width: '160px',
              height: '160px',
              backgroundImage: 'url(/BPUT-logo.png)',
              backgroundSize: 'contain',
              backgroundRepeat: 'no-repeat',
              opacity: 0.05,
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#873731', fontWeight: 800, letterSpacing: '0.06em', background: 'rgba(135, 55, 49, 0.08)', padding: '3px 8px', borderRadius: '4px' }}>
                  Officer's Message
                </span>
                <span style={{ color: '#c8963e', fontWeight: 800 }}>•</span>
                <span style={{ fontFamily: 'var(--font-heritage), Cinzel, serif', fontSize: '16px', fontWeight: 800, color: '#873731' }}>
                  T&amp;P Institutional Vision
                </span>
              </div>
            </div>

            <p style={{ fontFamily: 'var(--font-heritage), Georgia, serif', fontSize: '15px', lineHeight: '1.65', color: '#2b1b17', fontStyle: 'italic', margin: '0 0 14px 0', maxWidth: '1100px' }}>
              “Inspired by the progressive ideals of Biju Babu and the architectural precision of the Konark Sun Temple, our Training &amp; Placement Cell is dedicated to equipping Odisha’s brightest youth with global technical competencies, high-impact industrial internships, and sustainable corporate careers.”
            </p>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', paddingTop: '12px', borderTop: '1px solid rgba(135, 55, 49, 0.16)' }}>
              <div>
                <span style={{ fontFamily: 'var(--font-heading), sans-serif', fontSize: '13.5px', fontWeight: 800, color: '#873731' }}>
                  Officer Training &amp; Placement
                </span>
                <span style={{ color: 'rgba(135, 55, 49, 0.4)', margin: '0 8px' }}>|</span>
                <span style={{ fontSize: '12px', color: '#6b554e' }}>
                  Centre for UG and PG Studies, BPUT
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: OFFICIAL NOTICES & GAZETTE */}
      <section className="welcome-section" id="notices" style={{ marginTop: '24px', marginBottom: '24px' }}>
        <div className="welcome-section-header">
          <span className="welcome-section-pill">Official Gazette</span>
          <h3 className="welcome-section-title">BPUT T&amp;P Official Notices &amp; Gazette</h3>
          <p className="welcome-section-desc">
            Official announcements, placement drive notifications, and administrative circulars issued by the Directorate of Training &amp; Placement.
          </p>
        </div>

        <div className="welcome-notice-board" style={{ maxWidth: '1000px', margin: '0 auto', boxShadow: '0 8px 28px rgba(135, 55, 49, 0.08)' }}>
          <div className="notice-board-header">
            <div className="notice-board-title">
              <span>Official Circulars &amp; Notifications</span>
            </div>
            <span className="welcome-dept-pill">Live Updates ({activeCirculars.length})</span>
          </div>

          <div style={{ padding: '16px' }}>
            {activeCirculars.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {(showAllCirculars ? activeCirculars : activeCirculars.slice(0, 6)).map(circ => (
                  <div key={circ.id} style={{ borderBottom: '1px solid rgba(135, 55, 49, 0.1)', paddingBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                      <strong style={{ color: '#873731', fontSize: '14.5px', lineHeight: '1.3' }}>{circ.title}</strong>
                      <span style={{ fontSize: '11px', color: '#fbbf24', background: '#5d2521', padding: '2px 8px', borderRadius: '4px', whiteSpace: 'nowrap', marginLeft: '10px', fontWeight: 600 }}>
                        {circ.date ? new Date(circ.date).toLocaleDateString('en-IN') : 'Recent'}
                      </span>
                    </div>
                    {circ.description && (
                      <p style={{ fontSize: '13px', color: '#6b554e', margin: '4px 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {circ.description}
                      </p>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '11.5px' }}>
                      <span style={{ color: '#a38a83' }}>Issued by: {circ.issuer || 'BPUT T&P Cell'} {circ.referenceNo && `| Ref: ${circ.referenceNo}`}</span>
                      {circ.link && (
                        <a href={circ.link} target="_blank" rel="noreferrer" style={{ color: '#c8963e', fontWeight: 700, textDecoration: 'none' }}>View Attachment →</a>
                      )}
                    </div>
                  </div>
                ))}

                {activeCirculars.length > 6 && (
                  <button
                    onClick={() => setShowAllCirculars(!showAllCirculars)}
                    style={{ background: 'transparent', border: '1px dashed rgba(135,55,49,0.3)', color: '#873731', padding: '8px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, marginTop: '8px' }}
                  >
                    {showAllCirculars ? 'Show Less' : `View All ${activeCirculars.length} Notices`}
                  </button>
                )}
              </div>
            ) : (
              <div style={{ textAlign: 'center', color: '#6b554e', fontStyle: 'italic', fontSize: '13px', padding: '20px 0' }}>
                No new notices or updates available at this time.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Operational Gateways */}
      <section className="welcome-section" id="gateways">
        <div className="welcome-section-header">
          <span className="welcome-section-pill">Secretariat Systems</span>
          <h3 className="welcome-section-title">Institutional Placement Gateways</h3>
          <p className="welcome-section-desc">
            Direct operational access points for students, placement directors, affiliated college officers, and corporate recruiting partners.
          </p>
        </div>

        <div className="welcome-gateways-grid">
          {/* Card 1 */}
          <div className="welcome-gateway-card">
            <div className="gateway-title">Student Internship Desk</div>
            <p className="gateway-text">
              Verified corporate and state research internship listings with transparent monthly stipends, mentor allocations, and digital University NOC issuance.
            </p>
            <a href="#internships" className="gateway-action-link">
              <span>View Active Internships</span>
              <span>→</span>
            </a>
          </div>

          {/* Card 2 */}
          <div className="welcome-gateway-card">
            <div className="gateway-title">Placement Drives Hub</div>
            <p className="gateway-text">
              State pool campus recruitment drives, batch cutoffs, eligible engineering branches, scheduled drive dates, and direct application guidelines.
            </p>
            <a href="#drives" className="gateway-action-link">
              <span>View Active Recruitment Drives</span>
              <span>→</span>
            </a>
          </div>

          {/* Card 3 */}
          <div className="welcome-gateway-card">
            <div className="gateway-title">Corporate Recruiter Desk</div>
            <p className="gateway-text">
              Interested corporate partners can submit placement or internship requirements to partner with BPUT affiliated engineering colleges across Odisha.
            </p>
            <button
              className="gateway-action-link"
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
              onClick={() => setCompanyModalOpen(true)}
            >
              <span>Register Company for Placements</span>
              <span>→</span>
            </button>
          </div>

          {/* Card 4 */}
          <div className="welcome-gateway-card">
            <div className="gateway-title">Officer MIS Portal</div>
            <p className="gateway-text">
              Authorized placement officers and Sub Admins can access student management, cohort analytics, broadcast communication, and export rosters.
            </p>
            <Link to="/login" className="gateway-action-link">
              <span>Officer Management Login</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 1: ACTIVE INTERNSHIPS */}
      <section className="welcome-section" id="internships">
        <div className="welcome-section-header">
          <span className="welcome-section-pill">Live Directorate Desk</span>
          <h3 className="welcome-section-title">Active Corporate &amp; Research Internships</h3>
          <p className="welcome-section-desc">
            Currently active opportunities vetted by the CUPGS along with BPUT Training &amp; Placement Secretariat. Expired opportunities are automatically filtered out.
          </p>
        </div>

        <div className="welcome-internship-explorer">
          {/* Explorer Filters */}
          <div className="explorer-controls">
            <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
              <svg style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#873731", pointerEvents: "none", opacity: 0.7 }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                type="text"
                className="explorer-search-input"
                placeholder="Search by company name, technical role, or keywords..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', paddingLeft: '38px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <select
                className="explorer-filter-select"
                value={branchFilter}
                onChange={e => setBranchFilter(e.target.value)}
              >
                <option value="">All CUPGS Disciplines</option>
                <option value="CSE">Computer Science &amp; Engineering (CSE)</option>
                <option value="ECE">Electronics &amp; Communication Engineering (ECE)</option>
                <option value="EE">Electrical Engineering (EE)</option>
                <option value="ME">Mechanical Engineering (ME)</option>
                <option value="CE">Civil Engineering (CE)</option>
              </select>

              <select
                className="explorer-filter-select"
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="Paid">Paid Stipend</option>
                <option value="Unpaid">Research / Core</option>
              </select>

              {(search || branchFilter || typeFilter) && (
                <button
                  className="btn-konark-outline"
                  style={{ padding: '8px 14px', fontSize: '12px' }}
                  onClick={() => {
                    setSearch('');
                    setBranchFilter('');
                    setTypeFilter('');
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Internship Cards Grid */}
          <div className="internship-cards-grid">
            {displayInternships.map((item, idx) => (
              <div key={item.id || idx} className="intern-opportunity-card">
                <div className="intern-card-header">
                  <div>
                    <div className="intern-company-title">{item.company}</div>
                    <div className="intern-role-sub">{item.role || item.title}</div>
                  </div>
                  <span className="intern-tag-pill">{item.eligibleBranches || item.branch || item.department || 'All CUPGS'}</span>
                </div>

                <p style={{ fontSize: '12.5px', color: '#6b554e', lineHeight: '1.5', marginBottom: '10px' }}>
                  {item.description || 'Corporate industrial internship program approved under BPUT centralized placement scheme.'}
                </p>

                {item.eligibility && (
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                    <strong>Eligibility:</strong> {item.eligibility}
                  </div>
                )}

                <div className="intern-meta-row">
                  <div className="intern-meta-item">
                    <span>Stipend:</span>
                    <strong>{item.stipend ? (typeof item.stipend === 'number' ? `₹${item.stipend.toLocaleString()}/mo` : item.stipend) : 'Disclosed'}</strong>
                  </div>
                  <div className="intern-meta-item">
                    <span>Duration:</span>
                    <span>{item.duration || '8 Weeks'}</span>
                  </div>
                  <div className="intern-meta-item">
                    <span>Location:</span>
                    <span>{item.location || 'Odisha'} ({item.workMode || 'On-site'})</span>
                  </div>
                  {item.applicationDeadline && (
                    <div className="intern-meta-item" style={{ color: 'var(--konark-red)' }}>
                      <span>Deadline:</span>
                      <strong>
                        {new Date(item.applicationDeadline).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </strong>
                    </div>
                  )}
                </div>

                <button
                  className="intern-apply-btn"
                  onClick={() => {
                    setSelectedOpportunity(item);
                    setIsDriveDetail(false);
                  }}
                >
                  <span>Apply / View Eligibility</span>
                  <span>→</span>
                </button>
              </div>
            ))}
          </div>

          {displayInternships.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b554e' }}>
              <h4>No active internship opportunities currently matching your filters</h4>
              <p style={{ fontSize: '13px', marginTop: '6px' }}>
                Try selecting 'All Disciplines' or resetting search terms.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: ACTIVE PLACEMENT DRIVES */}
      <section className="welcome-section" id="drives" style={{ background: 'rgba(135, 55, 49, 0.03)', padding: '48px 24px', borderRadius: 'var(--radius-lg)', marginTop: '40px' }}>
        <div className="welcome-section-header">
          <span className="welcome-section-pill">Campus Recruitment</span>
          <h3 className="welcome-section-title">Active Placement Drives</h3>
          <p className="welcome-section-desc">
            Upcoming centralized campus placement drives organized across BPUT affiliated institutions & CUPGS. Only active drives with future deadlines are displayed.
          </p>
        </div>

        <div className="internship-cards-grid">
          {displayDrives.map((drv, idx) => (
            <div key={drv.id || idx} className="intern-opportunity-card" style={{ borderColor: '#c8963e' }}>
              <div className="intern-card-header">
                <div>
                  <div className="intern-company-title">{drv.company}</div>
                  <div className="intern-role-sub">{drv.jobTitle || drv.role || 'Placement Drive'}</div>
                </div>
                <span className="intern-tag-pill" style={{ background: '#c8963e' }}>
                  {drv.salaryPackage || (drv.ctc ? `₹${drv.ctc} LPA` : 'Competitive')}
                </span>
              </div>

              <p style={{ fontSize: '12.5px', color: '#6b554e', lineHeight: '1.5', marginBottom: '10px' }}>
                {drv.description || 'Campus recruitment drive conducted in collaboration with BPUT Training & Placement Cell.'}
              </p>

              {drv.eligibility && (
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  <strong>Eligibility:</strong> {drv.eligibility}
                </div>
              )}

              {drv.skills && (
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                  <strong>Required Skills:</strong> {drv.skills}
                </div>
              )}

              <div className="intern-meta-row">
                <div className="intern-meta-item">
                  <span>Location:</span>
                  <strong>{drv.location || 'Odisha'}</strong>
                </div>
                {drv.openings && (
                  <div className="intern-meta-item">
                    <span>Openings:</span>
                    <span>{drv.openings} vacancies</span>
                  </div>
                )}
                {drv.driveDate && (
                  <div className="intern-meta-item">
                    <span>Drive Date:</span>
                    <span>
                      {new Date(drv.driveDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}
                {drv.applicationDeadline && (
                  <div className="intern-meta-item" style={{ color: 'var(--konark-red)' }}>
                    <span>Deadline:</span>
                    <strong>
                      {new Date(drv.applicationDeadline).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </strong>
                  </div>
                )}
              </div>

              <button
                className="intern-apply-btn"
                onClick={() => {
                  setSelectedOpportunity(drv);
                  setIsDriveDetail(true);
                }}
              >
                <span>View Drive Dossier &amp; Apply</span>
                <span>→</span>
              </button>
            </div>
          ))}
        </div>

        {displayDrives.length === 0 && (
          <div style={{ textAlign: 'center', padding: '30px', color: '#6b554e' }}>
            <h4>No active placement drives currently scheduled</h4>
            <p style={{ fontSize: '13px', marginTop: '6px' }}>
              Check back soon as new campus drives are authorized by the Main Admin.
            </p>
          </div>
        )}
      </section>

      {/* SECTION 3: INTERESTED COMPANY / RECRUITER REGISTRATION BANNER */}
      <section className="welcome-section" style={{ marginTop: '50px' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #873731 0%, #5d2521 100%)',
            borderRadius: 'var(--radius-lg)',
            padding: '40px 32px',
            color: '#fff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            border: '1px solid rgba(200, 150, 62, 0.4)',
            boxShadow: '0 8px 24px rgba(135, 55, 49, 0.25)',
          }}
        >
          <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#fbbf24', fontWeight: 800 }}>
            Corporate Partnership Gateway
          </span>
          <h3 style={{ fontFamily: 'var(--font-heritage), Cinzel, serif', fontSize: '24px', margin: '10px 0', color: '#fff' }}>
            Interested in Recruiting from Centre For UG & PG Studies?
          </h3>
          <p style={{ maxWidth: '680px', fontSize: '13.5px', color: '#f7e6d2', lineHeight: '1.6', marginBottom: '24px' }}>
            Partner with BPUT Training &amp; Placement Cell to schedule on-campus or virtual recruitment drives,
            publish corporate internship openings, and connect directly with our engineering candidates.
          </p>

          <button
            className="btn-konark-primary"
            style={{ padding: '12px 28px', fontSize: '14px', background: '#fbbf24', color: '#2b1b17', fontWeight: 800 }}
            onClick={() => setCompanyModalOpen(true)}
          >
            <span>Register for Placement Offers</span>
            <span>→</span>
          </button>
        </div>
      </section>



      {/* Classical Konark Heritage Footer */}
      <footer className="welcome-footer" id="welcome-footer">
        <div className="welcome-footer-inner">
          <div className="footer-col">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              <img src="/BPUT-logo.png" alt="BPUT" style={{ width: '44px', height: '44px', objectFit: 'contain', flexShrink: 0 }} />
              <div>
                <h4 style={{ margin: 0, fontSize: '14.5px', color: '#fbbf24', fontFamily: 'var(--font-heritage), Cinzel, serif', fontWeight: 800, lineHeight: 1.25, letterSpacing: '0.02em' }}>
                  Centre for UG &amp; PG Studies
                </h4>
                <div style={{ fontSize: '11.5px', color: '#f7e6d2', fontWeight: 600, marginTop: '2px', letterSpacing: '0.02em' }}>
                  CUPGS • BPUT Raurkela
                </div>
              </div>
            </div>
            <p style={{ margin: 0 }}>
              The Training &amp; Placement Cell of Centre for UG and PG Studies (CUPGS), BPUT Campus, Raurkela manages campus placement drives, technical internships, and skill training for our constituent engineering departments (CSE, ECE, EE, ME, CE).
            </p>
          </div>

          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="#internships">Active Internships</a></li>
              <li><a href="#drives">Placement Drives</a></li>
              <li><a href="#notices">Official Notices</a></li>
              <li><a href="https://www.bput.ac.in/images/documents/Grade-to-Percentage-conversion-rule-notice.pdf" target="_blank" rel="noreferrer">CGPA Conversion Rule</a></li>
              <li><button onClick={() => setCompanyModalOpen(true)} style={{ background: 'transparent', border: 'none', color: 'inherit', padding: 0, cursor: 'pointer', textAlign: 'left', font: 'inherit' }}>Company Registration</button></li>
              <li><Link to="/login">Officer MIS Portal</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Constituent Units</h4>
            <ul>
              <li><a href="https://www.bput.ac.in" target="_blank" rel="noreferrer">BPUT Main Portal</a></li>
              <li><a href="https://www.bput.ac.in/page.php?purl=cupgs" target="_blank" rel="noreferrer">CUPGS Constituent Departments (CSE, ECE, EE, ME, CE)</a></li>
              <li><a href="https://www.aicte.gov.in/sites/default/files/AICTE%20Internship%20Policy.pdf" target="_blank" rel="noreferrer">AICTE Mandatory Internship Policy</a></li>
              <li><a href="https://skillshub.skillodisha.gov.in/" target="_blank" rel="noreferrer">Odisha Skill Development Authority</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Training &amp; Placement Officer</h4>
            <p style={{ margin: '0 0 10px 0', fontSize: '12.5px', lineHeight: '1.55', color: '#f7e6d2' }}>
              <span style={{ fontWeight: 600 }}>CUPGS Main Building</span><br />
              Biju Patnaik University of Technology<br />
              Chhend Colony, Raurkela, Odisha - 769015<br />
              <strong>Email:</strong> <a href="mailto:example@cupgs.ac.in" style={{ color: '#fbbf24', textDecoration: 'none' }}>example@cupgs.ac.in</a><br />
              <strong>Helpline:</strong> <span style={{ color: '#fffcf2' }}>(0661) 1234567</span>
            </p>
            <div style={{ borderRadius: '8px', overflow: 'hidden', border: '1.5px solid rgba(200, 150, 62, 0.45)', boxShadow: '0 3px 12px rgba(0,0,0,0.25)' }}>
              <iframe
                title="CUPGS Rourkela Google Map"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3692.8120492767302!2d84.81479157529097!3d22.24720887972489!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a20190d9ca4d081%3A0x413ea00ed3708d23!2sCUPGS%20%2C%20ROURKELA!5e0!3m2!1sen!2sin!4v1791132448208!5m2!1sen!2sin"
                width="100%"
                height="125"
                style={{ border: 0, display: 'block', width: '100%' }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          </div>
        </div>

        <div className="welcome-footer-bottom">
          <div>
            © {new Date().getFullYear()} Training &amp; Placement Cell, CUPGS, BPUT, Odisha. All Rights Reserved.
          </div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <span>Konark Classical Heritage Edition</span>
            <span>•</span>
            <span>Designed for Odisha Technical Excellence</span>
          </div>
        </div>
      </footer>

      {/* Opportunity Details & Quick Apply Modal */}
      {selectedOpportunity && (
        <div className="welcome-modal-overlay" onClick={() => setSelectedOpportunity(null)}>
          <div className="welcome-modal-box" onClick={e => e.stopPropagation()}>
            <button
              className="welcome-modal-close"
              onClick={() => setSelectedOpportunity(null)}
              title="Close dialog"
            >
              ✕
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-heading)', color: '#873731', fontSize: '18px', fontWeight: 800 }}>
                  {isDriveDetail ? 'Campus Placement Opportunity' : 'Internship Opportunity'}
                </h3>
                <div style={{ fontSize: '12px', color: '#6b554e' }}>
                  {selectedOpportunity.company} — {selectedOpportunity.jobTitle || selectedOpportunity.role || selectedOpportunity.title}
                </div>
              </div>
            </div>

            {applicationSubmitted ? (
              <div style={{ textAlign: 'center', padding: '24px 10px', color: '#047857' }}>
                <div style={{ fontSize: '36px', marginBottom: '10px' }}>✓</div>
                <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#873731' }}>
                  Application Dossier Registered!
                </h4>
                <p style={{ fontSize: '13px', color: '#6b554e', marginTop: '6px' }}>
                  {applyFeedback || 'Your application has been officially registered with the BPUT T&P Secretariat.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit}>
                <div style={{ background: '#fff', border: '1.5px solid rgba(135, 55, 49, 0.25)', borderRadius: 'var(--radius-md)', padding: '12px', marginBottom: '16px', fontSize: '12.5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ color: '#6b554e' }}>Compensation / Package:</span>
                    <strong style={{ color: '#873731' }}>
                      {selectedOpportunity.salaryPackage || selectedOpportunity.stipend || 'Disclosed'}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ color: '#6b554e' }}>Location:</span>
                    <strong>{selectedOpportunity.location || 'Odisha'}</strong>
                  </div>
                  {selectedOpportunity.eligibility && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ color: '#6b554e' }}>Eligibility:</span>
                      <span style={{ fontWeight: 600, textAlign: 'right' }}>{selectedOpportunity.eligibility}</span>
                    </div>
                  )}
                  {selectedOpportunity.applicationDeadline && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#6b554e' }}>Application Deadline:</span>
                      <strong style={{ color: 'var(--konark-red)' }}>
                        {new Date(selectedOpportunity.applicationDeadline).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="input-group" style={{ marginBottom: '14px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731', textTransform: 'uppercase' }}>
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Subrat Mohapatra"
                    value={applicantName}
                    onChange={e => setApplicantName(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', background: '#fff', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                  />
                </div>

                <div className="input-group" style={{ marginBottom: '14px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731', textTransform: 'uppercase' }}>
                    BPUT University Registration No. *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2101106045"
                    value={applicantReg}
                    onChange={e => setApplicantReg(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', background: '#fff', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                  />
                </div>

                <div className="input-group" style={{ marginBottom: '20px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731', textTransform: 'uppercase' }}>
                    CUPGS Constituent Department *
                  </label>
                  <select
                    required
                    value={applicantCollege}
                    onChange={e => setApplicantCollege(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', background: '#fff', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                  >
                    <option value="" disabled>-- Select CUPGS Branch --</option>
                    <option value="CUPGS - Dept. of Computer Science & Engineering (CSE)">CUPGS - Dept. of Computer Science &amp; Engineering (CSE)</option>
                    <option value="CUPGS - Dept. of Electronics & Communication Engineering (ECE)">CUPGS - Dept. of Electronics &amp; Communication Engineering (ECE)</option>
                    <option value="CUPGS - Dept. of Electrical Engineering (EE)">CUPGS - Dept. of Electrical Engineering (EE)</option>
                    <option value="CUPGS - Dept. of Mechanical Engineering (ME)">CUPGS - Dept. of Mechanical Engineering (ME)</option>
                    <option value="CUPGS - Dept. of Civil Engineering (CE)">CUPGS - Dept. of Civil Engineering (CE)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-konark-outline"
                    onClick={() => setSelectedOpportunity(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-konark-primary"
                    disabled={applySubmitting}
                  >
                    <span>{applySubmitting ? 'Submitting Application...' : 'Submit Application'}</span>
                    <span>→</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Company / Placement Provider Registration Modal */}
      {companyModalOpen && (
        <div className="welcome-modal-overlay" onClick={() => setCompanyModalOpen(false)}>
          <div className="welcome-modal-box" style={{ maxWidth: '580px' }} onClick={e => e.stopPropagation()}>
            <button
              className="welcome-modal-close"
              onClick={() => setCompanyModalOpen(false)}
              title="Close dialog"
            >
              ✕
            </button>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#873731', fontWeight: 800 }}>
                Corporate Recruiter Empanelment
              </div>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: '#873731', fontSize: '18px', fontWeight: 800 }}>
                Placement Provider Registration
              </h3>
              <p style={{ fontSize: '12px', color: '#6b554e', marginTop: '4px' }}>
                Register your organization to schedule placement drives or offer corporate internships to BPUT students. Submissions are reviewed by the Main Admin.
              </p>
            </div>

            {companySubmitted ? (
              <div style={{ textAlign: 'center', padding: '30px 10px', color: '#047857' }}>
                <div style={{ fontSize: '40px', marginBottom: '12px' }}>✓</div>
                <h4 style={{ fontSize: '17px', fontWeight: 800, color: '#873731' }}>
                  Registration Dossier Submitted!
                </h4>
                <p style={{ fontSize: '13px', color: '#6b554e', marginTop: '6px', lineHeight: 1.6 }}>
                  Thank you for registering. Your profile has been stored in <strong>Pending</strong> status and the Main Admin has been notified for formal review and authorization.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCompanyRegisterSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div className="input-group">
                    <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                      Company / Organization Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tata Technologies"
                      value={companyForm.companyName}
                      onChange={e => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                    />
                  </div>

                  <div className="input-group">
                    <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                      Official Corporate Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="campus@company.com"
                      value={companyForm.companyEmail}
                      onChange={e => setCompanyForm({ ...companyForm, companyEmail: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div className="input-group">
                    <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                      Contact Representative *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rajesh Nair, Lead HR"
                      value={companyForm.contactPerson}
                      onChange={e => setCompanyForm({ ...companyForm, contactPerson: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                    />
                  </div>

                  <div className="input-group">
                    <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                      Phone / Mobile
                    </label>
                    <input
                      type="text"
                      placeholder="+91 98765 43210"
                      value={companyForm.phone}
                      onChange={e => setCompanyForm({ ...companyForm, phone: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div className="input-group">
                    <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                      Company Website
                    </label>
                    <input
                      type="text"
                      placeholder="https://company.com"
                      value={companyForm.website}
                      onChange={e => setCompanyForm({ ...companyForm, website: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                    />
                  </div>

                  <div className="input-group">
                    <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                      Industry / Sector
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. IT, Automotive, Steel"
                      value={companyForm.industry}
                      onChange={e => setCompanyForm({ ...companyForm, industry: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                    />
                  </div>
                </div>

                <div className="input-group" style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                    Corporate Address / Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Infocity, Bhubaneswar / Cyber City, Gurugram"
                    value={companyForm.address}
                    onChange={e => setCompanyForm({ ...companyForm, address: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)' }}
                  />
                </div>

                <div className="input-group" style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                    Placement / Internship Requirements
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Roles offered, eligibility requirements, expected hiring batch, etc."
                    value={companyForm.requirements}
                    onChange={e => setCompanyForm({ ...companyForm, requirements: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)', resize: 'vertical' }}
                  />
                </div>

                <div className="input-group" style={{ marginBottom: '18px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 800, color: '#873731' }}>
                    Additional Message / Secretariat Note
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Any specific dates or special drive coordination requests..."
                    value={companyForm.additionalMessage}
                    onChange={e => setCompanyForm({ ...companyForm, additionalMessage: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #873731', borderRadius: 'var(--radius-sm)', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-konark-outline"
                    onClick={() => setCompanyModalOpen(false)}
                    disabled={companySubmitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-konark-primary"
                    disabled={companySubmitting}
                  >
                    <span>{companySubmitting ? 'Registering...' : 'Submit Placement Registration'}</span>
                    <span>→</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

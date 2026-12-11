import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useApp } from '../context/AppContext';
import StudentModal from '../components/Modals/StudentModal';
import ExportOptionsModal from '../components/Modals/ExportOptionsModal';
import CandidateDossier from '../components/Common/CandidateDossier';
import PrintableDossier from '../components/Common/PrintableDossier';
import BatchEditModal from '../components/Modals/BatchEditModal';
import { isStudentPlaced } from '../utils/studentFilter';

export default function Students() {
  const {
    students,
    internships,
    deleteStudent,
    updateStudent,
    globalBatch,
    setGlobalBatch,
    isMainAdmin,
    currentUser,
    showToast,
  } = useApp();

  const navigate = useNavigate();
  const tableTopRef = useRef(null);
  const dossierRef = useRef(null);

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

  // Unified Filter State
  const [search, setSearch] = useState('');
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [activePreset, setActivePreset] = useState(null);
  const [filterCategoryTab, setFilterCategoryTab] = useState('all');

  // Demographics & Pathway
  const [genderFilter, setGenderFilter] = useState('All');
  const [pathwayFilter, setPathwayFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [mentorFilter, setMentorFilter] = useState('All');

  // Academic Qualifications & Performance
  const [courseFilter, setCourseFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [minCgpa, setMinCgpa] = useState('');
  const [maxCgpa, setMaxCgpa] = useState('');
  const [minTenth, setMinTenth] = useState('');
  const [minTwelfth, setMinTwelfth] = useState('');
  const [maxGap, setMaxGap] = useState('All');
  const [backlogFilter, setBacklogFilter] = useState('');
  const [backlogHistoryFilter, setBacklogHistoryFilter] = useState('All');
  const [researchPaperFilter, setResearchPaperFilter] = useState('All');

  // Placement, Compensation & Recruitment
  const [statusFilter, setStatusFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [internshipCountFilter, setInternshipCountFilter] = useState('All');
  const [offersCountFilter, setOffersCountFilter] = useState('All');
  const [offerPolicyFilter, setOfferPolicyFilter] = useState('All');
  const [ctcTierFilter, setCtcTierFilter] = useState('All');
  const [minPkg, setMinPkg] = useState('');
  const [maxPkg, setMaxPkg] = useState('');
  const [offerLetterStatusFilter, setOfferLetterStatusFilter] = useState('All');

  // Technical Competencies & Engagement
  const [skillQuery, setSkillQuery] = useState('');
  const [gateFilter, setGateFilter] = useState('All');
  const [trainingCertFilter, setTrainingCertFilter] = useState('All');
  const [drivesAppliedRange, setDrivesAppliedRange] = useState('All');
  const [placementRiskFilter, setPlacementRiskFilter] = useState('All');

  // Distinct corporate recruiters across dataset for quick selection
  const distinctCompanies = useMemo(() => {
    const set = new Set();
    students.forEach(s => {
      const comp = s.selectedCompany || s.selection;
      if (comp && String(comp).trim().length > 0 && String(comp).toLowerCase() !== 'na' && String(comp).toLowerCase() !== 'none') {
        String(comp).split(/[/,]/).forEach(c => {
          const clean = c.trim();
          if (clean && clean.length > 1) set.add(clean);
        });
      }
      if (s.companiesApplied) {
        String(s.companiesApplied).split(/[,]/).forEach(c => {
          const clean = c.trim();
          if (clean && clean.length > 1) set.add(clean);
        });
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [students]);

  // Distinct faculty mentors across dataset
  const distinctMentors = useMemo(() => {
    const set = new Set();
    students.forEach(s => {
      const m = s.mentor || s.facultyEvaluator;
      if (m && String(m).trim().length > 0 && String(m).toLowerCase() !== 'not assigned' && String(m).toLowerCase() !== 'none') {
        set.add(String(m).trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [students]);

  // Helper calculation for Offers Count per student
  const getStudentOffersCount = (s) => {
    if (s.offersCount != null && !isNaN(Number(s.offersCount)) && Number(s.offersCount) >= 0) {
      return Number(s.offersCount);
    }
    const st = String(s.status || '').toLowerCase();
    if (st === 'unplaced' || st === 'not eligible' || st === 'opted out' || st === 'higher studies') {
      return 0;
    }
    const raw = s.selectedCompany || s.selection || '';
    if (raw && String(raw).trim().length > 0 && String(raw).toLowerCase() !== 'na' && String(raw).toLowerCase() !== 'none') {
      const parts = String(raw).split(/[/,]/).map(p => p.trim()).filter(Boolean);
      if (parts.length > 0) return parts.length;
    }
    if (s.status === 'Placed' || Number(s.pkg) > 0) {
      return 1;
    }
    return 0;
  };

  // Helper calculation for Internships Completed Count per student
  const getStudentInternshipsCount = (s) => {
    if (s.internshipsCompleted != null && !isNaN(Number(s.internshipsCompleted)) && Number(s.internshipsCompleted) >= 0) {
      return Number(s.internshipsCompleted);
    }
    if (s.hostOrganisation && String(s.hostOrganisation).trim().length > 0 && String(s.hostOrganisation).toLowerCase() !== 'none' && String(s.hostOrganisation).toLowerCase() !== 'na') {
      return String(s.hostOrganisation).split(',').map(o => o.trim()).filter(Boolean).length;
    }
    return 0;
  };

  // Helper check for Lateral Entry vs Normal Degree
  const isStudentLateralEntry = (s) => {
    const p = String(s.pathway || s.educationPathway || '').toLowerCase();
    return p.includes('lateral') || p.includes('diploma') || (s.diploma != null && Number(s.diploma) > 0);
  };

  // Smart One-Click Persona Presets
  const applyPreset = (presetKey) => {
    handleResetFilters();
    setActivePreset(presetKey);

    if (presetKey === 'drive_ready_60') {
      setMinTenth('60');
      setMinTwelfth('60');
      setMinCgpa('6.0');
      setBacklogFilter('0');
      setMaxGap('1');
    } else if (presetKey === 'dream_tier') {
      setMinCgpa('8.0');
      setBacklogFilter('0');
      setCtcTierFilter('Super Dream');
    } else if (presetKey === 'unplaced_interns') {
      setStatusFilter('Unplaced');
      setInternshipCountFilter('1');
    } else if (presetKey === 'priority_watchlist') {
      setPlacementRiskFilter('At Risk');
      setStatusFilter('Unplaced');
    } else if (presetKey === 'higher_studies') {
      setStatusFilter('Higher Studies');
    }
  };

  // Active filter count for badge counter on hamburger button
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (genderFilter !== 'All') count++;
    if (companyFilter.trim()) count++;
    if (internshipCountFilter !== 'All') count++;
    if (offersCountFilter !== 'All') count++;
    if (pathwayFilter !== 'All') count++;
    if (categoryFilter !== 'All') count++;
    if (mentorFilter !== 'All') count++;
    if (courseFilter) count++;
    if (branchFilter && !userDeptBranch) count++;
    if (globalBatch) count++;
    if (statusFilter) count++;
    if (minCgpa !== '' || maxCgpa !== '') count++;
    if (minTenth !== '' || minTwelfth !== '') count++;
    if (maxGap !== 'All') count++;
    if (backlogFilter !== '') count++;
    if (backlogHistoryFilter !== 'All') count++;
    if (researchPaperFilter !== 'All') count++;
    if (offerPolicyFilter !== 'All') count++;
    if (ctcTierFilter !== 'All') count++;
    if (minPkg !== '' || maxPkg !== '') count++;
    if (offerLetterStatusFilter !== 'All') count++;
    if (skillQuery.trim()) count++;
    if (gateFilter !== 'All') count++;
    if (trainingCertFilter !== 'All') count++;
    if (drivesAppliedRange !== 'All') count++;
    if (placementRiskFilter !== 'All') count++;
    return count;
  }, [
    genderFilter,
    companyFilter,
    internshipCountFilter,
    offersCountFilter,
    pathwayFilter,
    categoryFilter,
    mentorFilter,
    courseFilter,
    branchFilter,
    userDeptBranch,
    globalBatch,
    statusFilter,
    minCgpa,
    maxCgpa,
    minTenth,
    minTwelfth,
    maxGap,
    backlogFilter,
    backlogHistoryFilter,
    researchPaperFilter,
    offerPolicyFilter,
    ctcTierFilter,
    minPkg,
    maxPkg,
    offerLetterStatusFilter,
    skillQuery,
    gateFilter,
    trainingCertFilter,
    drivesAppliedRange,
    placementRiskFilter,
  ]);

  // Active counts per category tab for studio badges
  const categoryCounts = useMemo(() => {
    let academic = 0;
    if (courseFilter) academic++;
    if (branchFilter && !userDeptBranch) academic++;
    if (minCgpa !== '' || maxCgpa !== '') academic++;
    if (minTenth !== '') academic++;
    if (minTwelfth !== '') academic++;
    if (backlogFilter !== '') academic++;
    if (maxGap !== 'All') academic++;
    if (backlogHistoryFilter !== 'All') academic++;
    if (researchPaperFilter !== 'All') academic++;

    let placement = 0;
    if (statusFilter) placement++;
    if (offerPolicyFilter !== 'All') placement++;
    if (offersCountFilter !== 'All') placement++;
    if (companyFilter.trim()) placement++;
    if (ctcTierFilter !== 'All') placement++;
    if (minPkg !== '' || maxPkg !== '') placement++;
    if (offerLetterStatusFilter !== 'All') placement++;

    let skills = 0;
    if (skillQuery.trim()) skills++;
    if (internshipCountFilter !== 'All') skills++;
    if (gateFilter !== 'All') skills++;
    if (trainingCertFilter !== 'All') skills++;
    if (drivesAppliedRange !== 'All') skills++;
    if (placementRiskFilter !== 'All') skills++;

    let demographics = 0;
    if (genderFilter !== 'All') demographics++;
    if (pathwayFilter !== 'All') demographics++;
    if (categoryFilter !== 'All') demographics++;
    if (mentorFilter !== 'All') demographics++;

    return { academic, placement, skills, demographics };
  }, [
    courseFilter, branchFilter, userDeptBranch, minCgpa, maxCgpa, minTenth, minTwelfth, backlogFilter, maxGap, backlogHistoryFilter, researchPaperFilter,
    statusFilter, offerPolicyFilter, offersCountFilter, companyFilter, ctcTierFilter, minPkg, maxPkg, offerLetterStatusFilter,
    skillQuery, internshipCountFilter, gateFilter, trainingCertFilter, drivesAppliedRange, placementRiskFilter,
    genderFilter, pathwayFilter, categoryFilter, mentorFilter
  ]);

  const isFiltered = Boolean(search.trim() || activeFiltersCount > 0);

  const handleResetFilters = () => {
    setSearch('');
    setActivePreset(null);
    setGenderFilter('All');
    setCompanyFilter('');
    setInternshipCountFilter('All');
    setOffersCountFilter('All');
    setPathwayFilter('All');
    setCategoryFilter('All');
    setMentorFilter('All');
    setCourseFilter('');
    if (!userDeptBranch) setBranchFilter('');
    if (setGlobalBatch) setGlobalBatch('');
    setStatusFilter('');
    setMinCgpa('');
    setMaxCgpa('');
    setMinTenth('');
    setMinTwelfth('');
    setMaxGap('All');
    setBacklogFilter('');
    setBacklogHistoryFilter('All');
    setResearchPaperFilter('All');
    setOfferPolicyFilter('All');
    setCtcTierFilter('All');
    setMinPkg('');
    setMaxPkg('');
    setOfferLetterStatusFilter('All');
    setSkillQuery('');
    setGateFilter('All');
    setTrainingCertFilter('All');
    setDrivesAppliedRange('All');
    setPlacementRiskFilter('All');
  };

  // Multi-Selection State
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Dossier Display State
  const [dossierStudents, setDossierStudents] = useState([]);
  const [activeDossierIndex, setActiveDossierIndex] = useState(0);
  const [isStackedView, setIsStackedView] = useState(false);
  const [bulkPrintList, setBulkPrintList] = useState([]);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [batchEditOpen, setBatchEditOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Inline quick-edit state for Internships column
  const [editingInternshipId, setEditingInternshipId] = useState(null);
  const [editInternshipOrgs, setEditInternshipOrgs] = useState('');
  const [editInternshipCount, setEditInternshipCount] = useState(0);
  const [isSavingInternship, setIsSavingInternship] = useState(false);

  // Inline quick-edit state for Drives Applied column
  const [editingDrivesId, setEditingDrivesId] = useState(null);
  const [editDrivesList, setEditDrivesList] = useState('');
  const [isSavingDrives, setIsSavingDrives] = useState(false);

  // Filtered students using unified logic
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      // 1. Department isolation for HOD
      if (userDeptBranch && s.branch) {
        if (s.branch.toUpperCase() !== userDeptBranch.toUpperCase()) return false;
      }

      // 2. Search query (matches name, regno, email, AND company!)
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = String(s.name || '').toLowerCase().includes(q);
        const matchReg = String(s.regno || s.regNo || '').toLowerCase().includes(q);
        const matchEmail = String(s.email || '').toLowerCase().includes(q);
        const matchComp = String(s.selectedCompany || s.selection || '').toLowerCase().includes(q);
        const matchApplied = String(s.companiesApplied || '').toLowerCase().includes(q);
        const matchHost = String(s.hostOrganisation || '').toLowerCase().includes(q);
        if (!matchName && !matchReg && !matchEmail && !matchComp && !matchApplied && !matchHost) return false;
      }

      // A. Gender Filter
      if (genderFilter !== 'All') {
        const g = String(s.gender || '').trim().toLowerCase();
        const target = genderFilter.toLowerCase();
        if (target === 'male') {
          if (g !== 'male' && g !== 'm') return false;
        } else if (target === 'female') {
          if (g !== 'female' && g !== 'f') return false;
        } else if (target === 'other') {
          if (g === 'male' || g === 'm' || g === 'female' || g === 'f') return false;
        }
      }

      // B. Company Filter
      if (companyFilter && companyFilter.trim()) {
        const targetComp = companyFilter.trim().toLowerCase();
        const comp = String(s.selectedCompany || s.selection || '').toLowerCase();
        const applied = String(s.companiesApplied || '').toLowerCase();
        if (!comp.includes(targetComp) && !applied.includes(targetComp)) return false;
      }

      // C. No. of Internships Filter
      if (internshipCountFilter !== 'All') {
        const cnt = getStudentInternshipsCount(s);
        if (internshipCountFilter === '0' && cnt !== 0) return false;
        if (internshipCountFilter === '1' && cnt !== 1) return false;
        if (internshipCountFilter === '2' && cnt !== 2) return false;
        if (internshipCountFilter === '3+' && cnt < 3) return false;
      }

      // D. Placement Status
      if (statusFilter) {
        const isPlaced = isStudentPlaced(s);

        if (statusFilter === 'Placed') {
          if (!isPlaced) return false;
        } else if (statusFilter === 'Unplaced') {
          if (isPlaced || s.status === 'Not Eligible') return false;
        } else {
          if (s.status !== statusFilter) return false;
        }
      }

      // E. No. of Placement Offers Filter
      if (offersCountFilter !== 'All') {
        const offers = getStudentOffersCount(s);
        if (offersCountFilter === '0' && offers !== 0) return false;
        if (offersCountFilter === '1' && offers !== 1) return false;
        if (offersCountFilter === '2' && offers !== 2) return false;
        if (offersCountFilter === '3+' && offers < 3) return false;
      }

      // F. Normal Degree vs Lateral Entry Filter
      if (pathwayFilter !== 'All') {
        const isLateral = isStudentLateralEntry(s);
        if (pathwayFilter === 'Lateral' && !isLateral) return false;
        if (pathwayFilter === 'Regular' && isLateral) return false;
      }

      // Program / Course (B.Tech / M.Tech / Dual / Dual Exit)
      if (courseFilter) {
        const sDeg = String(s.degree || '').toLowerCase();
        const sPath = String(s.pathway || '').toLowerCase();
        const fDeg = String(courseFilter).toLowerCase();
        const isExit = sDeg.includes('exit') || sPath.includes('exit');
        const isDual = sDeg.includes('dual') || sPath.includes('dual');

        if (fDeg.includes('exit')) {
          if (!isExit) return false;
        } else if (fDeg.includes('dual')) {
          // Normal Dual Degree (non-exit)
          if (!isDual || isExit) return false;
        } else if (fDeg.includes('mtech') || fDeg.includes('m.tech')) {
          if ((!sDeg.includes('mtech') && !sDeg.includes('m.tech')) || isDual) return false;
        } else if (fDeg.includes('btech') || fDeg.includes('b.tech')) {
          if ((!sDeg.includes('btech') && !sDeg.includes('b.tech')) || isDual) return false;
        } else if (sDeg !== fDeg) {
          return false;
        }
      }

      // Branch / Discipline
      if (branchFilter) {
        if (s.branch !== branchFilter) return false;
      }

      // Cohort / Batch (Controlled by top bar)
      if (globalBatch) {
        const sBatch = String(s.passYear || s.batch || '');
        if (sBatch !== String(globalBatch)) return false;
      }

      // CGPA Cutoffs
      const sCgpa = Number(s.cgpa) || 0;
      if (minCgpa !== '' && !isNaN(Number(minCgpa))) {
        if (sCgpa < Number(minCgpa)) return false;
      }
      if (maxCgpa !== '' && !isNaN(Number(maxCgpa))) {
        if (sCgpa > Number(maxCgpa)) return false;
      }

      // 10th Secondary Cutoff %
      const sTenth = Number(s.tenth) || 0;
      if (minTenth !== '' && !isNaN(Number(minTenth))) {
        if (sTenth < Number(minTenth)) return false;
      }

      // 12th Higher Secondary Cutoff %
      const sTwelfth = Number(s.twelfth) || 0;
      if (minTwelfth !== '' && !isNaN(Number(minTwelfth))) {
        if (sTwelfth > 0) {
          if (sTwelfth < Number(minTwelfth)) return false;
        } else if (s.diploma != null && Number(s.diploma) > 0) {
          if (Number(s.diploma) < Number(minTwelfth)) return false;
        } else {
          return false;
        }
      }

      // Academic Gap Years Cutoff
      if (maxGap !== 'All') {
        const sGap = Number(s.gap) || 0;
        if (sGap > Number(maxGap)) return false;
      }

      // Active Backlog Cutoff
      if (backlogFilter !== '') {
        const sBacklog = Number(s.backlog) || 0;
        if (backlogFilter === '0') {
          if (sBacklog !== 0) return false;
        } else if (sBacklog > Number(backlogFilter)) {
          return false;
        }
      }

      // Historical Backlogs (Clean History vs Cleared History)
      if (backlogHistoryFilter !== 'All') {
        const sHist = Number(s.historicalBacklogs) || 0;
        const sActive = Number(s.backlog ?? s.activeBacklogs) || 0;
        if (backlogHistoryFilter === 'Clean') {
          if (sHist > 0 || sActive > 0) return false;
        } else if (backlogHistoryFilter === 'Cleared') {
          if (sHist === 0 || sActive > 0) return false;
        }
      }

      // Social Category / Reservation Filter
      if (categoryFilter !== 'All') {
        const cat = String(s.category || '').toUpperCase();
        if (!cat.includes(categoryFilter.toUpperCase())) return false;
      }

      // Faculty Mentor / Evaluator Filter
      if (mentorFilter !== 'All') {
        const m = String(s.mentor || s.facultyEvaluator || '').toLowerCase();
        if (!m.includes(mentorFilter.toLowerCase())) return false;
      }

      // CTC Package Range & Tiers
      const sPkg = Number(s.pkg) || 0;
      if (minPkg !== '' && !isNaN(Number(minPkg))) {
        if (sPkg < Number(minPkg)) return false;
      }
      if (maxPkg !== '' && !isNaN(Number(maxPkg))) {
        if (sPkg > Number(maxPkg)) return false;
      }
      if (ctcTierFilter !== 'All') {
        const tier = String(s.ctcTier || '').toLowerCase();
        if (ctcTierFilter === 'Super Dream') {
          if (!tier.includes('super') && sPkg < 8) return false;
        } else if (ctcTierFilter === 'Dream') {
          if (!tier.includes('dream') && (sPkg < 5 || sPkg >= 8)) return false;
        } else if (ctcTierFilter === 'Standard') {
          if (!tier.includes('standard') && (sPkg <= 0 || sPkg >= 5)) return false;
        } else if (ctcTierFilter === 'Pipeline') {
          if (!tier.includes('pipeline') && !tier.includes('unplaced') && sPkg > 0) return false;
        }
      }

      // Offer Letter Verification Status
      if (offerLetterStatusFilter !== 'All') {
        const ol = String(s.offerLetterReleased || '').toLowerCase();
        if (offerLetterStatusFilter === 'Released') {
          if (!ol.includes('release') && !ol.includes('yes') && !ol.includes('verified')) return false;
        } else if (offerLetterStatusFilter === 'Pending') {
          if (!ol.includes('pending')) return false;
        } else if (offerLetterStatusFilter === 'NA') {
          if (ol !== 'na' && ol.length > 0 && !ol.includes('not')) return false;
        }
      }

      // Offer Policy Compliance (Unplaced vs Single-Offer vs Multi-Offer)
      if (offerPolicyFilter !== 'All') {
        const offers = getStudentOffersCount(s);
        if (offerPolicyFilter === 'Unplaced' && offers !== 0) return false;
        if (offerPolicyFilter === 'Single' && offers !== 1) return false;
        if (offerPolicyFilter === 'Multi' && offers < 2) return false;
      }

      // Technical Skills Filter
      if (skillQuery && skillQuery.trim()) {
        const q = skillQuery.trim().toLowerCase();
        const skills = String(s.skills || '').toLowerCase();
        if (!skills.includes(q)) return false;
      }

      // GATE Qualification Filter
      if (gateFilter !== 'All') {
        const gate = String(s.gateQualified || '').toLowerCase();
        if (gateFilter === 'Qualified') {
          if (!gate.includes('yes') && !gate.includes('verified') && !gate.includes('aicte')) return false;
        } else if (gateFilter === 'Not Qualified') {
          if (gate.includes('yes') || gate.includes('verified') || gate.includes('aicte')) return false;
        }
      }

      // Professional Certifications & Modular Training
      if (trainingCertFilter !== 'All') {
        const cert = String(s.certifications || s.trainingAttended || '').trim();
        if (trainingCertFilter === 'Certified') {
          if (!cert || cert.toLowerCase() === 'none' || cert.toLowerCase() === 'na') return false;
        } else if (trainingCertFilter === 'None') {
          if (cert && cert.toLowerCase() !== 'none' && cert.toLowerCase() !== 'na') return false;
        }
      }

      // Drives Applied Participation Range
      if (drivesAppliedRange !== 'All') {
        const drivesCount = String(s.companiesApplied || '').split(',').map(x => x.trim()).filter(Boolean).length;
        if (drivesAppliedRange === '0' && drivesCount !== 0) return false;
        if (drivesAppliedRange === '1-3' && (drivesCount < 1 || drivesCount > 3)) return false;
        if (drivesAppliedRange === '4+' && drivesCount < 4) return false;
      }

      // Placement Risk Indicator
      if (placementRiskFilter !== 'All') {
        const activeB = Number(s.backlog ?? s.activeBacklogs) || 0;
        const cg = Number(s.cgpa) || 0;
        const isPl = s.status === 'Placed' || Number(s.pkg) > 0;
        if (placementRiskFilter === 'At Risk') {
          if (activeB === 0 && (cg >= 6.0 || isPl)) return false;
        } else if (placementRiskFilter === 'Safe') {
          if (activeB > 0 || cg < 6.5) return false;
        }
      }

      // Research Paper Published
      if (researchPaperFilter === 'Yes') {
        if (!s.researchPaper) return false;
      } else if (researchPaperFilter === 'No') {
        if (s.researchPaper) return false;
      }

      return true;
    });
  }, [
    students,
    userDeptBranch,
    search,
    genderFilter,
    companyFilter,
    internshipCountFilter,
    offersCountFilter,
    pathwayFilter,
    categoryFilter,
    mentorFilter,
    courseFilter,
    branchFilter,
    globalBatch,
    statusFilter,
    minCgpa,
    maxCgpa,
    minTenth,
    minTwelfth,
    maxGap,
    backlogFilter,
    backlogHistoryFilter,
    researchPaperFilter,
    offerPolicyFilter,
    ctcTierFilter,
    minPkg,
    maxPkg,
    offerLetterStatusFilter,
    skillQuery,
    gateFilter,
    trainingCertFilter,
    drivesAppliedRange,
    placementRiskFilter,
  ]);

  // Pagination State (Default 10 rows per page per user requirement)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Automatically reset to Page 1 whenever any search or filter state changes
  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    genderFilter,
    companyFilter,
    internshipCountFilter,
    offersCountFilter,
    pathwayFilter,
    categoryFilter,
    mentorFilter,
    courseFilter,
    branchFilter,
    globalBatch,
    statusFilter,
    minCgpa,
    maxCgpa,
    minTenth,
    minTwelfth,
    maxGap,
    backlogFilter,
    backlogHistoryFilter,
    researchPaperFilter,
    offerPolicyFilter,
    ctcTierFilter,
    minPkg,
    maxPkg,
    offerLetterStatusFilter,
    skillQuery,
    gateFilter,
    trainingCertFilter,
    drivesAppliedRange,
    placementRiskFilter,
  ]);

  const totalFiltered = filteredStudents.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalFiltered);

  // Paginated subset of students for the table view (only 10 rows at a time)
  const paginatedStudents = useMemo(() => {
    return filteredStudents.slice(startIndex, endIndex);
  }, [filteredStudents, startIndex, endIndex]);

  // Selection handlers
  const toggleSelectOne = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isAllCurrentPageSelected =
    paginatedStudents.length > 0 &&
    paginatedStudents.every(s => selectedIds.has(s.id));

  const toggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        paginatedStudents.forEach(s => next.add(s.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        paginatedStudents.forEach(s => next.delete(s.id));
        return next;
      });
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(new Set(filteredStudents.map(s => s.id)));
  };

  // View Dossier for a single candidate & scroll down smoothly
  const handleViewDossier = (student) => {
    setDossierStudents([student]);
    setActiveDossierIndex(0);
    setTimeout(() => {
      dossierRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // View Dossiers for all currently selected candidates & scroll down
  const handleViewMultipleDossiers = () => {
    const list = filteredStudents.filter(s => selectedIds.has(s.id));
    if (list.length === 0) {
      showToast('No candidates selected', '!', 'warning');
      return;
    }
    setDossierStudents(list);
    setActiveDossierIndex(0);
    setTimeout(() => {
      dossierRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // Print Dossiers for candidates (single or multiple)
  const handlePrintMultipleDossiers = (candidatesToPrint) => {
    const toPrint =
      candidatesToPrint ||
      (selectedIds.size > 0
        ? filteredStudents.filter(s => selectedIds.has(s.id))
        : dossierStudents);

    if (!toPrint || toPrint.length === 0) {
      showToast('No candidate dossiers selected to print', '!', 'warning');
      return;
    }

    setBulkPrintList(toPrint);
    const originalTitle = document.title;
    document.title =
      toPrint.length === 1
        ? String(toPrint[0].regno || toPrint[0].regNo || toPrint[0].name).trim()
        : `BPUT_CUPGS_Dossiers_${toPrint.length}_Candidates`;

    setTimeout(() => {
      window.print();
      const restore = () => {
        document.title = originalTitle;
        window.removeEventListener('afterprint', restore);
      };
      window.addEventListener('afterprint', restore);
      setTimeout(restore, 2500);
    }, 150);
  };

  // Delete multiple candidates
  const handleDeleteMultiple = async () => {
    const count = selectedIds.size;
    if (count === 0) return;
    if (window.confirm(`Are you sure you want to permanently delete all ${count} selected candidate records?`)) {
      const idsToDelete = Array.from(selectedIds);
      for (const id of idsToDelete) {
        await deleteStudent(id);
      }
      setSelectedIds(new Set());
      setDossierStudents(prev => prev.filter(s => !idsToDelete.includes(s.id)));
      showToast(`Successfully deleted ${count} candidate records`, '✓', 'info');
    }
  };

  // Open Edit for selected: single student opens StudentModal, multiple opens BatchEditModal
  const handleEditSelected = () => {
    const selectedList = filteredStudents.filter(s => selectedIds.has(s.id));
    if (selectedList.length === 1) {
      handleOpenEditModal(selectedList[0]);
    } else if (selectedList.length > 1) {
      setBatchEditOpen(true);
    }
  };

  // Save Batch Updates across selected students
  const handleBatchEditSave = async (updates) => {
    const selectedList = filteredStudents.filter(s => selectedIds.has(s.id));
    for (const student of selectedList) {
      await updateStudent(student.id, { ...student, ...updates });
    }
    // Update local dossier cache if open
    setDossierStudents(prev =>
      prev.map(s => (selectedIds.has(s.id) ? { ...s, ...updates } : s))
    );
    showToast(`Applied updates across ${selectedList.length} candidate profiles!`, '✓', 'success');
  };

  // Inline Quick-Edit Handlers for Internships & Placement Drives
  const handleSaveInlineInternship = async (student) => {
    try {
      setIsSavingInternship(true);
      await updateStudent(student.id, {
        ...student,
        hostOrganisation: editInternshipOrgs.trim(),
        internshipsCompleted: editInternshipCount,
      });
      setEditingInternshipId(null);
      showToast(`Updated internships for ${student.name}`, '✓', 'success');
    } catch (err) {
      console.error('[Students] handleSaveInlineInternship error:', err);
      showToast('Failed to update internships', '!', 'danger');
    } finally {
      setIsSavingInternship(false);
    }
  };

  const handleSaveInlineDrives = async (student) => {
    try {
      setIsSavingDrives(true);
      await updateStudent(student.id, {
        ...student,
        companiesApplied: editDrivesList.trim(),
      });
      setEditingDrivesId(null);
      showToast(`Updated drives for ${student.name}`, '✓', 'success');
    } catch (err) {
      console.error('[Students] handleSaveInlineDrives error:', err);
      showToast('Failed to update drives', '!', 'danger');
    } finally {
      setIsSavingDrives(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingStudent(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (student) => {
    setEditingStudent(student);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this candidate record?')) {
      await deleteStudent(id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setDossierStudents(prev => prev.filter(s => s.id !== id));
    }
  };

  const handleBulkMessage = () => {
    navigate('/communicate');
  };

  const studentExportFields = [
    { label: 'Registration No', key: 'regno' },
    { label: 'Full Name', key: 'name' },
    { label: 'Branch', key: 'branch' },
    { label: 'Course', key: 'degree' },
    { label: 'Academic Year', key: 'academicYear' },
    { label: 'Drives Applied', key: 'drivesSummary' },
    { label: 'Drives Count', key: 'drivesCount' },
    { label: 'Internships Completed', key: 'internshipsSummary' },
    { label: 'Internships Count', key: 'internshipsCount' },
    { label: 'Research Paper Published', key: 'researchPaper' },
    { label: 'Batch Year', key: 'passYear' },
    { label: 'CGPA', key: 'cgpa' },
    { label: 'Percentage (%)', key: 'bputPercentage' },
    { label: 'Mobile', key: 'mobile' },
    { label: 'Email', key: 'email' },
    { label: 'Status', key: 'status' },
    { label: 'Selected Company', key: 'selection' },
    { label: 'Offered CTC (LPA)', key: 'pkg' },
    { label: 'Skills', key: 'skills' },
  ];

  const exportableStudents = useMemo(() => {
    const list = selectedIds.size > 0 
      ? filteredStudents.filter(s => selectedIds.has(s.id)) 
      : filteredStudents;

    return list.map(s => {
      const drivesList = String(s.companiesApplied || '')
        .split(',')
        .map(x => x.trim())
        .filter(Boolean);
      const drivesCount = drivesList.length;
      const drivesSummary = drivesCount > 0 ? `${drivesCount} Drives: ${drivesList.join(', ')}` : '0 Drives';

      const internList = String(s.hostOrganisation || '')
        .split(',')
        .map(x => x.trim())
        .filter(Boolean);
      const mappedInterns = internships?.filter(i => 
        (i.regNo && (String(i.regNo).toLowerCase() === String(s.regno || '').toLowerCase() || String(i.regNo).toLowerCase() === String(s.regNo || '').toLowerCase())) ||
        (i.studentName && String(i.studentName).toLowerCase() === String(s.name || '').toLowerCase())
      ) || [];
      const finalOrgs = internList.length > 0 ? internList : mappedInterns.map(i => i.company).filter(Boolean);
      const internshipsCount = Math.max(Number(s.internshipsCompleted) || 0, finalOrgs.length);
      const internshipsSummary = internshipsCount > 0 ? `${internshipsCount} Internships: ${finalOrgs.join(', ')}` : '0 Internships';

      return {
        ...s,
        drivesSummary,
        drivesCount,
        internshipsSummary,
        internshipsCount,
        appliedSummary: `${drivesCount} Drives • ${internshipsCount} Internships`,
      };
    });
  }, [filteredStudents, selectedIds, internships]);

  const handleExport = () => {
    setExportModalOpen(true);
  };

  return (
    <div className="page active" id="page-students" ref={tableTopRef}>
      {/* ── Screen View (Interactive web interface, hidden during print) ── */}
      <div className="students-screen-view">
        {/* Unified Candidate Registry & Filter Console */}
      <div className="card" style={{ marginBottom: '20px', padding: '18px 22px', background: 'var(--surface)', borderRadius: 'var(--radius-lg, 14px)', border: '1px solid var(--border-light, #e2e8f0)', boxShadow: 'var(--shadow-sm)' }}>
        {/* Top Header Row: Title, Search, Hamburger Filter Button & Actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          {/* Title & Live Record Counter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              Student Directory &amp; Placement Database
            </span>
            <span
              className="tag"
              style={{
                fontSize: '11px',
                background: isFiltered ? 'rgba(200, 150, 62, 0.15)' : 'var(--surface-alt, #f8fafc)',
                color: isFiltered ? 'var(--primary, #c8963e)' : 'var(--text-muted)',
                fontWeight: 700,
                border: '1px solid var(--border-light, #e2e8f0)',
              }}
            >
              {filteredStudents.length} of {students.length} Candidates
            </span>
            {activeFiltersCount > 0 && (
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: 'rgba(200, 150, 62, 0.2)',
                  color: 'var(--konark-gold, #c8963e)',
                  border: '1px solid rgba(200, 150, 62, 0.45)',
                  letterSpacing: '0.3px',
                }}
              >
                {activeFiltersCount} Filter{activeFiltersCount > 1 ? 's' : ''} Active
              </span>
            )}
          </div>

          {/* Controls: Search, Quick Filters, Filter Studio Toggle, Export & Add Candidate */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', flex: '1 1 auto', justifyContent: 'flex-end' }}>
            {/* Unified Search Input */}
            <div className="search-box" style={{ minWidth: '200px', maxWidth: '300px', flex: '1 1 200px', position: 'relative' }}>
              <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                type="text"
                placeholder="Search name, reg no, company..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', fontSize: '12.5px', paddingRight: search ? '26px' : '10px' }}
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
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '12px',
                    padding: 0,
                    lineHeight: 1,
                  }}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Quick Program Select */}
            <select
              value={courseFilter}
              onChange={e => setCourseFilter(e.target.value)}
              style={{
                height: '34px',
                fontSize: '12px',
                padding: '0 8px',
                borderRadius: 'var(--radius-md, 8px)',
                border: courseFilter ? '1.5px solid var(--konark-red, #873731)' : '1px solid var(--border-light, #cbd5e1)',
                background: courseFilter ? 'rgba(135, 55, 49, 0.06)' : 'var(--surface, #ffffff)',
                color: courseFilter ? 'var(--konark-red, #873731)' : 'var(--text-main)',
                fontWeight: courseFilter ? 700 : 500,
                cursor: 'pointer',
                outline: 'none',
              }}
              title="Quick Program Filter"
            >
              <option value="">All Programs</option>
              <option value="B.Tech">B.Tech (8 Sems)</option>
              <option value="M.Tech">M.Tech (4 Sems)</option>
              <option value="Dual Degree">Dual Degree (9 Sems)</option>
              <option value="Dual Degree (Exit)">Dual Degree Exit (8 Sems)</option>
            </select>

            {/* Quick Status Select */}
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{
                height: '34px',
                fontSize: '12px',
                padding: '0 8px',
                borderRadius: 'var(--radius-md, 8px)',
                border: statusFilter ? '1.5px solid var(--konark-red, #873731)' : '1px solid var(--border-light, #cbd5e1)',
                background: statusFilter ? 'rgba(135, 55, 49, 0.06)' : 'var(--surface, #ffffff)',
                color: statusFilter ? 'var(--konark-red, #873731)' : 'var(--text-main)',
                fontWeight: statusFilter ? 700 : 500,
                cursor: 'pointer',
                outline: 'none',
              }}
              title="Quick Status Filter"
            >
              <option value="">All Statuses</option>
              <option value="Placed">Placed</option>
              <option value="Eligible">Eligible</option>
              <option value="Unplaced">Unplaced</option>
              <option value="Not Eligible">Not Eligible</option>
              <option value="In Training">In Training</option>
              <option value="Higher Studies">Higher Studies</option>
            </select>

            {/* Filter Studio Toggle Button */}
            <button
              type="button"
              id="btn-filter-drawer-toggle"
              onClick={() => setIsFilterDrawerOpen(prev => !prev)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '0 13px',
                height: '34px',
                borderRadius: 'var(--radius-md, 8px)',
                background: isFilterDrawerOpen ? 'var(--konark-red, #873731)' : activeFiltersCount > 0 ? 'rgba(135, 55, 49, 0.08)' : 'var(--surface-alt, #f8fafc)',
                color: isFilterDrawerOpen ? '#ffffff' : activeFiltersCount > 0 ? 'var(--konark-red, #873731)' : 'var(--text-main)',
                border: isFilterDrawerOpen ? '1.5px solid var(--konark-red, #873731)' : activeFiltersCount > 0 ? '1.5px solid var(--konark-red, #873731)' : '1px solid var(--border-light, #cbd5e1)',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.18s ease',
                boxShadow: isFilterDrawerOpen ? '0 3px 10px rgba(135, 55, 49, 0.25)' : 'none',
              }}
              title="Toggle Advanced Filters"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="6" x2="20" y2="6"/>
                <circle cx="8" cy="6" r="2" fill="currentColor"/>
                <line x1="4" y1="12" x2="20" y2="12"/>
                <circle cx="16" cy="12" r="2" fill="currentColor"/>
                <line x1="4" y1="18" x2="20" y2="18"/>
                <circle cx="10" cy="18" r="2" fill="currentColor"/>
              </svg>
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span
                  style={{
                    background: isFilterDrawerOpen ? '#ffffff' : 'var(--konark-red, #873731)',
                    color: isFilterDrawerOpen ? 'var(--konark-red, #873731)' : '#ffffff',
                    fontSize: '10px',
                    fontWeight: 900,
                    borderRadius: '999px',
                    minWidth: '17px',
                    height: '17px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 4px',
                  }}
                >
                  {activeFiltersCount}
                </span>
              )}
              <span style={{ fontSize: '9px', transform: isFilterDrawerOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}>
                ▼
              </span>
            </button>

            {/* Quick Export Button */}
            <button className="btn btn-outline btn-sm" onClick={handleExport} style={{ height: '34px', fontSize: '12px' }}>
              Export {selectedIds.size > 0 ? `(${selectedIds.size})` : 'Dataset'}
            </button>

            {/* Add Candidate Button */}
            <button className="btn btn-primary btn-sm" onClick={handleOpenAddModal} style={{ height: '34px', fontSize: '12px', fontWeight: 700 }}>
              + Add Candidate
            </button>
          </div>
        </div>

        {/* Active Filter Chips Bar (Quick-dismiss tags) */}
        {isFiltered && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              flexWrap: 'wrap',
              marginTop: '12px',
              padding: '8px 12px',
              borderRadius: '8px',
              background: 'var(--surface-alt, #f8fafc)',
              border: '1px solid var(--border-light, #e2e8f0)',
            }}
          >
            <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--konark-red, #873731)', display: 'inline-flex', alignItems: 'center', gap: '5px', textTransform: 'uppercase', letterSpacing: '0.4px', marginRight: '4px' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
              Active Filters ({activeFiltersCount}):
            </span>

            {activePreset && (
              <span className="tag" style={{ background: 'rgba(200, 150, 62, 0.15)', border: '1px solid var(--konark-gold, #c8963e)', color: 'var(--konark-gold, #c8963e)', fontSize: '11px', fontWeight: 800, borderRadius: '6px', padding: '2px 8px' }}>
                Preset: {activePreset === 'drive_ready_60' ? 'Drive Ready' : activePreset === 'dream_tier' ? 'Dream Tier' : activePreset === 'unplaced_interns' ? 'Unplaced w/ Interns' : activePreset === 'priority_watchlist' ? 'Priority Watchlist' : 'Higher Studies'}
                <span style={{ cursor: 'pointer', fontWeight: 900, marginLeft: '5px' }} onClick={() => setActivePreset(null)}>✕</span>
              </span>
            )}

            {search.trim() && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Search: "{search.trim()}"
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setSearch('')}>✕</span>
              </span>
            )}

            {courseFilter && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Program: {courseFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setCourseFilter('')}>✕</span>
              </span>
            )}

            {statusFilter && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Status: {statusFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setStatusFilter('')}>✕</span>
              </span>
            )}

            {branchFilter && !userDeptBranch && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Branch: {branchFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setBranchFilter('')}>✕</span>
              </span>
            )}

            {(minCgpa !== '' || maxCgpa !== '') && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                CGPA: {minCgpa || '0'} – {maxCgpa || '10'}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => { setMinCgpa(''); setMaxCgpa(''); }}>✕</span>
              </span>
            )}

            {minTenth !== '' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                10th: ≥{minTenth}%
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setMinTenth('')}>✕</span>
              </span>
            )}

            {minTwelfth !== '' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                12th: ≥{minTwelfth}%
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setMinTwelfth('')}>✕</span>
              </span>
            )}

            {backlogFilter !== '' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Backlogs: {backlogFilter === '0' ? '0 Clean' : `Max ${backlogFilter}`}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setBacklogFilter('')}>✕</span>
              </span>
            )}

            {maxGap !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Gap: Max {maxGap} yr(s)
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setMaxGap('All')}>✕</span>
              </span>
            )}

            {backlogHistoryFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                History: {backlogHistoryFilter === 'Clean' ? 'Never Backlog' : 'Cleared'}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setBacklogHistoryFilter('All')}>✕</span>
              </span>
            )}

            {offerPolicyFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Policy: {offerPolicyFilter === 'Unplaced' ? 'Unplaced' : offerPolicyFilter === 'Single' ? 'Single Offer' : 'Multi-Offer'}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setOfferPolicyFilter('All')}>✕</span>
              </span>
            )}

            {offersCountFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Offers: {offersCountFilter === '3+' ? '3+ Offers' : `${offersCountFilter} Offer(s)`}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setOffersCountFilter('All')}>✕</span>
              </span>
            )}

            {companyFilter.trim() && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Company: {companyFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setCompanyFilter('')}>✕</span>
              </span>
            )}

            {ctcTierFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Tier: {ctcTierFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setCtcTierFilter('All')}>✕</span>
              </span>
            )}

            {(minPkg !== '' || maxPkg !== '') && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                CTC: ₹{minPkg || '0'} – ₹{maxPkg || '∞'} LPA
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => { setMinPkg(''); setMaxPkg(''); }}>✕</span>
              </span>
            )}

            {offerLetterStatusFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Letter: {offerLetterStatusFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setOfferLetterStatusFilter('All')}>✕</span>
              </span>
            )}

            {skillQuery.trim() && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Skill: "{skillQuery}"
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setSkillQuery('')}>✕</span>
              </span>
            )}

            {internshipCountFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Internships: {internshipCountFilter === '3+' ? '3+ terms' : `${internshipCountFilter} term(s)`}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setInternshipCountFilter('All')}>✕</span>
              </span>
            )}

            {gateFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                GATE: {gateFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setGateFilter('All')}>✕</span>
              </span>
            )}

            {trainingCertFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Cert: {trainingCertFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setTrainingCertFilter('All')}>✕</span>
              </span>
            )}

            {drivesAppliedRange !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Drives: {drivesAppliedRange === '0' ? '0' : `${drivesAppliedRange}`}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setDrivesAppliedRange('All')}>✕</span>
              </span>
            )}

            {placementRiskFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Watchlist: {placementRiskFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setPlacementRiskFilter('All')}>✕</span>
              </span>
            )}

            {genderFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Gender: {genderFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setGenderFilter('All')}>✕</span>
              </span>
            )}

            {categoryFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Category: {categoryFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setCategoryFilter('All')}>✕</span>
              </span>
            )}

            {mentorFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Mentor: {mentorFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setMentorFilter('All')}>✕</span>
              </span>
            )}

            {pathwayFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Pathway: {pathwayFilter === 'Lateral' ? 'Diploma Lateral' : '12th Regular'}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setPathwayFilter('All')}>✕</span>
              </span>
            )}

            {researchPaperFilter !== 'All' && (
              <span className="tag" style={{ background: 'var(--surface, #fff)', border: '1px solid var(--border-light, #cbd5e1)', fontSize: '11px', borderRadius: '6px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                Research: {researchPaperFilter}
                <span style={{ cursor: 'pointer', fontWeight: 900, color: 'var(--konark-red, #873731)' }} onClick={() => setResearchPaperFilter('All')}>✕</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                marginLeft: 'auto',
                background: 'rgba(135, 55, 49, 0.08)',
                border: '1px solid rgba(135, 55, 49, 0.25)',
                color: 'var(--konark-red, #873731)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                borderRadius: '6px',
                padding: '3px 9px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                transition: 'all 0.15s ease',
              }}
            >
              Clear All ({activeFiltersCount})
            </button>
          </div>
        )}

        {/* Collapsible Executive Filter Studio (Drawer) */}
        {isFilterDrawerOpen && (
          <div
            style={{
              marginTop: '16px',
              paddingTop: '16px',
              borderTop: '1.5px solid var(--border-light, #e2e8f0)',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            {/* Top Navigation Row: Category Tabs & Quick Presets */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '14px',
                paddingBottom: '12px',
                borderBottom: '1px solid var(--border-light, #e2e8f0)',
              }}
            >
              {/* Category Tabs Strip */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                {[
                  { id: 'all', label: 'All Filters', count: activeFiltersCount },
                  { id: 'academic', label: '🎓 Academics & Cutoffs', count: categoryCounts.academic },
                  { id: 'placement', label: '💼 Placement & Offers', count: categoryCounts.placement },
                  { id: 'skills', label: '⚡ Skills & Internships', count: categoryCounts.skills },
                  { id: 'demographics', label: '👤 Demographics & Pathway', count: categoryCounts.demographics },
                ].map(tab => {
                  const isActive = filterCategoryTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterCategoryTab(tab.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '999px',
                        fontSize: '11.5px',
                        fontWeight: isActive ? 800 : 600,
                        background: isActive ? 'var(--konark-red, #873731)' : 'var(--surface-alt, #f8fafc)',
                        color: isActive ? '#ffffff' : 'var(--text-main)',
                        border: isActive ? '1.5px solid var(--konark-red, #873731)' : '1px solid var(--border-light, #e2e8f0)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: isActive ? '0 2px 6px rgba(135, 55, 49, 0.25)' : 'none',
                      }}
                    >
                      <span>{tab.label}</span>
                      {tab.count > 0 && (
                        <span
                          style={{
                            background: isActive ? '#ffffff' : 'var(--konark-gold, #c8963e)',
                            color: isActive ? 'var(--konark-red, #873731)' : '#ffffff',
                            fontSize: '10px',
                            fontWeight: 900,
                            borderRadius: '999px',
                            padding: '1px 5px',
                            minWidth: '16px',
                            textAlign: 'center',
                          }}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Reset shortcut */}
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--konark-red, #873731)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: '4px 6px',
                  }}
                >
                  Reset All Filters ({activeFiltersCount})
                </button>
              )}
            </div>

            {/* Smart Presets Bar */}
            <div
              style={{
                background: 'var(--surface-alt, #f8fafc)',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-light, #e2e8f0)',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--konark-gold, #c8963e)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                ⚡ Presets:
              </span>
              {[
                { key: 'drive_ready_60', label: 'Drive Ready (60-60-60)' },
                { key: 'dream_tier', label: 'High-Flyers (Dream Tier)' },
                { key: 'unplaced_interns', label: 'Unplaced w/ Internships' },
                { key: 'priority_watchlist', label: 'Priority Watchlist' },
                { key: 'higher_studies', label: 'Higher Studies' },
              ].map(p => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => applyPreset(p.key)}
                  style={{
                    padding: '3px 10px',
                    fontSize: '11px',
                    fontWeight: activePreset === p.key ? 800 : 600,
                    borderRadius: '999px',
                    border: activePreset === p.key ? '1.5px solid var(--konark-red, #873731)' : '1px solid var(--border-light, #cbd5e1)',
                    background: activePreset === p.key ? 'var(--konark-red, #873731)' : 'var(--surface, #ffffff)',
                    color: activePreset === p.key ? '#ffffff' : 'var(--text-main)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: activePreset === p.key ? '0 2px 6px rgba(135, 55, 49, 0.2)' : 'none',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Category Cards Layout */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: filterCategoryTab === 'all' ? 'repeat(auto-fit, minmax(320px, 1fr))' : '1fr',
                gap: '16px',
              }}
            >
              {/* Category 1: Academic Eligibility & Cutoffs */}
              {(filterCategoryTab === 'all' || filterCategoryTab === 'academic') && (
                <div
                  style={{
                    background: 'var(--surface, #ffffff)',
                    padding: '16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-light, #e2e8f0)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                  }}
                >
                  <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--konark-red, #873731)', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      🎓 Academic Eligibility &amp; Cutoffs
                    </span>
                    {categoryCounts.academic > 0 && (
                      <span style={{ background: 'var(--konark-red, #873731)', color: '#fff', fontSize: '10px', padding: '1px 6px', borderRadius: '999px', fontWeight: 800 }}>
                        {categoryCounts.academic} Active
                      </span>
                    )}
                  </div>

                  {/* Program & Branch Row */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Program / Degree
                      </label>
                      <select
                        className="filter-select"
                        value={courseFilter}
                        onChange={e => setCourseFilter(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="">All Programs</option>
                        <option value="B.Tech">B.Tech (8 Sems)</option>
                        <option value="M.Tech">M.Tech (4 Sems)</option>
                        <option value="Dual Degree">Normal Dual Degree (9 Sems)</option>
                        <option value="Dual Degree (Exit)">Dual Degree Exit (8 Sems)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Branch / Dept
                      </label>
                      <select
                        className="filter-select"
                        value={branchFilter}
                        onChange={e => setBranchFilter(e.target.value)}
                        disabled={Boolean(userDeptBranch)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        {userDeptBranch ? (
                          <option value={userDeptBranch}>{userDeptBranch} (Assigned)</option>
                        ) : (
                          <>
                            <option value="">All Branches</option>
                            <option value="CSE">CSE</option>
                            <option value="ECE">ECE</option>
                            <option value="EE">EE</option>
                            <option value="ME">ME</option>
                            <option value="CE">CE</option>
                          </>
                        )}
                      </select>
                    </div>
                  </div>

                  {/* 10th & 12th Cutoffs */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Min 10th %
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 60"
                        value={minTenth}
                        onChange={e => setMinTenth(e.target.value)}
                        className="filter-input"
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Min 12th / Dip %
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 60"
                        value={minTwelfth}
                        onChange={e => setMinTwelfth(e.target.value)}
                        className="filter-input"
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      />
                    </div>
                  </div>

                  {/* CGPA Range */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      CGPA Cutoff Range
                    </label>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        placeholder="Min (e.g. 7.0)"
                        value={minCgpa}
                        onChange={e => setMinCgpa(e.target.value)}
                        className="filter-input"
                        style={{ flex: 1, height: '34px', fontSize: '12px', padding: '0 8px' }}
                      />
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 800 }}>TO</span>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        placeholder="Max (10.0)"
                        value={maxCgpa}
                        onChange={e => setMaxCgpa(e.target.value)}
                        className="filter-input"
                        style={{ flex: 1, height: '34px', fontSize: '12px', padding: '0 8px' }}
                      />
                    </div>
                  </div>

                  {/* Active Backlogs & Academic Gap */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Active Backlogs
                      </label>
                      <select
                        className="filter-select"
                        value={backlogFilter}
                        onChange={e => setBacklogFilter(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="">Any Backlogs</option>
                        <option value="0">0 (Clean Roster)</option>
                        <option value="1">Max 1 Backlog</option>
                        <option value="2">Max 2 Backlogs</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Academic Gap
                      </label>
                      <select
                        className="filter-select"
                        value={maxGap}
                        onChange={e => setMaxGap(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="All">Any Gap Years</option>
                        <option value="0">0 Years (No Gap)</option>
                        <option value="1">Max 1 Year Gap</option>
                        <option value="2">Max 2 Years Gap</option>
                      </select>
                    </div>
                  </div>

                  {/* Backlog History & Research Row */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Backlog History
                      </label>
                      <select
                        className="filter-select"
                        value={backlogHistoryFilter}
                        onChange={e => setBacklogHistoryFilter(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="All">All Histories</option>
                        <option value="Clean">Zero History (Never Backlog)</option>
                        <option value="Cleared">Cleared Historical Backlogs</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Research Papers
                      </label>
                      <select
                        className="filter-select"
                        value={researchPaperFilter}
                        onChange={e => setResearchPaperFilter(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="All">All Records</option>
                        <option value="Yes">Published (UGC-CARE)</option>
                        <option value="No">No Publications</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Category 2: Placement Offers & Compensation */}
              {(filterCategoryTab === 'all' || filterCategoryTab === 'placement') && (
                <div
                  style={{
                    background: 'var(--surface, #ffffff)',
                    padding: '16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-light, #e2e8f0)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                  }}
                >
                  <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--konark-red, #873731)', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      💼 Placement Offers &amp; Compensation
                    </span>
                    {categoryCounts.placement > 0 && (
                      <span style={{ background: 'var(--konark-red, #873731)', color: '#fff', fontSize: '10px', padding: '1px 6px', borderRadius: '999px', fontWeight: 800 }}>
                        {categoryCounts.placement} Active
                      </span>
                    )}
                  </div>

                  {/* Placement Status */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Placement Status
                    </label>
                    <select
                      className="filter-select"
                      value={statusFilter}
                      onChange={e => setStatusFilter(e.target.value)}
                      style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                    >
                      <option value="">All Placement Statuses</option>
                      <option value="Placed">Placed / Verified Offers</option>
                      <option value="Eligible">Eligible (Active Pipeline)</option>
                      <option value="Unplaced">Unplaced Candidates</option>
                      <option value="Not Eligible">Not Eligible</option>
                      <option value="In Training">In Corporate Training</option>
                      <option value="Higher Studies">Higher Studies (GATE/CAT)</option>
                    </select>
                  </div>

                  {/* Offer Policy Tier Segmented Control */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      One-Offer Policy Tier
                    </label>
                    <div style={{ display: 'flex', background: 'var(--surface-alt, #f1f5f9)', border: '1px solid var(--border-light, #e2e8f0)', borderRadius: '7px', padding: '2.5px', gap: '2.5px' }}>
                      {[
                        { id: 'All', label: 'All' },
                        { id: 'Unplaced', label: 'Unplaced' },
                        { id: 'Single', label: 'Single Offer' },
                        { id: 'Multi', label: 'Multi-Offer' },
                      ].map(op => {
                        const active = offerPolicyFilter === op.id;
                        return (
                          <button
                            key={op.id}
                            type="button"
                            onClick={() => setOfferPolicyFilter(op.id)}
                            style={{
                              flex: 1,
                              padding: '5px 4px',
                              fontSize: '11px',
                              fontWeight: active ? 700 : 500,
                              borderRadius: '5px',
                              border: 'none',
                              background: active ? 'var(--konark-red, #873731)' : 'transparent',
                              color: active ? '#ffffff' : 'var(--text-muted)',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              boxShadow: active ? '0 1px 3px rgba(135,55,49,0.3)' : 'none',
                              whiteSpace: 'nowrap',
                              textAlign: 'center',
                            }}
                          >
                            {op.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Confirmed Offers Count Segmented Control */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Offers Count
                    </label>
                    <div style={{ display: 'flex', background: 'var(--surface-alt, #f1f5f9)', border: '1px solid var(--border-light, #e2e8f0)', borderRadius: '7px', padding: '2.5px', gap: '2.5px' }}>
                      {[
                        { id: 'All', label: 'All' },
                        { id: '0', label: '0' },
                        { id: '1', label: '1' },
                        { id: '2', label: '2' },
                        { id: '3+', label: '3+' },
                      ].map(o => {
                        const active = offersCountFilter === o.id;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => setOffersCountFilter(o.id)}
                            style={{
                              flex: 1,
                              padding: '5px 4px',
                              fontSize: '11px',
                              fontWeight: active ? 700 : 500,
                              borderRadius: '5px',
                              border: 'none',
                              background: active ? 'var(--konark-red, #873731)' : 'transparent',
                              color: active ? '#ffffff' : 'var(--text-muted)',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              boxShadow: active ? '0 1px 3px rgba(135,55,49,0.3)' : 'none',
                              textAlign: 'center',
                            }}
                          >
                            {o.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recruiting Company */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Recruiting Company
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        list="distinct-recruiter-companies"
                        placeholder="Search company (Tata, Infosys...)"
                        value={companyFilter}
                        onChange={e => setCompanyFilter(e.target.value)}
                        className="filter-input"
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 24px 0 8px' }}
                      />
                      <datalist id="distinct-recruiter-companies">
                        {distinctCompanies.map(c => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                      {companyFilter && (
                        <span
                          onClick={() => setCompanyFilter('')}
                          style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', fontWeight: 900, color: 'var(--text-muted)', fontSize: '12px' }}
                        >
                          ✕
                        </span>
                      )}
                    </div>
                  </div>

                  {/* CTC Tier & Min CTC */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        CTC Tier
                      </label>
                      <select
                        className="filter-select"
                        value={ctcTierFilter}
                        onChange={e => setCtcTierFilter(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="All">All CTC Tiers</option>
                        <option value="Super Dream">Super Dream (&gt;8 LPA)</option>
                        <option value="Dream">Dream (5–8 LPA)</option>
                        <option value="Standard">Standard (&lt;5 LPA)</option>
                        <option value="Pipeline">Pipeline / Unplaced</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Min CTC (LPA)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        placeholder="e.g. 5.0"
                        value={minPkg}
                        onChange={e => setMinPkg(e.target.value)}
                        className="filter-input"
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      />
                    </div>
                  </div>

                  {/* Offer Letter Status */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Offer Letter Verification Status
                    </label>
                    <select
                      className="filter-select"
                      value={offerLetterStatusFilter}
                      onChange={e => setOfferLetterStatusFilter(e.target.value)}
                      style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                    >
                      <option value="All">All Offer Letter Statuses</option>
                      <option value="Released">Released &amp; Verified</option>
                      <option value="Pending">Pending Release</option>
                      <option value="NA">NA / Not Applicable</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Category 3: Skills, Internships & Engagement */}
              {(filterCategoryTab === 'all' || filterCategoryTab === 'skills') && (
                <div
                  style={{
                    background: 'var(--surface, #ffffff)',
                    padding: '16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-light, #e2e8f0)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                  }}
                >
                  <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--konark-red, #873731)', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      ⚡ Skills, Internships &amp; Engagement
                    </span>
                    {categoryCounts.skills > 0 && (
                      <span style={{ background: 'var(--konark-red, #873731)', color: '#fff', fontSize: '10px', padding: '1px 6px', borderRadius: '999px', fontWeight: 800 }}>
                        {categoryCounts.skills} Active
                      </span>
                    )}
                  </div>

                  {/* Technical Skills Search */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Technical Skills (Search Tag)
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        placeholder="e.g. Python, React, AutoCAD, Java..."
                        value={skillQuery}
                        onChange={e => setSkillQuery(e.target.value)}
                        className="filter-input"
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 24px 0 8px' }}
                      />
                      {skillQuery && (
                        <span
                          onClick={() => setSkillQuery('')}
                          style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', fontWeight: 900, color: 'var(--text-muted)', fontSize: '12px' }}
                        >
                          ✕
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Corporate Internships Completed */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Corporate Internships Completed
                    </label>
                    <div style={{ display: 'flex', background: 'var(--surface-alt, #f1f5f9)', border: '1px solid var(--border-light, #e2e8f0)', borderRadius: '7px', padding: '2.5px', gap: '2.5px' }}>
                      {[
                        { id: 'All', label: 'All' },
                        { id: '0', label: '0 Terms' },
                        { id: '1', label: '1 Term' },
                        { id: '2', label: '2 Terms' },
                        { id: '3+', label: '3+ Terms' },
                      ].map(ic => {
                        const active = internshipCountFilter === ic.id;
                        return (
                          <button
                            key={ic.id}
                            type="button"
                            onClick={() => setInternshipCountFilter(ic.id)}
                            style={{
                              flex: 1,
                              padding: '5px 4px',
                              fontSize: '11px',
                              fontWeight: active ? 700 : 500,
                              borderRadius: '5px',
                              border: 'none',
                              background: active ? 'var(--konark-red, #873731)' : 'transparent',
                              color: active ? '#ffffff' : 'var(--text-muted)',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              boxShadow: active ? '0 1px 3px rgba(135,55,49,0.3)' : 'none',
                              textAlign: 'center',
                            }}
                          >
                            {ic.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* GATE Qualification & Certifications */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        GATE Qualification
                      </label>
                      <select
                        className="filter-select"
                        value={gateFilter}
                        onChange={e => setGateFilter(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="All">All GATE Status</option>
                        <option value="Qualified">Qualified (AICTE ₹12.4k)</option>
                        <option value="Not Qualified">Non-GATE</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Certifications / Training
                      </label>
                      <select
                        className="filter-select"
                        value={trainingCertFilter}
                        onChange={e => setTrainingCertFilter(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="All">All Students</option>
                        <option value="Certified">Verified Credentials</option>
                        <option value="None">None Recorded</option>
                      </select>
                    </div>
                  </div>

                  {/* Drives Participation & Risk Watchlist */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Drives Participation
                      </label>
                      <select
                        className="filter-select"
                        value={drivesAppliedRange}
                        onChange={e => setDrivesAppliedRange(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="All">All Drive Activity</option>
                        <option value="0">0 Drives (Dormant)</option>
                        <option value="1-3">1–3 Drives</option>
                        <option value="4+">4+ Active Drives</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                        Risk Watchlist
                      </label>
                      <select
                        className="filter-select"
                        value={placementRiskFilter}
                        onChange={e => setPlacementRiskFilter(e.target.value)}
                        style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                      >
                        <option value="All">All Statuses</option>
                        <option value="Safe">Safe (CGPA≥6.5, 0 Backlogs)</option>
                        <option value="At Risk">At Risk (Low CGPA / Backlogs)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Category 4: Demographics & Admission Pathway */}
              {(filterCategoryTab === 'all' || filterCategoryTab === 'demographics') && (
                <div
                  style={{
                    background: 'var(--surface, #ffffff)',
                    padding: '16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-light, #e2e8f0)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                  }}
                >
                  <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--konark-red, #873731)', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid var(--border-light, #f1f5f9)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      👤 Demographics &amp; Admission Pathway
                    </span>
                    {categoryCounts.demographics > 0 && (
                      <span style={{ background: 'var(--konark-red, #873731)', color: '#fff', fontSize: '10px', padding: '1px 6px', borderRadius: '999px', fontWeight: 800 }}>
                        {categoryCounts.demographics} Active
                      </span>
                    )}
                  </div>

                  {/* Gender Filter Segmented Control */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Gender Filter
                    </label>
                    <div style={{ display: 'flex', background: 'var(--surface-alt, #f1f5f9)', border: '1px solid var(--border-light, #e2e8f0)', borderRadius: '7px', padding: '2.5px', gap: '2.5px' }}>
                      {[
                        { id: 'All', label: 'All' },
                        { id: 'Male', label: 'Male' },
                        { id: 'Female', label: 'Female' },
                        { id: 'Other', label: 'Other' },
                      ].map(g => {
                        const active = genderFilter === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setGenderFilter(g.id)}
                            style={{
                              flex: 1,
                              padding: '5px 4px',
                              fontSize: '11px',
                              fontWeight: active ? 700 : 500,
                              borderRadius: '5px',
                              border: 'none',
                              background: active ? 'var(--konark-red, #873731)' : 'transparent',
                              color: active ? '#ffffff' : 'var(--text-muted)',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              boxShadow: active ? '0 1px 3px rgba(135,55,49,0.3)' : 'none',
                              textAlign: 'center',
                            }}
                          >
                            {g.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Degree Pathway Segmented Control */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Degree Pathway (Entry Mode)
                    </label>
                    <div style={{ display: 'flex', background: 'var(--surface-alt, #f1f5f9)', border: '1px solid var(--border-light, #e2e8f0)', borderRadius: '7px', padding: '2.5px', gap: '2.5px' }}>
                      {[
                        { id: 'All', label: 'All Modes' },
                        { id: 'Regular', label: '12th Regular' },
                        { id: 'Lateral', label: 'Diploma Lateral' },
                      ].map(p => {
                        const active = pathwayFilter === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPathwayFilter(p.id)}
                            style={{
                              flex: 1,
                              padding: '5px 4px',
                              fontSize: '11px',
                              fontWeight: active ? 700 : 500,
                              borderRadius: '5px',
                              border: 'none',
                              background: active ? 'var(--konark-red, #873731)' : 'transparent',
                              color: active ? '#ffffff' : 'var(--text-muted)',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              boxShadow: active ? '0 1px 3px rgba(135,55,49,0.3)' : 'none',
                              textAlign: 'center',
                            }}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Social Category */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Social Category / Reservation
                    </label>
                    <select
                      className="filter-select"
                      value={categoryFilter}
                      onChange={e => setCategoryFilter(e.target.value)}
                      style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                    >
                      <option value="All">All Social Categories</option>
                      <option value="General">General / Open (GEN)</option>
                      <option value="OBC">OBC / SEBC</option>
                      <option value="SC">Scheduled Castes (SC)</option>
                      <option value="ST">Scheduled Tribes (ST)</option>
                      <option value="EWS">Economically Weaker Section (EWS)</option>
                    </select>
                  </div>

                  {/* Assigned Faculty Mentor */}
                  <div>
                    <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      Assigned Faculty Mentor
                    </label>
                    <select
                      className="filter-select"
                      value={mentorFilter}
                      onChange={e => setMentorFilter(e.target.value)}
                      style={{ width: '100%', height: '34px', fontSize: '12px', padding: '0 8px' }}
                    >
                      <option value="All">All Faculty Mentors</option>
                      {distinctMentors.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Actions Bar of Filter Studio */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginTop: '16px',
                paddingTop: '12px',
                borderTop: '1px solid var(--border-light, #e2e8f0)',
              }}
            >
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                Showing <strong style={{ color: 'var(--konark-red, #873731)' }}>{filteredStudents.length}</strong> matching candidates out of <strong style={{ color: 'var(--text-main)' }}>{students.length}</strong> total in master roster.
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleResetFilters}
                  style={{ fontSize: '12px', padding: '5px 14px' }}
                >
                  Reset All Filters
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setIsFilterDrawerOpen(false)}
                  style={{ fontSize: '12px', padding: '5px 16px', fontWeight: 700 }}
                >
                  ✓ Close Filter Studio
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Multi-Select Action Floating Bar */}
      {selectedIds.size > 0 && (
        <div
          className="bulk-action-bar no-print"
          style={{
            position: 'sticky',
            top: '70px',
            zIndex: 40,
            background: 'var(--surface, #ffffff)',
            border: '2px solid var(--konark-red, #873731)',
            borderRadius: 'var(--radius-lg, 12px)',
            boxShadow: 'var(--shadow-float, 0 12px 30px rgba(135, 55, 49, 0.25))',
            padding: '12px 20px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                background: 'var(--konark-red, #873731)',
                color: '#ffffff',
                fontWeight: 900,
                fontSize: '12px',
                padding: '4px 12px',
                borderRadius: 'var(--radius-full, 9999px)',
                letterSpacing: '0.4px',
              }}
            >
              ✓ {selectedIds.size} Candidate(s) Selected
            </span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>
              Batch Operations Toolbar
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'var(--surface-alt, #fbf7ee)', border: '1.5px solid var(--border-light, #e2dcd2)', color: 'var(--text-main)', fontWeight: 700 }}
              onClick={handleViewMultipleDossiers}
              title="Show dossiers for all selected candidates below"
            >
              Show Dossiers ({selectedIds.size})
            </button>

            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'var(--konark-red, #873731)', color: '#ffffff', fontWeight: 700 }}
              onClick={() => handlePrintMultipleDossiers()}
              title="Print official dossiers for all selected candidates"
            >
              Print Multiple ({selectedIds.size})
            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={handleEditSelected}
              style={{ fontWeight: 700 }}
              title="Edit single or bulk edit fields across selected candidates"
            >
              {selectedIds.size === 1 ? 'Edit Candidate' : `Bulk Edit (${selectedIds.size})`}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={handleBulkMessage}
              style={{ fontWeight: 700 }}
              title="Send notification or message to selected candidates"
            >
              Message ({selectedIds.size})
            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={handleDeleteMultiple}
              style={{ color: '#be123c', borderColor: '#fca5a5', fontWeight: 700 }}
              title="Permanently delete selected candidate records"
            >
              Delete ({selectedIds.size})
            </button>

            <button
              type="button"
              className="btn btn-outline btn-sm btn-icon"
              onClick={() => setSelectedIds(new Set())}
              title="Clear selection"
              style={{ fontSize: '12px', padding: '5px 9px' }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Roster Table Card */}
      <div className="card" style={{ padding: '0', overflow: 'hidden', background: 'var(--surface)' }}>
        <div className="table-wrapper">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input
                    type="checkbox"
                    checked={isAllCurrentPageSelected}
                    onChange={toggleSelectAll}
                    title="Select / Deselect all candidates on this page"
                  />
                </th>
                <th>Candidate Name &amp; Contact</th>
                <th>Regd No</th>
                <th>Branch</th>
                <th>Course &amp; Year</th>
                <th>Education Pathway</th>
                <th>Academic Marks (10th / 12th / Dip)</th>
                <th>CGPA / Percentage</th>
                <th>Backlogs &amp; Gap</th>
                <th>Drives Applied</th>
                <th>Internships</th>
                <th>Status</th>
                <th>Company Offer</th>
                <th>CTC &amp; Tier</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedStudents.length > 0 ? (
                paginatedStudents.map(s => {
                  const isChecked = selectedIds.has(s.id);
                  const isDossierActive =
                    dossierStudents.length === 1 && dossierStudents[0]?.id === s.id;

                  const cgpaVal = Number(s.cgpa) || 0;
                  const bputPctVal =
                    cgpaVal > 0
                      ? (s.bputPercentage != null && s.bputPercentage > 0
                          ? Number(s.bputPercentage).toFixed(1)
                          : Math.max(0, (cgpaVal - 0.5) * 10).toFixed(1))
                      : null;

                  const cgpaColor =
                    cgpaVal >= 8.0
                      ? 'var(--emerald-dark)'
                      : cgpaVal >= 6.5
                      ? 'var(--amber-dark)'
                      : 'var(--rose-dark)';

                  const isDiploma =
                    s.pathway?.toLowerCase().includes('diploma') ||
                    (s.diploma != null && s.diploma > 0);

                  return (
                    <tr
                      key={s.id}
                      onClick={() => handleViewDossier(s)}
                      style={{
                        cursor: 'pointer',
                        background: isChecked
                          ? 'var(--primary-light)'
                          : isDossierActive
                          ? 'rgba(135, 55, 49, 0.08)'
                          : undefined,
                        borderLeft: isDossierActive ? '4px solid var(--konark-red)' : undefined,
                        transition: 'background 0.15s ease',
                      }}
                      title="Click row to view official academic dossier below"
                    >
                      <td
                        style={{ textAlign: 'center' }}
                        onClick={e => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(s.id)}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            className="user-avatar"
                            style={{ width: '30px', height: '30px', fontSize: '11px' }}
                          >
                            {s.name
                              .split(' ')
                              .map(n => n[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700 }}>
                              {s.name}
                              {isDossierActive && (
                                <span
                                  style={{
                                    marginLeft: '6px',
                                    fontSize: '9.5px',
                                    fontWeight: 800,
                                    background: 'var(--konark-red)',
                                    color: '#ffffff',
                                    padding: '1px 5px',
                                    borderRadius: '3px',
                                  }}
                                >
                                  Dossier Open
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {s.email} {s.gender ? `• ${s.gender}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '12px', fontFamily: 'monospace' }}>
                        {s.regno}
                      </td>
                      <td>
                        <span className={`tag tag-${s.branch.toLowerCase()}`}>{s.branch}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontWeight: 600 }}>{s.degree || 'B.Tech'}</span>
                          {String(s.degree || '').toLowerCase().includes('exit') || String(s.pathway || '').toLowerCase().includes('exit') ? (
                            <span style={{ fontSize: '9px', fontWeight: 800, background: 'rgba(234, 88, 12, 0.15)', color: '#ea580c', padding: '1px 5px', borderRadius: '4px' }}>
                              8 Sems Exit
                            </span>
                          ) : (String(s.degree || '').toLowerCase().includes('dual') || String(s.pathway || '').toLowerCase().includes('dual')) ? (
                            <span style={{ fontSize: '9px', fontWeight: 800, background: 'rgba(147, 51, 234, 0.15)', color: '#7e22ce', padding: '1px 5px', borderRadius: '4px' }}>
                              9 Sems
                            </span>
                          ) : null}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          Batch {s.passYear} • Yr {s.academicYear || (String(s.degree || '').toLowerCase().includes('m.tech') ? 2 : 4)}
                        </div>
                      </td>
                      <td>
                        {(() => {
                          const isExit = String(s.degree || '').toLowerCase().includes('exit') || String(s.pathway || '').toLowerCase().includes('exit');
                          const isDual = String(s.degree || '').toLowerCase().includes('dual') || String(s.pathway || '').toLowerCase().includes('dual');
                          const bg = isExit
                            ? 'rgba(234, 88, 12, 0.15)'
                            : isDiploma
                            ? 'rgba(200, 150, 62, 0.15)'
                            : isDual
                            ? 'rgba(139, 92, 246, 0.15)'
                            : 'rgba(59, 130, 246, 0.12)';
                          const col = isExit
                            ? '#ea580c'
                            : isDiploma
                            ? '#92400e'
                            : isDual
                            ? '#6d28d9'
                            : '#1d4ed8';
                          const label = isExit
                            ? 'Dual Degree Exit (8 Sems)'
                            : isDual
                            ? (s.pathway || 'Normal Dual Degree (9 Sems)')
                            : (s.pathway || (isDiploma ? 'Diploma Lateral Entry' : String(s.degree || '').toLowerCase().includes('m.tech') ? 'M.Tech Regular' : '12th Regular'));

                          return (
                            <span
                              className="tag"
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 700,
                                padding: '3px 8px',
                                background: bg,
                                color: col,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {label}
                            </span>
                          );
                        })()}
                      </td>
                      <td style={{ fontSize: '11.5px', minWidth: '135px' }}>
                        {isDiploma ? (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <span style={{ fontSize: '9px', fontWeight: 800, background: '#fef3c7', color: '#92400e', padding: '1px 4px', borderRadius: '3px' }}>LE</span>
                              <span>10th: <strong>{s.tenth != null && s.tenth > 0 ? `${s.tenth}%` : '—'}</strong></span>
                            </div>
                            <div style={{ color: '#047857', fontWeight: 700, marginTop: '2px' }}>
                              Diploma: {s.diploma != null && s.diploma > 0 ? `${s.diploma}%` : '—'}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div>10th: <strong>{s.tenth != null && s.tenth > 0 ? `${s.tenth}%` : '—'}</strong></div>
                            <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
                              12th (+2): <strong style={{ color: 'var(--text-primary)' }}>{s.twelfth != null && s.twelfth > 0 ? `${s.twelfth}%` : (String(s.degree || '').toLowerCase().includes('m.tech') ? 'Grad Norm' : '—')}</strong>
                            </div>
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: '12.5px', minWidth: '95px' }}>
                        {cgpaVal > 0 ? (
                          <>
                            <div style={{ fontWeight: 800, color: cgpaColor }}>
                              {cgpaVal.toFixed(2)}{' '}
                              <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>CGPA</span>
                            </div>
                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-main)', marginTop: '1px' }}>
                              {bputPctVal ? `${bputPctVal}%` : '—'}
                            </div>
                          </>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>—</span>
                        )}
                      </td>
                      <td style={{ fontSize: '11.5px' }}>
                        <div>
                          {s.backlog > 0 ? (
                            <span style={{ color: 'var(--rose-dark)', fontWeight: 700 }}>
                              {s.backlog} backlogs
                            </span>
                          ) : (
                            <span style={{ color: 'var(--emerald-dark)', fontWeight: 600 }}>0 backlogs</span>
                          )}
                        </div>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                          {s.gap > 0 ? `${s.gap}y gap` : 'No gap'}
                        </div>
                      </td>

                      {/* 1. Placement Drives Applied Column (Editable) */}
                      <td style={{ position: 'relative', minWidth: '150px' }}>
                        {editingDrivesId === s.id ? (
                          <div
                            style={{
                              background: '#ffffff',
                              border: '1.5px solid #2563eb',
                              borderRadius: '6px',
                              padding: '8px',
                              boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
                              minWidth: '220px',
                            }}
                            onClick={e => e.stopPropagation()}
                          >
                            <div style={{ fontSize: '10px', fontWeight: 800, color: '#1e40af', marginBottom: '4px', textTransform: 'uppercase' }}>
                              Drives Applied (Comma-Sep):
                            </div>
                            <input
                              type="text"
                              value={editDrivesList}
                              onChange={e => setEditDrivesList(e.target.value)}
                              placeholder="e.g. TCS, Infosys, Wipro"
                              style={{ width: '100%', fontSize: '11px', padding: '4px 6px', marginBottom: '8px', border: '1px solid #93c5fd' }}
                              autoFocus
                            />
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ fontSize: '10px', padding: '2px 8px', height: 'auto' }}
                                onClick={() => setEditingDrivesId(null)}
                                disabled={isSavingDrives}
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ fontSize: '10px', padding: '2px 10px', height: 'auto', fontWeight: 700 }}
                                onClick={() => handleSaveInlineDrives(s)}
                                disabled={isSavingDrives}
                              >
                                {isSavingDrives ? 'Saving...' : 'Save'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          (() => {
                            const drivesList = String(s.companiesApplied || '')
                              .split(',')
                              .map(x => x.trim())
                              .filter(Boolean);
                            const driveCount = drivesList.length;

                            return (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                                <div>
                                  <span
                                    className="tag"
                                    style={{
                                      background: driveCount > 0 ? 'rgba(59, 130, 246, 0.12)' : 'var(--surface-alt)',
                                      color: driveCount > 0 ? '#1d4ed8' : 'var(--text-muted)',
                                      fontWeight: 700,
                                      fontSize: '11px',
                                      padding: '2px 8px',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {driveCount > 0 ? `${driveCount} Drive${driveCount !== 1 ? 's' : ''}` : '0 Drives'}
                                  </span>
                                  {driveCount > 0 && (
                                    <div
                                      style={{
                                        fontSize: '10px',
                                        color: 'var(--text-muted)',
                                        marginTop: '2px',
                                        maxWidth: '120px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                      title={drivesList.join(', ')}
                                    >
                                      {drivesList.slice(0, 2).join(', ')}
                                      {driveCount > 2 ? ` +${driveCount - 2} more` : ''}
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  title="Quick edit drives applied"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingInternshipId(null);
                                    setEditingDrivesId(s.id);
                                    setEditDrivesList(s.companiesApplied || '');
                                  }}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: 'var(--text-muted)',
                                    padding: '2px 4px',
                                    fontSize: '12px',
                                    borderRadius: '4px',
                                    opacity: 0.7,
                                  }}
                                  onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                                  onMouseLeave={e => e.currentTarget.style.opacity = '0.7'}
                                >
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                                </button>
                              </div>
                            );
                          })()
                        )}
                      </td>

                      {/* 2. Corporate Internships Column (Editable) */}
                      <td style={{ position: 'relative', minWidth: '160px' }}>
                        {editingInternshipId === s.id ? (
                          <div
                            style={{
                              background: '#ffffff',
                              border: '1.5px solid var(--konark-gold, #c8963e)',
                              borderRadius: '6px',
                              padding: '8px',
                              boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
                              minWidth: '230px',
                            }}
                            onClick={e => e.stopPropagation()}
                          >
                            <div style={{ fontSize: '10px', fontWeight: 800, color: '#92400e', marginBottom: '4px', textTransform: 'uppercase' }}>
                              Host Orgs (Comma-Sep):
                            </div>
                            <input
                              type="text"
                              value={editInternshipOrgs}
                              onChange={e => {
                                const val = e.target.value;
                                setEditInternshipOrgs(val);
                                const parsed = val.split(',').map(x => x.trim()).filter(Boolean).length;
                                if (parsed > 0) setEditInternshipCount(parsed);
                              }}
                              placeholder="e.g. DRDO, Tata Steel, NALCO"
                              style={{ width: '100%', fontSize: '11px', padding: '4px 6px', marginBottom: '6px', border: '1px solid #fed7aa' }}
                              autoFocus
                            />
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                              <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)' }}>Count:</span>
                              <input
                                type="number"
                                min="0"
                                value={editInternshipCount}
                                onChange={e => setEditInternshipCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                                style={{ width: '60px', fontSize: '11px', padding: '3px 6px', border: '1px solid #fed7aa' }}
                                title="Number of completed internships"
                              />
                              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>completed</span>
                            </div>
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ fontSize: '10px', padding: '2px 8px', height: 'auto' }}
                                onClick={() => setEditingInternshipId(null)}
                                disabled={isSavingInternship}
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ fontSize: '10px', padding: '2px 10px', height: 'auto', fontWeight: 700 }}
                                onClick={() => handleSaveInlineInternship(s)}
                                disabled={isSavingInternship}
                              >
                                {isSavingInternship ? 'Saving...' : 'Save'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          (() => {
                            const internList = String(s.hostOrganisation || '')
                              .split(',')
                              .map(x => x.trim())
                              .filter(Boolean);
                            
                            const mappedInterns = internships?.filter(i => 
                              (i.regNo && (String(i.regNo).toLowerCase() === String(s.regno || '').toLowerCase() || String(i.regNo).toLowerCase() === String(s.regNo || '').toLowerCase())) ||
                              (i.studentName && String(i.studentName).toLowerCase() === String(s.name || '').toLowerCase())
                            ) || [];

                            const finalOrgs = internList.length > 0 
                              ? internList 
                              : mappedInterns.map(i => i.company).filter(Boolean);

                            const internCount = Math.max(Number(s.internshipsCompleted) || 0, finalOrgs.length);

                            return (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                                <div>
                                  <span
                                    className="tag"
                                    style={{
                                      background: internCount > 0 ? 'rgba(200, 150, 62, 0.15)' : 'var(--surface-alt)',
                                      color: internCount > 0 ? '#92400e' : 'var(--text-muted)',
                                      fontWeight: 700,
                                      fontSize: '11px',
                                      padding: '2px 8px',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {internCount > 0 ? `${internCount} Intern${internCount !== 1 ? 's' : ''}` : '0 Interns'}
                                  </span>
                                  {finalOrgs.length > 0 && (
                                    <div
                                      style={{
                                        fontSize: '10px',
                                        color: 'var(--text-muted)',
                                        marginTop: '2px',
                                        maxWidth: '120px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                      title={finalOrgs.join(', ')}
                                    >
                                      {finalOrgs.slice(0, 2).join(', ')}
                                      {finalOrgs.length > 2 ? ` +${finalOrgs.length - 2}` : ''}
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  title="Quick edit internships completed and count"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingDrivesId(null);
                                    setEditingInternshipId(s.id);
                                    setEditInternshipOrgs(s.hostOrganisation || (mappedInterns.length > 0 ? mappedInterns.map(i => i.company).join(', ') : ''));
                                    setEditInternshipCount(internCount);
                                  }}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: 'var(--text-muted)',
                                    padding: '2px 4px',
                                    fontSize: '12px',
                                    borderRadius: '4px',
                                    opacity: 0.7,
                                  }}
                                  onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                                  onMouseLeave={e => e.currentTarget.style.opacity = '0.7'}
                                >
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                                </button>
                              </div>
                            );
                          })()
                        )}
                      </td>
                      <td>
                        <span className={`tag tag-${s.status.toLowerCase().replace(/[\s()]+/g, '')}`}>
                          {s.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{s.selection || '—'}</div>
                        {s.jobrole && <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{s.jobrole}</div>}
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, color: 'var(--emerald-dark)', fontSize: '13px' }}>
                          {s.pkg ? `${s.pkg} LPA` : '—'}
                        </div>
                        {s.ctcTier && s.ctcTier !== 'Unplaced / In Pipeline' && (
                          <div style={{ fontSize: '9.5px', fontWeight: 700, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {s.ctcTier}
                          </div>
                        )}
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                          <button
                            className="btn btn-outline btn-sm btn-icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditModal(s);
                            }}
                            title="Edit Candidate Profile"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button
                            className="btn btn-outline btn-sm btn-icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(s.id);
                            }}
                            style={{ color: 'var(--rose-dark)' }}
                            title="Delete Candidate Record"
                          >
                            ✕
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={15} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                    No students match the current criteria or cohort filter
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Row Navigation Footer */}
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
          {/* Left: Summary text e.g. Showing rows 1 to 10 of 48 candidates */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted, #6b554e)', fontWeight: 600 }}>
              {totalFiltered > 0 ? (
                <>
                  Showing rows <strong>{startIndex + 1}</strong> to <strong>{endIndex}</strong> of{' '}
                  <strong>{totalFiltered}</strong> candidates
                </>
              ) : (
                '0 candidates found'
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

          {/* Right: Page Navigation Controls */}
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

              {/* Numbered Page Buttons */}
              <div style={{ display: 'flex', gap: '4px' }}>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    return (
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - activePage) <= 1
                    );
                  })
                  .map((page, idx, arr) => {
                    const prevPage = arr[idx - 1];
                    const hasGap = prevPage && page - prevPage > 1;
                    return (
                      <span key={page} style={{ display: 'inline-flex', alignItems: 'center' }}>
                        {hasGap && <span style={{ padding: '0 4px', color: 'var(--text-muted)' }}>...</span>}
                        <button
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className="btn btn-sm"
                          style={{
                            minWidth: '30px',
                            height: '28px',
                            padding: '0 6px',
                            fontSize: '12px',
                            fontWeight: activePage === page ? 800 : 600,
                            background: activePage === page ? 'var(--konark-red, #873731)' : 'var(--surface, #ffffff)',
                            color: activePage === page ? '#ffffff' : 'var(--text-main)',
                            border: `1.5px solid ${activePage === page ? 'var(--konark-red, #873731)' : 'var(--border-light, #e2dcd2)'}`,
                          }}
                        >
                          {page}
                        </button>
                      </span>
                    );
                  })}
              </div>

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

      {/* Dedicated Candidate Academic Dossier Section */}
      {dossierStudents.length > 0 && (
        <div
          ref={dossierRef}
          className="no-print"
          style={{
            marginTop: '32px',
            marginBottom: '40px',
            scrollMarginTop: '80px',
          }}
        >
          {/* Section Header Card */}
          <div
            className="card"
            style={{
              padding: '16px 22px',
              marginBottom: '16px',
              background: 'var(--surface)',
              border: '1.5px solid var(--konark-red)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    background: 'var(--konark-red)',
                    color: '#ffffff',
                    fontWeight: 900,
                    fontSize: '11px',
                    padding: '3px 10px',
                    borderRadius: 'var(--radius-full)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  Official Candidate Dossier
                </span>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--konark-red)' }}>
                  {dossierStudents.length === 1
                    ? `Dossier: ${dossierStudents[0].name}`
                    : `Bulk Dossiers: ${dossierStudents.length} Candidates`}
                </h3>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                Official verified transcript, educational pathway, semester scores, and placement offers.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              {dossierStudents.length > 1 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setIsStackedView(prev => !prev)}
                  style={{ fontWeight: 700 }}
                >
                  {isStackedView ? 'Switch to Single Tab' : `View All Stacked (${dossierStudents.length})`}
                </button>
              )}

              <button
                type="button"
                className="btn btn-sm"
                onClick={() => handlePrintMultipleDossiers(dossierStudents)}
                style={{ background: 'var(--konark-red)', color: '#ffffff', fontWeight: 700 }}
              >
                Print {dossierStudents.length > 1 ? `All (${dossierStudents.length})` : 'Dossier'}
              </button>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  tableTopRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                style={{ fontWeight: 600 }}
                title="Scroll back up to table"
              >
                ↑ Top
              </button>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setDossierStudents([])}
                style={{ fontWeight: 600 }}
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* If multiple candidates loaded and not stacked: Candidate Selector Tabs */}
          {dossierStudents.length > 1 && !isStackedView && (
            <div
              style={{
                display: 'flex',
                gap: '8px',
                overflowX: 'auto',
                paddingBottom: '10px',
                marginBottom: '16px',
              }}
            >
              {dossierStudents.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveDossierIndex(idx)}
                  className="btn btn-sm"
                  style={{
                    background: activeDossierIndex === idx ? 'var(--konark-red)' : 'var(--surface)',
                    color: activeDossierIndex === idx ? '#ffffff' : 'var(--text-main)',
                    border: `1.5px solid ${activeDossierIndex === idx ? 'var(--konark-red)' : 'var(--border-light)'}`,
                    fontWeight: 700,
                    fontSize: '12px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {st.name} ({st.branch})
                </button>
              ))}
            </div>
          )}

          {/* Dossier Card(s) Rendering */}
          {isStackedView && dossierStudents.length > 1 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {dossierStudents.map(st => (
                <CandidateDossier
                  key={st.id}
                  student={st}
                  onEdit={handleOpenEditModal}
                  onPrint={(cand) => handlePrintMultipleDossiers([cand])}
                  showActions={true}
                />
              ))}
            </div>
          ) : (
            <CandidateDossier
              student={dossierStudents[activeDossierIndex] || dossierStudents[0]}
              onEdit={handleOpenEditModal}
              onPrint={(cand) => handlePrintMultipleDossiers([cand])}
              onClose={() => setDossierStudents([])}
              showActions={true}
            />
          )}
        </div>
      )}

      {/* Add / Edit Student Modal */}
      <StudentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingStudent}
      />

      {/* Batch Edit Modal for Multiple Selected Candidates */}
      <BatchEditModal
        isOpen={batchEditOpen}
        onClose={() => setBatchEditOpen(false)}
        selectedStudents={filteredStudents.filter(s => selectedIds.has(s.id))}
        onSave={handleBatchEditSave}
      />

      {/* Universal Multi-Format Export Modal (Excel, Word, PDF) */}
      <ExportOptionsModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        data={exportableStudents}
        fieldDefinitions={studentExportFields}
        title="BPUT CUPGS Training &amp; Placement Cell"
        subtitle="Official Institutional Student Datasheet &amp; Placement Registry"
        filenamePrefix="BPUT_CUPGS_Students_Datasheet"
        sheetName="Students"
        onSuccess={(fmt, count) => showToast(`Successfully exported ${count} student records as ${fmt.toUpperCase()}`, '✓', 'success')}
      />

      </div>
      {/* ── End of Screen View ── */}

      {/* ── Official A4 Printable Candidate Dossier (Exact layout as Drilldown, rendered only on print) ── */}
      <div id="printable-dossier-root" className="printable-dossier-root">
        {(bulkPrintList.length > 0 ? bulkPrintList : dossierStudents).map(st => (
          <PrintableDossier
            key={st.id}
            student={st}
            internship={internships?.find(i => i.regno === st.regno)}
          />
        ))}
      </div>
    </div>
  );
}

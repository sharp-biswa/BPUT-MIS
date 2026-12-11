import { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

const valueLabelsPlugin = {
  id: 'valueLabelsPlugin',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea } = chart;
    if (!ctx) return;
    chart.data.datasets.forEach((dataset, i) => {
      const meta = chart.getDatasetMeta(i);
      if (!meta || meta.hidden) return;
      meta.data.forEach((element, index) => {
        const val = dataset.data[index];
        if (val === undefined || val === null || !element) return;

        let formatted = '';
        if (typeof dataset.formatLabel === 'function') {
          formatted = dataset.formatLabel(val, index);
        } else if (val !== 0) {
          formatted = String(val);
        }
        if (!formatted && formatted !== '0') return;

        ctx.save();
        ctx.font = '700 11px Roboto, Inter, "Segoe UI", sans-serif';
        const color = dataset.labelColor
          ? (Array.isArray(dataset.labelColor) ? dataset.labelColor[index] : dataset.labelColor)
          : '#2b1b17';
        ctx.fillStyle = val === 0 ? '#9ca3af' : (color || '#2b1b17');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        let yPos = element.y - 4;
        if (chartArea && yPos < chartArea.top + 12) {
          yPos = chartArea.top + 12;
        }

        ctx.fillText(formatted, element.x, yPos);
        ctx.restore();
      });
    });
  }
};

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  valueLabelsPlugin
);

ChartJS.defaults.font.family = "Roboto, Inter, 'Segoe UI', sans-serif";
ChartJS.defaults.color = '#786c65';

/* ─── Canonical placement check supporting schema & legacy fields ─── */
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

/* ─── Canonical check for published research papers ─── */
function hasStudentResearchPaper(s) {
  if (!s) return false;
  if (s.researchPaper === true || s.researchPaper === 'true' || s.researchPaper === 'Yes') return true;
  if (typeof s.researchPaper === 'string' && s.researchPaper.trim().toLowerCase() === 'yes') return true;
  if (s.researchPublication && typeof s.researchPublication === 'string') {
    const pub = s.researchPublication.trim().toLowerCase();
    if (pub.length > 0 && pub !== 'no' && pub !== 'none' && pub !== '0' && pub !== 'false') return true;
  }
  return false;
}

const BRANCHES = ['CSE', 'ECE', 'EE', 'ME', 'CE'];
const BRANCH_COLORS = {
  CSE: '#4f46e5',
  ECE: '#10b981',
  EE: '#f59e0b',
  ME: '#8b5cf6',
  CE: '#e11d48',
};

export default function Dashboard() {
  const {
    students,
    internships,
    drives,
    currentUser,
    isMainAdmin,
    globalBatch,
    setDrilldownMetric,
    setDrilldownBranch,
    setSelectedCandidateId,
  } = useApp();

  const navigate = useNavigate();
  const rosterRef = useRef(null);

  const scrollToRoster = () => {
    if (rosterRef.current) {
      rosterRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  /* ── Departmental isolation for Sub Admin ── */
  const userDeptBranch = useMemo(() => {
    if (isMainAdmin || !currentUser?.department) return null;
    const d = currentUser.department.toUpperCase();
    if (d.includes('CSE') || d.includes('COMPUTER')) return 'CSE';
    if (d.includes('ECE') || d.includes('ELECTRONIC')) return 'ECE';
    if (d.includes('EE') || d.includes('ELECTRICAL')) return 'EE';
    if (d.includes('ME') || d.includes('MECHANICAL')) return 'ME';
    if (d.includes('CE') || d.includes('CIVIL')) return 'CE';
    return null;
  }, [isMainAdmin, currentUser]);

  /* ── Local Filters ── */
  const [filterBranch, setFilterBranch] = useState('');
  const [filterDegree, setFilterDegree] = useState('');
  const [filterPlacement, setFilterPlacement] = useState('');
  const [filterBacklog, setFilterBacklog] = useState('');
  const [filterResearchPaper, setFilterResearchPaper] = useState('');
  const [filterMinCgpa, setFilterMinCgpa] = useState('');
  const [filterSearch, setFilterSearch] = useState('');

  /* ── Sort ── */
  const [sortKey, setSortKey] = useState('name');
  const [sortDir, setSortDir] = useState('asc');

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  /* ── Base list after global batch + dept isolation ── */
  const baseStudents = useMemo(() => {
    let list = students;
    if (globalBatch) {
      list = list.filter(s => String(s.batch || s.passYear) === String(globalBatch));
    }
    if (userDeptBranch) list = list.filter(s => (s.branch || '').toUpperCase() === userDeptBranch);
    return list;
  }, [students, globalBatch, userDeptBranch]);

  /* ── Apply local filters ── */
  const filteredStudents = useMemo(() => {
    let list = baseStudents;
    if (filterBranch) list = list.filter(s => s.branch === filterBranch);
    if (filterDegree) list = list.filter(s => {
      const deg = String(s.degree || '').toLowerCase();
      const path = String(s.pathway || '').toLowerCase();
      const isExit = deg.includes('exit') || path.includes('exit');
      const isDual = deg.includes('dual') || path.includes('dual');

      if (filterDegree === 'B.Tech') return deg.includes('b.tech') && !isDual;
      if (filterDegree === 'M.Tech') return deg.includes('m.tech') && !isDual;
      if (filterDegree === 'Dual') return isDual && !isExit;
      if (filterDegree === 'Dual Exit') return isExit;
      return true;
    });
    if (filterPlacement) {
      if (filterPlacement === 'Placed') list = list.filter(s => isStudentPlaced(s));
      else if (filterPlacement === 'Unplaced') list = list.filter(s => {
        const st = s.placementStatus || s.status;
        return !isStudentPlaced(s) && st !== 'Opted Out' && st !== 'Higher Studies';
      });
      else list = list.filter(s => (s.placementStatus || s.status) === filterPlacement);
    }
    if (filterBacklog === 'clean') list = list.filter(s => (Number(s.backlogs ?? s.backlog) || 0) === 0);
    if (filterBacklog === 'has') list = list.filter(s => (Number(s.backlogs ?? s.backlog) || 0) > 0);
    if (filterResearchPaper === 'Yes') list = list.filter(hasStudentResearchPaper);
    if (filterResearchPaper === 'No') list = list.filter(s => !hasStudentResearchPaper(s));
    if (filterMinCgpa !== '') {
      const minVal = parseFloat(String(filterMinCgpa).trim());
      if (!isNaN(minVal)) {
        list = list.filter(s => {
          const sVal = parseFloat(s.cgpa);
          return !isNaN(sVal) && sVal >= minVal;
        });
      }
    }
    if (filterSearch.trim()) {
      const q = filterSearch.trim().toLowerCase();
      list = list.filter(s =>
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.regNo || s.regno || '').toLowerCase().includes(q) ||
        String(s.selectedCompany || s.selection || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [baseStudents, filterBranch, filterDegree, filterPlacement, filterBacklog, filterResearchPaper, filterMinCgpa, filterSearch]);

  const resetFilters = () => {
    setFilterBranch(''); setFilterDegree(''); setFilterPlacement('');
    setFilterBacklog(''); setFilterResearchPaper(''); setFilterMinCgpa(''); setFilterSearch('');
  };
  const hasActiveFilters = Boolean(filterBranch || filterDegree || filterPlacement || filterBacklog || filterResearchPaper || filterMinCgpa || filterSearch);

  /* ─────────── KPI Metrics ─────────── */
  const kpi = useMemo(() => {
    const total = filteredStudents.length;
    const placed = filteredStudents.filter(isStudentPlaced);
    const placedCount = placed.length;
    const unplaced = filteredStudents.filter(s => !isStudentPlaced(s) && s.placementStatus !== 'Opted Out' && s.placementStatus !== 'Higher Studies').length;
    const optedOut = filteredStudents.filter(s => s.placementStatus === 'Opted Out').length;
    const higherStudies = filteredStudents.filter(s => s.placementStatus === 'Higher Studies').length;
    const placementRate = total ? Math.round((placedCount / total) * 100) : 0;

    const ctcList = placed.map(s => Number(s.offeredCTC) || 0).filter(v => v > 0);
    const avgCTC = ctcList.length ? (ctcList.reduce((a, b) => a + b, 0) / ctcList.length).toFixed(2) : '0.00';
    const maxCTC = ctcList.length ? Math.max(...ctcList).toFixed(2) : '0.00';
    const medianCTC = (() => {
      if (!ctcList.length) return '0.00';
      const sorted = [...ctcList].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return (sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]).toFixed(2);
    })();

    const studentsWithCgpa = filteredStudents.filter(s => (Number(s.cgpa) || 0) > 0);
    const avgCgpa = studentsWithCgpa.length
      ? (studentsWithCgpa.reduce((a, s) => a + Number(s.cgpa), 0) / studentsWithCgpa.length).toFixed(2)
      : '0.00';

    const withBacklogs = filteredStudents.filter(s => (Number(s.backlogs ?? s.backlog) || 0) > 0).length;
    const researchPaperCount = filteredStudents.filter(hasStudentResearchPaper).length;
    const researchPaperRate = total ? Math.round((researchPaperCount / total) * 100) : 0;
    const internshipsCount = internships.length;
    const activeDrives = drives.filter(d => d.status === 'Active' || d.status !== 'Completed').length;
    const superDream = ctcList.filter(v => v >= 10).length;
    const dream = ctcList.filter(v => v >= 6 && v < 10).length;
    const standard = ctcList.filter(v => v > 0 && v < 6).length;

    return {
      total, placedCount, unplaced, optedOut, higherStudies,
      placementRate, avgCTC, maxCTC, medianCTC, avgCgpa,
      withBacklogs, researchPaperCount, researchPaperRate,
      internshipsCount, activeDrives,
      superDream, dream, standard,
    };
  }, [filteredStudents, internships, drives]);

  /* ─────────── Branch performance (with enriched metadata for vertical chart) ─────────── */
  const branchData = useMemo(() => {
    const branchFullNames = {
      CSE: 'Computer Science & Engineering',
      ECE: 'Electronics & Communication Eng.',
      EE: 'Electrical Engineering',
      ME: 'Mechanical Engineering',
      CE: 'Civil Engineering',
    };

    return BRANCHES.map(b => {
      const inBranch = filteredStudents.filter(s => s.branch === b);
      const placed = inBranch.filter(isStudentPlaced);
      const unplaced = inBranch.filter(s => !isStudentPlaced(s) && s.placementStatus !== 'Opted Out' && s.placementStatus !== 'Higher Studies');
      const optedOut = inBranch.filter(s => s.placementStatus === 'Opted Out');
      const higherStudies = inBranch.filter(s => s.placementStatus === 'Higher Studies');
      const withBacklogs = inBranch.filter(s => (Number(s.backlogs ?? s.backlog) || 0) > 0);

      const rate = inBranch.length ? Math.round((placed.length / inBranch.length) * 100) : 0;
      const ctcArr = placed.map(s => Number(s.offeredCTC ?? s.pkg) || 0).filter(v => v > 0);
      const avgCtc = ctcArr.length ? (ctcArr.reduce((a, b) => a + b, 0) / ctcArr.length).toFixed(2) : null;
      const maxCtc = ctcArr.length ? Math.max(...ctcArr).toFixed(2) : null;

      const cgpaArr = inBranch.map(s => Number(s.cgpa) || 0).filter(v => v > 0);
      const avgCgpa = cgpaArr.length ? (cgpaArr.reduce((a, b) => a + b, 0) / cgpaArr.length).toFixed(2) : null;

      return {
        branch: b,
        fullName: branchFullNames[b] || b,
        total: inBranch.length,
        placed: placed.length,
        unplaced: unplaced.length,
        optedOut: optedOut.length,
        higherStudies: higherStudies.length,
        withBacklogs: withBacklogs.length,
        rate,
        avgCtc,
        maxCtc,
        avgCgpa,
        color: BRANCH_COLORS[b],
      };
    });
  }, [filteredStudents]);

  /* ─────────── CTC Tier distribution (vertical histogram data) ─────────── */
  const ctcTierData = useMemo(() => {
    const placed = filteredStudents.filter(isStudentPlaced);
    const totalPlaced = placed.length;

    const tiers = [
      { id: 'sub4', label: '< 4 LPA', tierName: 'Foundation Tier', min: 0.01, max: 4.0, color: '#64748b' },
      { id: 'core', label: '4–6 LPA', tierName: 'Core / Mass Tier', min: 4.0, max: 6.0, color: '#873731' },
      { id: 'dream', label: '6–10 LPA', tierName: 'Dream Tier', min: 6.0, max: 10.0, color: '#d97706' },
      { id: 'super', label: '≥ 10 LPA', tierName: 'Super Dream Tier', min: 10.0, max: null, color: '#059669' },
    ];

    return tiers.map(t => {
      const inTier = placed.filter(s => {
        const v = Number(s.offeredCTC ?? s.pkg) || 0;
        if (t.max === null) return v >= t.min;
        return v >= t.min && v < t.max;
      });
      const count = inTier.length;
      const pctOfPlaced = totalPlaced ? Math.round((count / totalPlaced) * 100) : 0;
      const ctcVals = inTier.map(s => Number(s.offeredCTC ?? s.pkg) || 0).filter(v => v > 0);
      const avgCtc = ctcVals.length ? (ctcVals.reduce((a, b) => a + b, 0) / ctcVals.length).toFixed(2) : null;

      // Top hiring companies in this tier
      const compMap = {};
      inTier.forEach(s => {
        const c = s.selectedCompany || s.selection || s.company;
        if (c && String(c).trim().length > 0) {
          const name = String(c).trim();
          compMap[name] = (compMap[name] || 0) + 1;
        }
      });
      const topRecruiters = Object.entries(compMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, num]) => `${name} (${num})`);

      return {
        ...t,
        count,
        pctOfPlaced,
        avgCtc,
        topRecruiters,
      };
    });
  }, [filteredStudents]);

  /* ─────────── Status Cohort breakdown ─────────── */
  const statusData = useMemo(() => {
    const total = filteredStudents.length;
    const placed = filteredStudents.filter(isStudentPlaced).length;
    const unplaced = filteredStudents.filter(s => !isStudentPlaced(s) && s.placementStatus !== 'Opted Out' && s.placementStatus !== 'Higher Studies').length;
    const optedOut = filteredStudents.filter(s => s.placementStatus === 'Opted Out').length;
    const higherStudies = filteredStudents.filter(s => s.placementStatus === 'Higher Studies').length;

    return [
      {
        id: 'Placed',
        label: 'Placed',
        shortLabel: 'Placed',
        count: placed,
        pct: total ? Math.round((placed / total) * 100) : 0,
        color: '#10b981',
        desc: 'Confirmed employment offers with campus recruitment partners.',
      },
      {
        id: 'Unplaced',
        label: 'Unplaced',
        shortLabel: 'Unplaced',
        count: unplaced,
        pct: total ? Math.round((unplaced / total) * 100) : 0,
        color: '#e11d48',
        desc: 'Registered candidates actively seeking placement opportunities.',
      },
      {
        id: 'Opted Out',
        label: 'Opted Out',
        shortLabel: 'Opt Out',
        count: optedOut,
        pct: total ? Math.round((optedOut / total) * 100) : 0,
        color: '#f59e0b',
        desc: 'Candidates formally opted out of campus recruitment cell.',
      },
      {
        id: 'Higher Studies',
        label: 'Higher Studies',
        shortLabel: 'Higher St.',
        count: higherStudies,
        pct: total ? Math.round((higherStudies / total) * 100) : 0,
        color: '#8b5cf6',
        desc: 'Graduates pursuing higher education (GATE, CAT, GRE, MS/M.Tech).',
      },
    ];
  }, [filteredStudents]);

  /* ─────────── Degree split ─────────── */
  const degreeData = useMemo(() => {
    const degrees = [
      { key: 'B.Tech', label: 'B.Tech (8 Sems)', fullName: 'Bachelor of Technology (8 Semesters)', color: '#4f46e5' },
      { key: 'M.Tech', label: 'M.Tech (4 Sems)', fullName: 'Master of Technology (4 Semesters)', color: '#0ea5e9' },
      { key: 'Dual', label: 'Dual Degree (9 Sems)', fullName: 'Integrated Dual Degree (9 Semesters)', color: '#8b5cf6' },
      { key: 'Dual Exit', label: 'Dual Exit (8 Sems)', fullName: 'Dual Degree 4th-Year Exit (8 Semesters B.Tech)', color: '#ea580c' },
    ];

    return degrees.map(d => {
      const inDeg = filteredStudents.filter(s => {
        const degStr = String(s.degree || '').toLowerCase();
        const pathStr = String(s.pathway || '').toLowerCase();
        const isExit = degStr.includes('exit') || pathStr.includes('exit');
        const isDual = degStr.includes('dual') || pathStr.includes('dual');

        if (d.key === 'Dual Exit') return isExit;
        if (d.key === 'Dual') return isDual && !isExit;
        if (d.key === 'B.Tech') return degStr.includes('b.tech') && !isDual;
        if (d.key === 'M.Tech') return degStr.includes('m.tech') && !isDual;
        return false;
      });
      const placed = inDeg.filter(isStudentPlaced).length;
      const rate = inDeg.length ? Math.round((placed / inDeg.length) * 100) : 0;
      const cgpaVals = inDeg.map(s => Number(s.cgpa) || 0).filter(v => v > 0);
      const avgCgpa = cgpaVals.length ? (cgpaVals.reduce((a, b) => a + b, 0) / cgpaVals.length).toFixed(2) : '—';
      const ctcArr = inDeg.filter(isStudentPlaced).map(s => Number(s.offeredCTC ?? s.pkg) || 0).filter(v => v > 0);
      const avgCtc = ctcArr.length ? (ctcArr.reduce((a, b) => a + b, 0) / ctcArr.length).toFixed(2) : '—';

      return {
        ...d,
        total: inDeg.length,
        placed,
        rate,
        avgCgpa,
        avgCtc,
      };
    });
  }, [filteredStudents]);

  const degreeSplit = useMemo(() => {
    const btech = filteredStudents.filter(s => { const d = String(s.degree || '').toLowerCase(); return d.includes('b.tech') && !d.includes('dual'); }).length;
    const mtech = filteredStudents.filter(s => { const d = String(s.degree || '').toLowerCase(); return d.includes('m.tech') && !d.includes('dual'); }).length;
    const dual = filteredStudents.filter(s => String(s.degree || '').toLowerCase().includes('dual')).length;
    return { btech, mtech, dual };
  }, [filteredStudents]);

  /* ─────────── Recent placements (sorted by CTC desc) ─────────── */
  const recentPlacements = useMemo(() => {
    return filteredStudents
      .filter(s => isStudentPlaced(s) && (s.selectedCompany || s.selection))
      .sort((a, b) => (Number(b.offeredCTC ?? b.pkg) || 0) - (Number(a.offeredCTC ?? a.pkg) || 0))
      .slice(0, 8);
  }, [filteredStudents]);

  /* ─────────── Upcoming drives ─────────── */
  const upcomingDrives = useMemo(() => drives.filter(d => d.status !== 'Completed').slice(0, 5), [drives]);

  /* ─────────── Sorted student table ─────────── */
  const sortedStudents = useMemo(() => {
    const list = [...filteredStudents];
    list.sort((a, b) => {
      let av, bv;
      if (sortKey === 'cgpa') { av = parseFloat(a.cgpa) || 0; bv = parseFloat(b.cgpa) || 0; }
      else if (sortKey === 'ctc') { av = Number(a.offeredCTC ?? a.pkg) || 0; bv = Number(b.offeredCTC ?? b.pkg) || 0; }
      else if (sortKey === 'batch') { av = Number(a.batch ?? a.passYear) || 0; bv = Number(b.batch ?? b.passYear) || 0; }
      else if (sortKey === 'backlogs') { av = Number(a.backlogs ?? a.backlog) || 0; bv = Number(b.backlogs ?? b.backlog) || 0; }
      else if (sortKey === 'researchPaper') { av = hasStudentResearchPaper(a) ? 1 : 0; bv = hasStudentResearchPaper(b) ? 1 : 0; }
      else if (sortKey === 'bputPercentage') { av = Number(a.bputPercentage) || 0; bv = Number(b.bputPercentage) || 0; }
      else {
        av = String(a[sortKey] || (sortKey === 'regNo' ? a.regno : '') || '');
        bv = String(b[sortKey] || (sortKey === 'regNo' ? b.regno : '') || '');
      }
      if (typeof av === 'number') return sortDir === 'asc' ? av - bv : bv - av;
      return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
    });
    return list;
  }, [filteredStudents, sortKey, sortDir]);

  /* ─────────── Chart.js Configs ─────────── */
  const branchChartData = useMemo(() => ({
    labels: branchData.map(b => b.branch),
    datasets: [
      {
        label: 'Placement Rate (%)',
        data: branchData.map(b => b.rate),
        backgroundColor: branchData.map(b => b.color),
        hoverBackgroundColor: branchData.map(b => b.color),
        borderColor: branchData.map(b => b.color),
        borderWidth: 1,
        borderRadius: 0,
        borderSkipped: false,
        barThickness: 34,
        maxBarThickness: 42,
        formatLabel: (val) => `${val}%`,
        labelColor: branchData.map(b => b.color),
      },
    ],
  }), [branchData]);

  const branchChartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      padding: {
        top: 22,
        left: 4,
        right: 4,
        bottom: 2,
      },
    },
    animation: { duration: 500, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    scales: {
      y: {
        min: 0,
        max: 100,
        ticks: {
          stepSize: 25,
          callback: (val) => `${val}%`,
          font: { size: 10, weight: '700' },
          color: '#786c65',
        },
        grid: {
          color: 'rgba(232, 226, 213, 0.7)',
          borderDash: [3, 3],
        },
        border: { display: false },
      },
      x: {
        ticks: {
          font: { size: 12, weight: '800' },
          color: '#2b1b17',
        },
        grid: { display: false },
        border: { color: '#e8e2d5' },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(26, 26, 26, 0.94)',
        titleColor: '#ffffff',
        bodyColor: '#f3f4f6',
        borderColor: 'rgba(255, 255, 255, 0.15)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        titleFont: { size: 12.5, weight: 'bold' },
        bodyFont: { size: 11 },
        callbacks: {
          title: (items) => {
            if (!items.length) return '';
            const b = branchData[items[0].dataIndex];
            return `${b.branch} — ${b.fullName}`;
          },
          label: (item) => {
            const b = branchData[item.dataIndex];
            return ` Placement Rate: ${b.rate}% (${b.placed}/${b.total} placed)`;
          },
          afterBody: (items) => {
            if (!items.length) return [];
            const b = branchData[items[0].dataIndex];
            return [
              `• Avg CTC: ${b.avgCtc ? b.avgCtc + ' LPA' : '—'}`,
              `• Peak CTC: ${b.maxCtc ? b.maxCtc + ' LPA' : '—'}`,
              `• Active Backlogs: ${b.withBacklogs} students`,
              `• Unplaced: ${b.unplaced} students`,
            ];
          },
          footer: () => 'Click bar to filter candidate roster →',
        },
      },
    },
    onClick: (evt, elements) => {
      if (elements.length > 0) {
        const idx = elements[0].index;
        handleDrilldown('branch', branchData[idx].branch);
      }
    },
  }), [branchData]);

  const ctcChartData = useMemo(() => ({
    labels: ctcTierData.map(t => t.label),
    datasets: [
      {
        label: 'Offers Count',
        data: ctcTierData.map(t => t.count),
        backgroundColor: ctcTierData.map(t => t.color),
        hoverBackgroundColor: ctcTierData.map(t => t.color),
        borderColor: ctcTierData.map(t => t.color),
        borderWidth: 1,
        borderRadius: 0,
        borderSkipped: false,
        barThickness: 34,
        maxBarThickness: 42,
        minBarLength: 10,
        formatLabel: (val) => (val > 0 ? `${val}` : '0'),
        labelColor: ctcTierData.map(t => t.color),
      },
    ],
  }), [ctcTierData]);

  const ctcChartOptions = useMemo(() => {
    const maxVal = Math.max(...ctcTierData.map(t => t.count), 1);
    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          top: 24,
          left: 4,
          right: 4,
          bottom: 2,
        },
      },
      animation: { duration: 500, easing: 'easeOutQuart' },
      interaction: { mode: 'index', intersect: false },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: Math.ceil(maxVal * 1.25),
          ticks: {
            precision: 0,
            font: { size: 10, weight: '700' },
            color: '#786c65',
          },
          grid: {
            color: 'rgba(232, 226, 213, 0.7)',
            borderDash: [3, 3],
          },
          border: { display: false },
        },
        x: {
          ticks: {
            font: { size: 11.5, weight: '800' },
            color: '#2b1b17',
          },
          grid: { display: false },
          border: { color: '#e8e2d5' },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(26, 26, 26, 0.94)',
          titleColor: '#ffffff',
          bodyColor: '#f3f4f6',
          borderColor: 'rgba(255, 255, 255, 0.15)',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 8,
          titleFont: { size: 12.5, weight: 'bold' },
          bodyFont: { size: 11 },
          callbacks: {
            title: (items) => {
              if (!items.length) return '';
              const t = ctcTierData[items[0].dataIndex];
              return `${t.tierName} (${t.label})`;
            },
            label: (item) => {
              const t = ctcTierData[item.dataIndex];
              return ` Offers: ${t.count} (${t.pctOfPlaced}% of placed cohort)`;
            },
            afterBody: (items) => {
              if (!items.length) return [];
              const t = ctcTierData[items[0].dataIndex];
              const lines = [
                `• Avg CTC: ${t.avgCtc ? t.avgCtc + ' LPA' : '—'}`,
              ];
              if (t.topRecruiters && t.topRecruiters.length > 0) {
                lines.push(`• Top Recruiters: ${t.topRecruiters.join(', ')}`);
              }
              return lines;
            },
          },
        },
      },
    };
  }, [ctcTierData]);

  const statusChartData = useMemo(() => ({
    labels: statusData.map(s => s.shortLabel),
    datasets: [
      {
        label: 'Students',
        data: statusData.map(s => s.count),
        backgroundColor: statusData.map(s => s.color),
        hoverBackgroundColor: statusData.map(s => s.color),
        borderColor: statusData.map(s => s.color),
        borderWidth: 1,
        borderRadius: 0,
        borderSkipped: false,
        barThickness: 28,
        maxBarThickness: 34,
        minBarLength: 10,
        formatLabel: (val) => (val > 0 ? `${val}` : '0'),
        labelColor: statusData.map(s => s.color),
      },
    ],
  }), [statusData]);

  const statusChartOptions = useMemo(() => {
    const maxVal = Math.max(...statusData.map(s => s.count), 1);
    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          top: 22,
          left: 2,
          right: 2,
          bottom: 2,
        },
      },
      animation: { duration: 500, easing: 'easeOutQuart' },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: Math.ceil(maxVal * 1.22),
          ticks: {
            precision: 0,
            font: { size: 9.5, weight: '700' },
            color: '#786c65',
            maxTicksLimit: 5,
          },
          grid: {
            color: 'rgba(232, 226, 213, 0.7)',
            borderDash: [3, 3],
          },
          border: { display: false },
        },
        x: {
          ticks: {
            font: { size: 10.5, weight: '800' },
            color: '#2b1b17',
          },
          grid: { display: false },
          border: { color: '#e8e2d5' },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(26, 26, 26, 0.94)',
          titleColor: '#ffffff',
          bodyColor: '#f3f4f6',
          borderColor: 'rgba(255, 255, 255, 0.15)',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            title: (items) => {
              if (!items.length) return '';
              return statusData[items[0].dataIndex].label;
            },
            label: (item) => {
              const s = statusData[item.dataIndex];
              return ` Students: ${s.count} (${s.pct}% of batch)`;
            },
            afterBody: (items) => {
              if (!items.length) return [];
              return [statusData[items[0].dataIndex].desc];
            },
          },
        },
      },
    };
  }, [statusData]);

  const handleDrilldown = (metricKey, branch = null) => {
    setDrilldownMetric(metricKey);
    setDrilldownBranch(branch);
    setSelectedCandidateId(null);
    navigate('/drilldown');
  };

  const SortArrow = ({ col }) => (
    <span style={{ marginLeft: '4px', opacity: sortKey === col ? 1 : 0.3, fontSize: '10px' }}>
      {sortKey === col ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
    </span>
  );

  const selStyle = {
    padding: '6px 10px', borderRadius: '7px', border: '1px solid var(--border-light)',
    background: 'var(--surface)', color: 'var(--text-main)', fontSize: '12px',
    fontWeight: 600, cursor: 'pointer', outline: 'none', fontFamily: 'var(--font-body)',
  };

  return (
    <div className="page active" id="page-dashboard">

      {/* ── Header ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '12px', marginBottom: '20px',
        padding: '16px 20px', background: 'var(--surface)',
        borderRadius: 'var(--radius-xl)', border: '1px solid rgba(200,150,62,0.25)',
        boxShadow: 'var(--shadow-card)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--konark-red)' }}>
              Placement &amp; Academic Dashboard
            </h1>
            <span style={{ fontSize: '10.5px', padding: '2px 8px', borderRadius: '20px', background: 'var(--konark-red-light)', color: 'var(--konark-red)', fontWeight: 700 }}>
              CUPGS BPUT
            </span>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
            {globalBatch ? `Cohort ${globalBatch} active` : 'All cohorts'} &bull; {filteredStudents.length} candidates matching filters
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-sm btn-outline" onClick={scrollToRoster} style={{ fontWeight: 700 }}>
            Full Roster ↓
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate('/drilldown')} style={{ fontWeight: 700 }}>
            Drilldown →
          </button>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div style={{
        display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center',
        padding: '12px 16px', marginBottom: '20px',
        background: 'var(--surface)', borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-subtle)',
      }}>
        <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Filters</span>

        <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)} style={selStyle} disabled={!!userDeptBranch}>
          <option value="">Branch: All</option>
          {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
        </select>

        <select value={filterDegree} onChange={e => setFilterDegree(e.target.value)} style={selStyle}>
          <option value="">Degree: All</option>
          <option value="B.Tech">B.Tech (8 Sems)</option>
          <option value="M.Tech">M.Tech (4 Sems)</option>
          <option value="Dual">Dual Degree (9 Sems)</option>
          <option value="Dual Exit">Dual Degree Exit (8 Sems)</option>
        </select>

        <select value={filterPlacement} onChange={e => setFilterPlacement(e.target.value)} style={selStyle}>
          <option value="">Placement: All</option>
          <option value="Placed">Placed</option>
          <option value="Unplaced">Unplaced</option>
          <option value="Opted Out">Opted Out</option>
          <option value="Higher Studies">Higher Studies</option>
        </select>

        <select value={filterBacklog} onChange={e => setFilterBacklog(e.target.value)} style={selStyle}>
          <option value="">Backlogs: All</option>
          <option value="clean">No Backlogs</option>
          <option value="has">Has Backlogs</option>
        </select>

        <select value={filterResearchPaper} onChange={e => setFilterResearchPaper(e.target.value)} style={selStyle}>
          <option value="">Research Paper: All</option>
          <option value="Yes">Research: Yes (Published)</option>
          <option value="No">Research: No</option>
        </select>

        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          background: filterMinCgpa ? 'rgba(135,55,49,0.06)' : 'var(--surface)',
          border: '1px solid ' + (filterMinCgpa ? 'var(--konark-red)' : 'var(--border-light)'),
          borderRadius: '7px',
          padding: '4px 9px',
          transition: 'border-color 0.2s, background 0.2s',
        }}>
          <span style={{
            fontSize: '11px',
            fontWeight: 800,
            color: filterMinCgpa ? 'var(--konark-red)' : 'var(--text-muted)',
            marginRight: '6px',
            whiteSpace: 'nowrap',
            textTransform: 'uppercase',
            letterSpacing: '0.3px',
          }}>
            CGPA &ge;
          </span>
          <input
            type="number"
            min="0"
            max="10"
            step="0.1"
            placeholder="Min (e.g. 5)"
            value={filterMinCgpa}
            onChange={e => setFilterMinCgpa(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              width: '78px',
              fontSize: '12px',
              fontWeight: 700,
              outline: 'none',
              color: 'var(--text-main)',
              fontFamily: 'var(--font-body)',
              padding: 0,
            }}
          />
        </div>

        <input
          type="text" placeholder="Search name / reg / company…"
          value={filterSearch}
          onChange={e => setFilterSearch(e.target.value)}
          style={{ ...selStyle, width: '190px' }}
        />

        {hasActiveFilters && (
          <button onClick={resetFilters} className="btn btn-sm btn-outline" style={{ color: 'var(--konark-red)', borderColor: 'var(--konark-red)', fontWeight: 700 }}>
            ✕ Clear
          </button>
        )}
      </div>

      {/* ── KPI Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px', marginBottom: '20px' }}>
        {[
          { label: 'Total Strength', value: kpi.total, sub: globalBatch ? `Batch ${globalBatch}` : 'All Batches', color: '#4f46e5', metric: 'total' },
          { label: 'Placement Rate', value: `${kpi.placementRate}%`, sub: `${kpi.placedCount} confirmed`, color: '#10b981', metric: 'placed' },
          { label: 'Average CTC', value: `${kpi.avgCTC} LPA`, sub: 'Placed cohort', color: '#c8963e', metric: 'avgpkg' },
          { label: 'Highest CTC', value: `${kpi.maxCTC} LPA`, sub: 'Peak offer', color: '#e11d48', metric: 'maxpkg' },
          { label: 'Median CTC', value: `${kpi.medianCTC} LPA`, sub: '50th percentile', color: '#8b5cf6', metric: 'avgpkg' },
          { label: 'Avg CGPA', value: kpi.avgCgpa, sub: 'Cohort average', color: '#0ea5e9', metric: 'total' },
          { label: 'Research Papers', value: kpi.researchPaperCount, sub: `${kpi.researchPaperRate}% published`, color: '#0284c7', metric: 'researchPaper' },
          { label: 'Active Drives', value: kpi.activeDrives, sub: `${kpi.internshipsCount} internships`, color: '#f59e0b', metric: 'drives' },
          { label: 'Backlog Cases', value: kpi.withBacklogs, sub: 'Active backlogs', color: '#64748b', metric: 'backlogs' },
        ].map((card) => (
          <div
            key={card.label}
            onClick={() => handleDrilldown(card.metric)}
            style={{
              background: 'var(--surface)', border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-xl)', padding: '16px 18px',
              boxShadow: 'var(--shadow-card)', cursor: 'pointer', position: 'relative',
              overflow: 'hidden', transition: 'all 0.18s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = card.color; e.currentTarget.style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.transform = 'none'; }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: card.color, borderRadius: '12px 12px 0 0' }} />
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>{card.label}</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: card.color, lineHeight: 1 }}>{card.value}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>{card.sub}</div>
            <div style={{ position: 'absolute', bottom: '8px', right: '10px', fontSize: '10px', color: card.color, fontWeight: 700, opacity: 0.65 }}>Drilldown →</div>
          </div>
        ))}
      </div>

      {/* ── Charts Row (Chart.js Professional Vertical Analytics Deck) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '18px', marginBottom: '22px' }}>

        {/* ── CARD 1: Department Placement Performance (Vertical Bar Chart) ── */}
        <div className="card" style={{ padding: '20px 22px', margin: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-main)', letterSpacing: '-0.2px' }}>
                Department Placement Performance
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Placement rate per department • Click bar to explore roster
              </div>
            </div>
            <span style={{ fontSize: '11px', padding: '3px 10px', borderRadius: '14px', background: 'var(--konark-red-light)', color: 'var(--konark-red)', fontWeight: 800, whiteSpace: 'nowrap' }}>
              {kpi.placementRate}% Overall
            </span>
          </div>

          <div style={{ position: 'relative', height: '240px', width: '100%', marginTop: '6px' }}>
            <Bar data={branchChartData} options={branchChartOptions} plugins={[valueLabelsPlugin]} />
          </div>
        </div>

        {/* ── CARD 2: CTC Package Tier Distribution (Vertical Histogram) ── */}
        <div className="card" style={{ padding: '20px 22px', margin: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-main)', letterSpacing: '-0.2px' }}>
                CTC Tier Distribution
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Offer frequency across 4 compensation brackets
              </div>
            </div>
            <span style={{ fontSize: '11px', padding: '3px 10px', borderRadius: '14px', background: 'rgba(200, 150, 62, 0.12)', color: 'var(--konark-gold)', fontWeight: 800, whiteSpace: 'nowrap' }}>
              {kpi.placedCount} Placed Offers
            </span>
          </div>

          <div style={{ position: 'relative', height: '240px', width: '100%', marginTop: '6px' }}>
            <Bar data={ctcChartData} options={ctcChartOptions} plugins={[valueLabelsPlugin]} />
          </div>
        </div>

        {/* ── CARD 3: Status Breakdown & Degree Cohort Split ── */}
        <div className="card" style={{ padding: '20px 22px', margin: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-main)', letterSpacing: '-0.2px' }}>
                Status &amp; Degree Split
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Cohort status breakdown &amp; degree distribution
              </div>
            </div>
            <span style={{ fontSize: '11px', padding: '3px 10px', borderRadius: '14px', background: 'rgba(79, 70, 229, 0.1)', color: '#4f46e5', fontWeight: 800, whiteSpace: 'nowrap' }}>
              {kpi.total} Enrolled
            </span>
          </div>

          {/* Section 1: Chart.js Status Vertical Bar Chart */}
          <div style={{ marginBottom: '14px', marginTop: '6px' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '6px' }}>
              Placement Status Cohort
            </div>
            <div style={{ height: '135px', width: '100%', position: 'relative' }}>
              <Bar data={statusChartData} options={statusChartOptions} plugins={[valueLabelsPlugin]} />
            </div>
          </div>

          {/* Section 2: Degree Cohort Split */}
          <div style={{ marginTop: 'auto' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '8px' }}>
              Degree Cohort Ratios
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {degreeData.map(d => {
                const isSelected = filterDegree === d.key;
                return (
                  <div
                    key={d.key}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: `1.5px solid ${isSelected ? d.color : d.color + '35'}`,
                      background: isSelected ? `${d.color}18` : `${d.color}08`,
                      boxShadow: isSelected ? `0 0 0 2px ${d.color}30` : 'none',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.18s ease',
                    }}
                    onClick={() => setFilterDegree(d.key === filterDegree ? '' : d.key)}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = d.color;
                      e.currentTarget.style.background = `${d.color}14`;
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = isSelected ? d.color : `${d.color}35`;
                      e.currentTarget.style.background = isSelected ? `${d.color}18` : `${d.color}08`;
                      e.currentTarget.style.transform = 'none';
                    }}
                    title={`${d.fullName}: ${d.placed} / ${d.total} placed (${d.rate}%) · Avg CGPA: ${d.avgCgpa} · Click to filter`}
                  >
                    <div style={{ fontSize: '16px', fontWeight: 900, color: d.color, lineHeight: 1.1 }}>
                      {d.total}
                    </div>
                    <div style={{ fontSize: '10.5px', fontWeight: 800, color: 'var(--text-main)', marginTop: '3px' }}>
                      {d.label}
                    </div>
                    <div style={{ fontSize: '9.5px', fontWeight: 700, color: 'var(--text-muted)', marginTop: '2px' }}>
                      {d.placed} Placed ({d.rate}%)
                    </div>
                    {/* Visual Progress Bar Meter */}
                    <div style={{ height: '4px', width: '100%', background: 'rgba(0,0,0,0.06)', borderRadius: '0', marginTop: '6px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${d.rate}%`, background: d.color, borderRadius: '0', transition: 'width 0.4s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* ── Drives + Top Placements ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '16px', marginBottom: '20px' }}>

        <div className="card" style={{ padding: '18px 20px', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-main)' }}>Active Recruitment Drives</div>
            <button onClick={() => navigate('/drives')} style={{ background: 'none', border: 'none', color: 'var(--konark-red)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
              View All →
            </button>
          </div>
          {upcomingDrives.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>No active drives</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {upcomingDrives.map((d, i) => (
                <div key={d.id || i} style={{ padding: '10px 12px', borderRadius: '8px', background: 'var(--surface-alt)', border: '1px solid #e7e2d6' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-main)' }}>{d.company}</div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {d.jobTitle || 'Engineer Trainee'} &bull; Min CGPA: {d.minCgpa ?? '6.5'} &bull; Backlogs ≤ {d.maxBacklogs ?? 0}
                      </div>
                      {d.eligibleBranches && (
                        <div style={{ fontSize: '10.5px', marginTop: '3px', color: '#4f46e5', fontWeight: 600 }}>
                          Eligible: {d.eligibleBranches}
                        </div>
                      )}
                    </div>
                    <span style={{ fontWeight: 900, fontSize: '13px', color: '#10b981', whiteSpace: 'nowrap', marginLeft: '8px' }}>
                      {d.ctc ? `${d.ctc} LPA` : 'N/A'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                    {[
                      { label: 'Eligible', val: d.eligibleCount ?? '—' },
                      { label: 'Shortlisted', val: d.shortlistedCount ?? '—' },
                      { label: 'Offers', val: d.offersCount ?? '—' },
                      { label: 'Joined', val: d.joinedCount ?? '—' },
                    ].map(m => (
                      <span key={m.label} style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '10px', background: 'var(--surface)', border: '1px solid #e7e2d6', fontWeight: 700, color: 'var(--text-main)' }}>
                        {m.label}: {m.val}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: '18px 20px', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-main)' }}>Top Placement Records</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Sorted by offered CTC (highest first)</div>
            </div>
            <button onClick={() => handleDrilldown('placed')} style={{ background: 'none', border: 'none', color: 'var(--konark-red)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
              View All →
            </button>
          </div>
          {recentPlacements.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>No placement records found</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {recentPlacements.map((s, i) => (
                <div key={s.id || i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: '7px', background: i % 2 === 0 ? 'var(--surface-alt)' : 'transparent', borderBottom: '1px solid #f0ece1' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div style={{
                      width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0,
                      background: `${BRANCH_COLORS[s.branch] || '#4f46e5'}20`,
                      color: BRANCH_COLORS[s.branch] || '#4f46e5',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '9px', fontWeight: 800,
                    }}>
                      {s.branch}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '160px' }}>
                        {s.name}
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {s.selectedCompany} &bull; {s.regNo}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 900, fontSize: '13px', color: '#10b981' }}>
                      {s.offeredCTC ? `${Number(s.offeredCTC).toFixed(1)} LPA` : '—'}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      CGPA {s.cgpa ?? '—'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Student Roster Table ── */}
      <div ref={rosterRef} id="dashboard-student-roster" className="card" style={{ padding: '18px 20px', margin: 0, scrollMarginTop: '80px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-main)' }}>Student Roster</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {sortedStudents.length} candidates · Click column headers to sort · Click row to drilldown
            </div>
          </div>
          <button className="btn btn-sm btn-outline" onClick={() => navigate('/students')} style={{ fontWeight: 700 }}>
            Full Table →
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: 'var(--surface-alt)', borderBottom: '2px solid var(--border-light)' }}>
                {[
                  { key: 'regNo', label: 'Reg No' },
                  { key: 'name', label: 'Name' },
                  { key: 'branch', label: 'Branch' },
                  { key: 'degree', label: 'Degree' },
                  { key: 'batch', label: 'Batch' },
                  { key: 'cgpa', label: 'CGPA' },
                  { key: 'bputPercentage', label: 'BPUT %' },
                  { key: 'backlogs', label: 'Backlogs' },
                  { key: 'researchPaper', label: 'Research' },
                  { key: 'placementStatus', label: 'Status' },
                  { key: 'ctc', label: 'CTC (LPA)' },
                ].map(col => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    style={{ padding: '9px 10px', textAlign: 'left', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.4px', cursor: 'pointer', whiteSpace: 'nowrap', userSelect: 'none' }}
                  >
                    {col.label}<SortArrow col={col.key} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedStudents.slice(0, 25).map((s, i) => {
                const placed = isStudentPlaced(s);
                return (
                  <tr
                    key={s.id || i}
                    onClick={() => { setSelectedCandidateId(s.id); navigate('/drilldown'); }}
                    style={{ borderBottom: '1px solid #f0ece1', cursor: 'pointer', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-alt)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '9px 10px', fontWeight: 700, color: 'var(--konark-red)', whiteSpace: 'nowrap' }}>{s.regNo || s.regno}</td>
                    <td style={{ padding: '9px 10px', fontWeight: 700, color: 'var(--text-main)', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</td>
                    <td style={{ padding: '9px 10px' }}>
                      <span style={{ padding: '2px 7px', borderRadius: '10px', background: `${BRANCH_COLORS[s.branch] || '#ccc'}20`, color: BRANCH_COLORS[s.branch] || '#888', fontWeight: 800, fontSize: '10.5px' }}>
                        {s.branch || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '9px 10px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {String(s.degree || '—').replace('Dual Degree (B.Tech + M.Tech)', 'Dual').replace('B.Tech', 'B.Tech').replace('M.Tech', 'M.Tech')}
                    </td>
                    <td style={{ padding: '9px 10px', fontWeight: 700, color: 'var(--text-main)' }}>{s.batch || s.passYear || '—'}</td>
                    <td style={{
                      padding: '9px 10px',
                      fontWeight: 800,
                      color: (parseFloat(s.cgpa) >= 7.5)
                        ? '#10b981'
                        : (parseFloat(s.cgpa) >= 6.5)
                          ? '#c8963e'
                          : (parseFloat(s.cgpa) > 0)
                            ? '#e11d48'
                            : 'var(--text-muted)',
                    }}>
                      {parseFloat(s.cgpa) > 0 ? parseFloat(s.cgpa).toFixed(2) : '—'}
                    </td>
                    <td style={{ padding: '9px 10px', color: 'var(--text-muted)' }}>
                      {s.bputPercentage ? `${Number(s.bputPercentage).toFixed(1)}%` : '—'}
                    </td>
                    <td style={{ padding: '9px 10px', textAlign: 'center' }}>
                      {(Number(s.backlogs ?? s.backlog) || 0) > 0
                        ? <span style={{ color: '#e11d48', fontWeight: 800 }}>{s.backlogs ?? s.backlog}</span>
                        : <span style={{ color: '#10b981', fontWeight: 700 }}>✓</span>}
                    </td>
                    <td style={{ padding: '9px 10px', textAlign: 'center' }}>
                      {hasStudentResearchPaper(s) ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '2px 7px',
                          borderRadius: '3px',
                          fontSize: '10px',
                          fontWeight: 800,
                          background: 'rgba(2, 132, 199, 0.12)',
                          color: '#0284c7',
                          border: '1px solid rgba(2, 132, 199, 0.3)',
                          whiteSpace: 'nowrap',
                        }} title={s.researchPublication || 'Research Paper Published'}>
                          Published
                        </span>
                      ) : (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: '9px 10px' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: '10px', fontSize: '10.5px', fontWeight: 700,
                        background: placed ? 'rgba(16,185,129,0.12)' : (s.placementStatus || s.status) === 'Opted Out' ? 'rgba(245,158,11,0.12)' : (s.placementStatus || s.status) === 'Higher Studies' ? 'rgba(139,92,246,0.12)' : 'rgba(225,29,72,0.10)',
                        color: placed ? '#059669' : (s.placementStatus || s.status) === 'Opted Out' ? '#b45309' : (s.placementStatus || s.status) === 'Higher Studies' ? '#7c3aed' : '#be123c',
                      }}>
                        {placed ? 'Placed' : (s.placementStatus || s.status || 'Unplaced')}
                      </span>
                    </td>
                    <td style={{ padding: '9px 10px', fontWeight: 800, color: '#10b981' }}>
                      {(s.offeredCTC ?? s.pkg) ? Number(s.offeredCTC ?? s.pkg).toFixed(1) : '—'}
                    </td>
                  </tr>
                );
              })}
              {sortedStudents.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '13px' }}>
                    No students match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {sortedStudents.length > 25 && (
            <div style={{ textAlign: 'center', padding: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
              Showing 25 of {sortedStudents.length} &nbsp;·&nbsp;{' '}
              <span onClick={() => navigate('/students')} style={{ color: 'var(--konark-red)', fontWeight: 700, cursor: 'pointer' }}>
                View All →
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

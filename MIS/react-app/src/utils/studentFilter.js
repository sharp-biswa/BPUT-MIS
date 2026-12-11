/**
 * Shared Global Student Filtering Engine
 * Consistent across: Dashboard, Student Tables, Drilldown/Search, and Broadcast Hub.
 */

export const INITIAL_STUDENT_FILTERS = {
  course: '',          // '', 'B.Tech', 'M.Tech'
  academicYear: '',    // '', '1', '2', '3', '4'
  researchPaper: 'All',// 'All', 'Yes', 'No'
  minCgpa: '',
  maxCgpa: '',
  search: '',
};

export function getAvailableAcademicYears(course) {
  const cStr = course ? String(course).toLowerCase() : '';
  const isMTech = cStr.includes('m.tech') || cStr.includes('mtech');
  if (isMTech) {
    return [
      { value: '1', label: '1st Year' },
      { value: '2', label: '2nd Year' },
    ];
  }
  const isExit = cStr.includes('exit');
  const isDual = cStr.includes('dual') && !isExit;
  if (isDual) {
    return [
      { value: '1', label: '1st Year' },
      { value: '2', label: '2nd Year' },
      { value: '3', label: '3rd Year' },
      { value: '4', label: '4th Year' },
      { value: '5', label: '5th Year (Dual Degree)' },
    ];
  }
  return [
    { value: '1', label: '1st Year' },
    { value: '2', label: '2nd Year' },
    { value: '3', label: '3rd Year' },
    { value: '4', label: '4th Year' },
  ];
}

export function filterStudentsList(students, filters, userDeptBranch = null) {
  if (!Array.isArray(students)) return [];
  const {
    course = '',
    academicYear = '',
    researchPaper = 'All',
    minCgpa = '',
    maxCgpa = '',
    search = '',
  } = filters || {};

  return students.filter(s => {
    // 1. Department isolation for HOD / Sub Admin
    if (userDeptBranch && s.branch) {
      if (s.branch.toUpperCase() !== userDeptBranch.toUpperCase()) return false;
    }

    // 2. Course: B.Tech / M.Tech / Dual
    if (course) {
      const sDeg = String(s.degree || '').toLowerCase();
      const fDeg = String(course).toLowerCase();
      if (fDeg.includes('mtech')) {
        if (!sDeg.includes('mtech') && !sDeg.includes('dual')) return false;
      } else if (fDeg.includes('btech')) {
        if (!sDeg.includes('btech')) return false;
      } else if (sDeg !== fDeg) {
        return false;
      }
    }

    // 3. Academic Year: 1, 2, 3, 4
    if (academicYear) {
      if (Number(s.academicYear) !== Number(academicYear)) return false;
    }

    // 4. Research Paper Published: Yes / No / All
    if (researchPaper === 'Yes') {
      if (!s.researchPaper) return false;
    } else if (researchPaper === 'No') {
      if (s.researchPaper) return false;
    }

    // 5. CGPA Range (Min / Max)
    const sCgpa = Number(s.cgpa) || 0;
    if (minCgpa !== '' && !isNaN(Number(minCgpa))) {
      if (sCgpa < Number(minCgpa)) return false;
    }
    if (maxCgpa !== '' && !isNaN(Number(maxCgpa))) {
      if (sCgpa > Number(maxCgpa)) return false;
    }

    // 6. Search Query
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      const matchName = String(s.name || '').toLowerCase().includes(q);
      const matchReg = String(s.regno || '').toLowerCase().includes(q);
      const matchEmail = String(s.email || '').toLowerCase().includes(q);
      if (!matchName && !matchReg && !matchEmail) return false;
    }

    return true;
  });
}

/**
 * Canonical Institutional Placement Verification Helper
 * Correctly distinguishes placed students from unplaced/pending candidates.
 */
export function isStudentPlaced(s) {
  if (!s) return false;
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


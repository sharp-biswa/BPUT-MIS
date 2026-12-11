import {
  INITIAL_STUDENTS,
  INITIAL_INTERNSHIPS,
  INITIAL_DRIVES,
  INITIAL_TRAINING,
  INITIAL_MESSAGES,
} from './seedData';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getToken() {
  return sessionStorage.getItem('apexNexusToken') || localStorage.getItem('apexNexusToken');
}

export function setToken(token) {
  if (token) {
    sessionStorage.setItem('apexNexusToken', token);
    localStorage.removeItem('apexNexusToken');
  } else {
    sessionStorage.removeItem('apexNexusToken');
    localStorage.removeItem('apexNexusToken');
  }
}

export function getCurrentUser() {
  try {
    const raw = sessionStorage.getItem('apexNexusUser') || localStorage.getItem('apexNexusUser');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCurrentUser(user) {
  if (user) {
    sessionStorage.setItem('apexNexusUser', JSON.stringify(user));
    localStorage.removeItem('apexNexusUser');
  } else {
    sessionStorage.removeItem('apexNexusUser');
    localStorage.removeItem('apexNexusUser');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (token && res.status === 401 && path !== '/auth/login') {
      window.dispatchEvent(
        new CustomEvent('mis:session-expired', {
          detail: {
            reason: data.code === 'INACTIVITY_TIMEOUT' ? 'inactivity' : 'unauthorized',
            message: data.error || 'Session expired. Please log in again.',
          },
        })
      );
    }
    throw new Error(data.error || data.message || `Request failed with status ${res.status}`);
  }

  return data;
}

/* ═══════════════════════════════════════════════════
   MAPPING FUNCTIONS: Frontend <-> Backend Schema
   ═══════════════════════════════════════════════════ */
export function toBackendStudent(s) {
  const parseNumOrNull = (v) => {
    if (v === null || v === undefined || v === '' || v === 'NA' || v === 'na' || v === 'N/A') return null;
    const n = Number(v);
    return isNaN(n) ? null : n;
  };

  const parseStrOrNull = (v) => {
    if (v === null || v === undefined) return null;
    const str = String(v).trim();
    return str === '' || str === 'NA' || str === 'na' || str === 'N/A' ? null : str;
  };

  const payload = {};
  if (s.name !== undefined) payload.name = s.name;
  if (s.regno !== undefined || s.regNo !== undefined) payload.regNo = s.regno || s.regNo;
  if (s.branch !== undefined) payload.branch = s.branch;
  if (s.degree !== undefined) payload.degree = s.degree || 'B.Tech';
  if (s.academicYear !== undefined) {
    let yr = Number(s.academicYear);
    const isMTech = String(s.degree || '').toLowerCase().includes('m.tech') || String(s.degree || '').toLowerCase().includes('mtech');
    if (isMTech && yr > 2) yr = 2;
    payload.academicYear = yr;
  }
  if (s.researchPaper !== undefined) payload.researchPaper = Boolean(s.researchPaper);
  if (s.whatsappOptIn !== undefined) payload.whatsappOptIn = s.whatsappOptIn !== false;
  if (s.passYear !== undefined || s.batch !== undefined) payload.batch = Number(s.passYear || s.batch);
  if (s.dob !== undefined) payload.dob = parseStrOrNull(s.dob);
  if (s.mobile !== undefined) payload.mobile = s.mobile || '';
  if (s.email !== undefined) payload.email = s.email;
  if (s.tenth !== undefined || s.tenthPercent !== undefined) payload.tenthPercent = parseNumOrNull(s.tenth ?? s.tenthPercent);
  if (s.twelfth !== undefined || s.twelfthPercent !== undefined) payload.twelfthPercent = parseNumOrNull(s.twelfth ?? s.twelfthPercent);
  if (s.diploma !== undefined || s.diplomaPercent !== undefined) payload.diplomaPercent = parseNumOrNull(s.diploma ?? s.diplomaPercent);
  if (s.cgpa !== undefined) {
    const rawCgpa = parseNumOrNull(s.cgpa) || 0;
    payload.cgpa = rawCgpa;
    if (s.bputPercentage !== undefined) {
      payload.bputPercentage = parseNumOrNull(s.bputPercentage);
    } else {
      payload.bputPercentage = rawCgpa > 0 ? Math.max(0, Math.round((rawCgpa - 0.5) * 1000) / 100) : null;
    }
  } else if (s.bputPercentage !== undefined) {
    payload.bputPercentage = parseNumOrNull(s.bputPercentage);
  }
  if (s.gap !== undefined || s.yearGap !== undefined) payload.yearGap = parseNumOrNull(s.gap ?? s.yearGap) || 0;
  if (s.backlog !== undefined || s.backlogs !== undefined) payload.backlogs = parseNumOrNull(s.backlog ?? s.backlogs) || 0;
  if (s.activeBacklogs !== undefined) payload.activeBacklogs = parseNumOrNull(s.activeBacklogs) || 0;
  if (s.historicalBacklogs !== undefined) payload.historicalBacklogs = parseNumOrNull(s.historicalBacklogs) || 0;
  if (s.status !== undefined) payload.status = s.status || 'Eligible';
  if (s.skills !== undefined) payload.skills = s.skills || '';
  if (s.trainingAttended !== undefined) payload.trainingAttended = s.trainingAttended || '';
  if (s.selection !== undefined || s.selectedCompany !== undefined) payload.selectedCompany = parseStrOrNull(s.selection ?? s.selectedCompany);
  if (s.pkg !== undefined || s.offeredCTC !== undefined) payload.offeredCTC = parseNumOrNull(s.pkg ?? s.offeredCTC) || 0;
  if (s.jobrole !== undefined || s.jobRole !== undefined) payload.jobRole = parseStrOrNull(s.jobrole ?? s.jobRole);
  if (s.pdate !== undefined || s.offerDate !== undefined) payload.offerDate = parseStrOrNull(s.pdate ?? s.offerDate);
  if (s.companiesApplied !== undefined) payload.companiesApplied = s.companiesApplied ? String(s.companiesApplied).trim() : '';
  if (s.pathway !== undefined) payload.pathway = s.pathway || '';
  if (s.gender !== undefined) payload.gender = s.gender || '';
  if (s.category !== undefined) payload.category = s.category || '';
  if (s.fatherName !== undefined) payload.fatherName = s.fatherName || '';
  if (s.sem1Sgpa !== undefined) payload.sem1Sgpa = parseStrOrNull(s.sem1Sgpa);
  if (s.sem2Sgpa !== undefined) payload.sem2Sgpa = parseStrOrNull(s.sem2Sgpa);
  if (s.sem3Sgpa !== undefined) payload.sem3Sgpa = parseStrOrNull(s.sem3Sgpa);
  if (s.sem4Sgpa !== undefined) payload.sem4Sgpa = parseStrOrNull(s.sem4Sgpa);
  if (s.sem5Sgpa !== undefined) payload.sem5Sgpa = parseStrOrNull(s.sem5Sgpa);
  if (s.sem6Sgpa !== undefined) payload.sem6Sgpa = parseStrOrNull(s.sem6Sgpa);
  if (s.sem7Sgpa !== undefined) payload.sem7Sgpa = parseStrOrNull(s.sem7Sgpa);
  if (s.sem8Sgpa !== undefined) payload.sem8Sgpa = parseStrOrNull(s.sem8Sgpa);
  if (s.sem9Sgpa !== undefined) payload.sem9Sgpa = parseStrOrNull(s.sem9Sgpa);
  if (s.sem10Sgpa !== undefined) payload.sem10Sgpa = parseStrOrNull(s.sem10Sgpa);
  if (s.graduationDate !== undefined) payload.graduationDate = parseStrOrNull(s.graduationDate);
  if (s.aictePgScholarship !== undefined) payload.aictePgScholarship = s.aictePgScholarship || '';
  if (s.educationPathway !== undefined) payload.educationPathway = s.educationPathway || '';
  if (s.degreeStatus !== undefined) payload.degreeStatus = s.degreeStatus || '';
  if (s.placementRiskStatus !== undefined) payload.placementRiskStatus = s.placementRiskStatus || '';
  if (s.ctcTier !== undefined) payload.ctcTier = s.ctcTier || '';
  if (s.baseFixedPay !== undefined) payload.baseFixedPay = parseNumOrNull(s.baseFixedPay);
  if (s.offerLetterReleased !== undefined) payload.offerLetterReleased = s.offerLetterReleased || '';
  if (s.hostOrganisation !== undefined) payload.hostOrganisation = s.hostOrganisation || '';
  if (s.facultyEvaluator !== undefined) payload.facultyEvaluator = s.facultyEvaluator || '';
  if (s.mentor !== undefined) payload.mentor = s.mentor || '';
  if (s.specialization !== undefined) payload.specialization = s.specialization || '';
  if (s.gateQualified !== undefined) payload.gateQualified = s.gateQualified || '';
  if (s.certifications !== undefined) payload.certifications = s.certifications || '';
  if (s.internshipsCompleted !== undefined) payload.internshipsCompleted = parseNumOrNull(s.internshipsCompleted) || 0;
  if (s.thesisTopic !== undefined) payload.thesisTopic = s.thesisTopic || '';
  if (s.researchPublication !== undefined) payload.researchPublication = s.researchPublication || '';
  if (s.remarks !== undefined) payload.remarks = s.remarks || '';

  return payload;
}

export function fromBackendStudent(row) {
  const tenthVal = row.tenthPercent != null ? Number(row.tenthPercent) : null;
  const twelfthVal = row.twelfthPercent != null ? Number(row.twelfthPercent) : null;
  const diplomaVal = row.diplomaPercent != null ? Number(row.diplomaPercent) : null;
  const cgpaVal = Number(row.cgpa) || 0;
  const bputPct = (row.bputPercentage != null && Number(row.bputPercentage) > 0)
    ? Number(row.bputPercentage) 
    : (cgpaVal > 0 ? Math.max(0, Math.round((cgpaVal - 0.5) * 1000) / 100) : null);

  const rawSt = String(row.status || '').trim();
  const rawStLower = rawSt.toLowerCase();
  const isExcluded =
    rawStLower === 'unplaced' ||
    rawStLower === 'not eligible' ||
    rawStLower === 'opted out' ||
    rawStLower === 'higher studies' ||
    rawStLower === 'on hold' ||
    rawStLower === 'result awaited';

  const placed = !isExcluded && (
    rawStLower === 'placed' ||
    rawStLower.includes('confirmed offer') ||
    (rawStLower.includes('placed') && !rawStLower.includes('unplaced')) ||
    (row.selectedCompany && String(row.selectedCompany).trim().length > 0) ||
    (Number(row.offeredCTC) || 0) > 0
  );

  return {
    id: row.id,
    name: row.name,
    regNo: row.regNo,
    regno: row.regNo,
    branch: row.branch,
    degree: row.degree || 'B.Tech',
    academicYear: (() => {
      const isMTech = String(row.degree || '').toLowerCase().includes('m.tech') || String(row.degree || '').toLowerCase().includes('mtech');
      let yr = Number(row.academicYear);
      if (isMTech) {
        if (!yr || yr > 2) {
          yr = Number(row.batch) === 2026 ? 2 : 1;
        }
        return yr;
      }
      return yr || 4;
    })(),
    researchPaper: Boolean(row.researchPaper),
    whatsappOptIn: row.whatsappOptIn !== false,
    batch: row.batch,
    passYear: row.batch,
    dob: row.dob ? String(row.dob).split('T')[0] : '',
    mobile: row.mobile || '',
    email: row.email,
    tenth: tenthVal,
    twelfth: twelfthVal,
    diploma: diplomaVal,
    cgpa: cgpaVal,
    bputPercentage: bputPct,
    gap: Number(row.yearGap) || 0,
    backlog: Number(row.backlogs) || 0,
    backlogs: Number(row.backlogs) || 0,
    activeBacklogs: Number(row.activeBacklogs ?? row.backlogs) || 0,
    historicalBacklogs: Number(row.historicalBacklogs) || 0,
    status: placed ? 'Placed' : (row.status || 'Eligible'),
    placementStatus: placed ? 'Placed' : (row.status || 'Eligible'),
    detailedStatus: row.status || 'Eligible',
    skills: row.skills || '',
    trainingAttended: row.trainingAttended || '',
    selection: row.selectedCompany || '',
    selectedCompany: row.selectedCompany || '',
    pkg: Number(row.offeredCTC) || 0,
    offeredCTC: Number(row.offeredCTC) || 0,
    pdate: row.offerDate ? String(row.offerDate).split('T')[0] : '',
    offerDate: row.offerDate ? String(row.offerDate).split('T')[0] : '',
    jobrole: row.jobRole || '',
    jobRole: row.jobRole || '',
    companiesApplied: row.companiesApplied ? String(row.companiesApplied).trim() : '',
    pathway: row.pathway || '',
    gender: row.gender || '',
    category: row.category || '',
    fatherName: row.fatherName || '',
    sem1Sgpa: row.sem1Sgpa || '',
    sem2Sgpa: row.sem2Sgpa || '',
    sem3Sgpa: row.sem3Sgpa || '',
    sem4Sgpa: row.sem4Sgpa || '',
    sem5Sgpa: row.sem5Sgpa || '',
    sem6Sgpa: row.sem6Sgpa || '',
    sem7Sgpa: row.sem7Sgpa || '',
    sem8Sgpa: row.sem8Sgpa || '',
    sem9Sgpa: row.sem9Sgpa || '',
    sem10Sgpa: row.sem10Sgpa || '',
    graduationDate: row.graduationDate ? String(row.graduationDate).split('T')[0] : '',
    aictePgScholarship: row.aictePgScholarship || '',
    educationPathway: row.educationPathway || row.pathway || '',
    degreeStatus: row.degreeStatus || '',
    placementRiskStatus: row.placementRiskStatus || '',
    ctcTier: row.ctcTier || '',
    baseFixedPay: row.baseFixedPay != null ? Number(row.baseFixedPay) : 0,
    offerLetterReleased: row.offerLetterReleased || '',
    hostOrganisation: row.hostOrganisation || '',
    facultyEvaluator: row.facultyEvaluator || row.mentor || '',
    mentor: row.mentor || row.facultyEvaluator || '',
    specialization: row.specialization || '',
    gateQualified: row.gateQualified || '',
    certifications: row.certifications || '',
    internshipsCompleted: Number(row.internshipsCompleted) || 0,
    thesisTopic: row.thesisTopic || '',
    researchPublication: row.researchPublication || '',
    remarks: row.remarks || '',
  };
}

export function toBackendInternship(i) {
  return {
    studentName: i.name,
    regNo: i.regno,
    branch: i.branch,
    company: i.company,
    startDate: i.start || null,
    endDate: i.end || null,
    type: i.type,
    stipend: Number(i.stipend) || 0,
    status: i.status || 'Active',
    role: i.role || 'Intern',
    mentor: i.mentor || '',
  };
}

export function fromBackendInternship(row) {
  return {
    id: row.id,
    name: row.studentName,
    regno: row.regNo,
    branch: row.branch,
    company: row.company,
    start: row.startDate ? String(row.startDate).split('T')[0] : '',
    end: row.endDate ? String(row.endDate).split('T')[0] : '',
    type: row.type || 'Unpaid',
    stipend: Number(row.stipend) || 0,
    status: row.status || 'Active',
    role: row.role || 'Intern',
    mentor: row.mentor || '',
  };
}

export function toBackendDrive(d) {
  return {
    company: d.company,
    driveDate: d.date,
    ctc: String(d.pkg),
    mode: d.mode,
    eligibleBranches: d.branches,
    minCgpa: String(d.cgpa),
    status: d.status || 'Upcoming',
    notes: d.notes || '',
  };
}

export function fromBackendDrive(row) {
  return {
    id: row.id,
    company: row.company,
    date: row.driveDate ? String(row.driveDate).split('T')[0] : '',
    pkg: row.ctc,
    mode: row.mode,
    branches: row.eligibleBranches,
    cgpa: row.minCgpa,
    status: row.status || 'Upcoming',
    notes: row.notes || '',
  };
}

export function toBackendTraining(t) {
  return {
    name: t.name,
    trainer: t.trainer,
    startDate: t.start || null,
    endDate: t.end || null,
    enrolled: Number(t.enrolled) || 0,
    completed: Number(t.completed) || 0,
    eligibleBranches: t.branches,
    mode: t.mode,
  };
}

export function fromBackendTraining(row) {
  return {
    id: row.id,
    name: row.name,
    trainer: row.trainer,
    start: row.startDate ? String(row.startDate).split('T')[0] : '',
    end: row.endDate ? String(row.endDate).split('T')[0] : '',
    enrolled: Number(row.enrolled) || 0,
    completed: Number(row.completed) || 0,
    branches: row.eligibleBranches,
    mode: row.mode,
  };
}

/* ═══════════════════════════════════════════════════
   LOCAL CACHE HELPERS (Fallback when offline/no DB)
   ═══════════════════════════════════════════════════ */
function getCached(key, initial) {
  try {
    const raw = localStorage.getItem(`bputMis_${key}`);
    return raw ? JSON.parse(raw) : initial;
  } catch {
    return initial;
  }
}

function setCached(key, val) {
  try {
    localStorage.setItem(`bputMis_${key}`, JSON.stringify(val));
  } catch (e) {
    console.error(e);
  }
}

/* ═══════════════════════════════════════════════════
   AUTH API
   ═══════════════════════════════════════════════════ */
export const AuthAPI = {
  login: async (email, password) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setToken(data.token);
      setCurrentUser(data.user);
      return data.user;
    } catch (err) {
      // If 502/Network error occurred, fallback to local institutional session for admin
      if (
        (err.message.includes('502') || err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) &&
        email.toLowerCase() === 'admin@mis.com' &&
        password === 'Admin@123'
      ) {
        console.warn('[AuthAPI] Backend 502 fallback: granting local admin session.');
        const fallbackUser = {
          id: 1,
          name: 'Main Administrator',
          email: 'admin@mis.com',
          role: 'Main Admin',
          department: 'Academic Registry & T&P',
        };
        const mockToken = 'fallback-admin-session-token-' + Date.now();
        setToken(mockToken);
        setCurrentUser(fallbackUser);
        return fallbackUser;
      }
      throw err;
    }
  },

  registerSubAdmin: async (payload) => {
    return await apiRequest('/auth/register-subadmin', {
      method: 'POST',
      body: payload,
    });
  },

  getSubAdmins: async () => {
    try {
      return await apiRequest('/auth/subadmins');
    } catch (e) {
      console.warn('[AuthAPI] getSubAdmins fallback:', e.message);
      return [];
    }
  },

  updateSubAdminStatus: async (id, status) => {
    return await apiRequest(`/auth/subadmins/${id}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },

  updateSubAdmin: async (id, data) => {
    return await apiRequest(`/auth/subadmins/${id}`, {
      method: 'PUT',
      body: data,
    });
  },

  deleteSubAdmin: async (id) => {
    return await apiRequest(`/auth/subadmins/${id}`, {
      method: 'DELETE',
    });
  },

  requestPasswordResetOtp: async (identifier, channel = 'sms') => {
    return await apiRequest('/auth/forgot-password/request-otp', {
      method: 'POST',
      body: { identifier, channel },
    });
  },

  verifyPasswordResetOtp: async (identifier, otp) => {
    return await apiRequest('/auth/forgot-password/verify-otp', {
      method: 'POST',
      body: { identifier, otp },
    });
  },

  resetPassword: async (resetToken, newPassword) => {
    return await apiRequest('/auth/forgot-password/reset-password', {
      method: 'POST',
      body: { resetToken, newPassword },
    });
  },

  logout: async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // safe ignore network issues on logout
    }
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem('mis_last_active');
    localStorage.removeItem('apexNexusUser');
    localStorage.removeItem('apexNexusToken');
  },
};

/* ═══════════════════════════════════════════════════
   STUDENTS API
   ═══════════════════════════════════════════════════ */
export const StudentsAPI = {
  getAll: async () => {
    try {
      const rows = await apiRequest('/students');
      if (Array.isArray(rows)) {
        const mapped = rows.map(fromBackendStudent);
        setCached('students', mapped);
        return mapped;
      }
    } catch (e) {
      console.warn('[StudentsAPI] API call failed, using local cache:', e.message);
    }
    return getCached('students', []);
  },

  create: async (student) => {
    try {
      const res = await apiRequest('/students', {
        method: 'POST',
        body: toBackendStudent(student),
      });
      const created = fromBackendStudent(res);
      const list = getCached('students', INITIAL_STUDENTS);
      setCached('students', [created, ...list]);
      return created;
    } catch (e) {
      console.warn('[StudentsAPI] Fallback local creation:', e.message);
      const localItem = { ...student, id: Date.now() };
      const list = getCached('students', INITIAL_STUDENTS);
      setCached('students', [localItem, ...list]);
      return localItem;
    }
  },

  update: async (id, student) => {
    try {
      const res = await apiRequest(`/students/${id}`, {
        method: 'PUT',
        body: toBackendStudent(student),
      });
      const updated = fromBackendStudent(res);
      const list = getCached('students', INITIAL_STUDENTS).map(s => (s.id === id ? updated : s));
      setCached('students', list);
      return updated;
    } catch (e) {
      console.warn('[StudentsAPI] Fallback local update:', e.message);
      const localItem = { ...student, id };
      const list = getCached('students', INITIAL_STUDENTS).map(s => (s.id === id ? localItem : s));
      setCached('students', list);
      return localItem;
    }
  },

  remove: async (id) => {
    try {
      await apiRequest(`/students/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('[StudentsAPI] Fallback local delete:', e.message);
    }
    const list = getCached('students', INITIAL_STUDENTS).filter(s => s.id !== id);
    setCached('students', list);
    return { success: true };
  },

  bulkCreate: async (studentsList) => {
    try {
      const payload = studentsList.map(toBackendStudent);
      const res = await apiRequest('/students/bulk', {
        method: 'POST',
        body: payload,
      });
      const inserted = (res.students || []).map(fromBackendStudent);
      const current = getCached('students', INITIAL_STUDENTS);
      setCached('students', [...inserted, ...current]);
      return inserted;
    } catch (e) {
      console.warn('[StudentsAPI] Fallback local bulk insert:', e.message);
      const fallbackList = studentsList.map((s, idx) => ({ ...s, id: Date.now() + idx }));
      const current = getCached('students', INITIAL_STUDENTS);
      setCached('students', [...fallbackList, ...current]);
      return fallbackList;
    }
  },

  applyOpportunity: async (data) => {
    return await apiRequest('/students/apply-opportunity', {
      method: 'POST',
      body: data,
    });
  },
};

/* ═══════════════════════════════════════════════════
   INTERNSHIPS API
   ═══════════════════════════════════════════════════ */
export const InternshipsAPI = {
  getActive: async () => {
    try {
      const rows = await apiRequest('/internships/active');
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[InternshipsAPI] getActive failed, using local filter:', e.message);
    }
    const all = getCached('internships', INITIAL_INTERNSHIPS);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return all.filter(i => {
      if (i.status && i.status !== 'Active') return false;
      if (i.applicationDeadline && new Date(i.applicationDeadline) < today) return false;
      return true;
    });
  },

  getAll: async () => {
    try {
      const rows = await apiRequest('/internships');
      if (Array.isArray(rows)) {
        const mapped = rows.map(fromBackendInternship);
        setCached('internships', mapped);
        return mapped;
      }
    } catch (e) {
      console.warn('[InternshipsAPI] API failed, using cache:', e.message);
    }
    return getCached('internships', []);
  },

  create: async (item) => {
    try {
      const res = await apiRequest('/internships', {
        method: 'POST',
        body: toBackendInternship(item),
      });
      const created = fromBackendInternship(res);
      const list = getCached('internships', []);
      setCached('internships', [created, ...list]);
      return created;
    } catch (e) {
      const localItem = { ...item, id: Date.now() };
      const list = getCached('internships', []);
      setCached('internships', [localItem, ...list]);
      return localItem;
    }
  },

  update: async (id, item) => {
    try {
      const res = await apiRequest(`/internships/${id}`, {
        method: 'PUT',
        body: toBackendInternship(item),
      });
      const updated = fromBackendInternship(res);
      const list = getCached('internships', []).map(i => (i.id === id ? updated : i));
      setCached('internships', list);
      return updated;
    } catch (e) {
      const localItem = { ...item, id };
      const list = getCached('internships', []).map(i => (i.id === id ? localItem : i));
      setCached('internships', list);
      return localItem;
    }
  },

  remove: async (id) => {
    try {
      await apiRequest(`/internships/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('[InternshipsAPI] Local delete fallback:', e.message);
    }
    const list = getCached('internships', []).filter(i => i.id !== id);
    setCached('internships', list);
    return { success: true };
  },
};

/* ═══════════════════════════════════════════════════
   DRIVES API
   ═══════════════════════════════════════════════════ */
export const DrivesAPI = {
  getActive: async () => {
    try {
      const rows = await apiRequest('/drives/active');
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[DrivesAPI] getActive failed, using local filter:', e.message);
    }
    const all = getCached('drives', []);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return all.filter(d => {
      if (d.status && d.status !== 'Active' && d.status !== 'Upcoming') return false;
      const cutoff = d.applicationDeadline || d.driveDate || d.date;
      if (cutoff && new Date(cutoff) < today) return false;
      return true;
    });
  },

  getAll: async () => {
    try {
      const rows = await apiRequest('/drives');
      if (Array.isArray(rows)) {
        const mapped = rows.map(fromBackendDrive);
        setCached('drives', mapped);
        return mapped;
      }
    } catch (e) {
      console.warn('[DrivesAPI] API failed, using cache:', e.message);
    }
    return getCached('drives', []);
  },

  create: async (item) => {
    try {
      const res = await apiRequest('/drives', {
        method: 'POST',
        body: toBackendDrive(item),
      });
      const created = fromBackendDrive(res);
      const list = getCached('drives', []);
      setCached('drives', [created, ...list]);
      return created;
    } catch (e) {
      const localItem = { ...item, id: Date.now() };
      const list = getCached('drives', []);
      setCached('drives', [localItem, ...list]);
      return localItem;
    }
  },

  update: async (id, item) => {
    try {
      const res = await apiRequest(`/drives/${id}`, {
        method: 'PUT',
        body: toBackendDrive(item),
      });
      const updated = fromBackendDrive(res);
      const list = getCached('drives', []).map(d => (d.id === id ? updated : d));
      setCached('drives', list);
      return updated;
    } catch (e) {
      const localItem = { ...item, id };
      const list = getCached('drives', []).map(d => (d.id === id ? localItem : d));
      setCached('drives', list);
      return localItem;
    }
  },

  remove: async (id) => {
    try {
      await apiRequest(`/drives/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('[DrivesAPI] Local delete fallback:', e.message);
    }
    const list = getCached('drives', []).filter(d => d.id !== id);
    setCached('drives', list);
    return { success: true };
  },
};

/* ═══════════════════════════════════════════════════
   TRAINING API
   ═══════════════════════════════════════════════════ */
export const TrainingAPI = {
  getAll: async () => {
    try {
      const rows = await apiRequest('/training');
      if (Array.isArray(rows)) {
        const mapped = rows.map(fromBackendTraining);
        setCached('training', mapped);
        return mapped;
      }
    } catch (e) {
      console.warn('[TrainingAPI] API failed, using cache:', e.message);
    }
    return getCached('training', []);
  },

  create: async (item) => {
    try {
      const res = await apiRequest('/training', {
        method: 'POST',
        body: toBackendTraining(item),
      });
      const created = fromBackendTraining(res);
      const list = getCached('training', INITIAL_TRAINING);
      setCached('training', [created, ...list]);
      return created;
    } catch (e) {
      const localItem = { ...item, id: Date.now() };
      const list = getCached('training', INITIAL_TRAINING);
      setCached('training', [localItem, ...list]);
      return localItem;
    }
  },

  update: async (id, item) => {
    try {
      const res = await apiRequest(`/training/${id}`, {
        method: 'PUT',
        body: toBackendTraining(item),
      });
      const updated = fromBackendTraining(res);
      const list = getCached('training', INITIAL_TRAINING).map(t => (t.id === id ? updated : t));
      setCached('training', list);
      return updated;
    } catch (e) {
      const localItem = { ...item, id };
      const list = getCached('training', INITIAL_TRAINING).map(t => (t.id === id ? localItem : t));
      setCached('training', list);
      return localItem;
    }
  },

  remove: async (id) => {
    try {
      await apiRequest(`/training/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('[TrainingAPI] Local delete fallback:', e.message);
    }
    const list = getCached('training', INITIAL_TRAINING).filter(t => t.id !== id);
    setCached('training', list);
    return { success: true };
  },
};

/* ═══════════════════════════════════════════════════
   MESSAGES API
   ═══════════════════════════════════════════════════ */
export const MessagesAPI = {
  send: async (payload) => {
    return await apiRequest('/messages/send', { method: 'POST', body: payload });
  },

  getHistory: async () => {
    try {
      const rows = await apiRequest('/messages');
      if (Array.isArray(rows)) {
        return rows.map(r => ({
          id: r.id,
          date: (r.createdAt || '').split('T')[0],
          channel: r.channel === 'email' ? 'Email' : 'WhatsApp',
          subject: r.subject || '(No Subject)',
          body: r.body || '',
          count: r.recipientCount || 0,
          status: r.status || 'Pending',
          senderName: r.senderName || 'Main Admin',
          senderRole: r.senderRole || 'Main Admin',
          rejectionReason: r.rejectionReason,
          reviewedBy: r.reviewedBy,
          reviewedAt: r.reviewedAt,
          successCount: r.successCount,
          failCount: r.failCount,
          recipients: r.recipients,
        }));
      }
    } catch (e) {
      console.warn('[MessagesAPI] API failed:', e.message);
    }
    return [];
  },

  approve: async (id) => {
    return await apiRequest(`/messages/${id}/approve`, { method: 'PATCH' });
  },

  reject: async (id, reason) => {
    return await apiRequest(`/messages/${id}/reject`, {
      method: 'PATCH',
      body: { reason },
    });
  },
};

/* ═══════════════════════════════════════════════════
   COMPANIES API
   ═══════════════════════════════════════════════════ */
export const CompaniesAPI = {
  register: async (data) => {
    return await apiRequest('/companies/register', {
      method: 'POST',
      body: data,
    });
  },

  getAll: async () => {
    try {
      const rows = await apiRequest('/companies');
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[CompaniesAPI] getAll failed:', e.message);
    }
    return getCached('companies', []);
  },

  getApproved: async () => {
    try {
      const rows = await apiRequest('/companies/approved');
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[CompaniesAPI] getApproved failed:', e.message);
    }
    const all = getCached('companies', []);
    return all.filter(c => c.status === 'Approved');
  },

  updateStatus: async (id, status) => {
    return await apiRequest(`/companies/${id}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },

  update: async (id, data) => {
    return await apiRequest(`/companies/${id}`, {
      method: 'PUT',
      body: data,
    });
  },

  remove: async (id) => {
    return await apiRequest(`/companies/${id}`, {
      method: 'DELETE',
    });
  },
};

/* ═══════════════════════════════════════════════════
   AUDIT LOGS API
   ═══════════════════════════════════════════════════ */
export const AuditAPI = {
  getAll: async () => {
    try {
      const rows = await apiRequest('/audit-logs');
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[AuditAPI] getAll failed:', e.message);
    }
    return getCached('auditLogs', []);
  },

  log: async (data) => {
    try {
      return await apiRequest('/audit-logs/log', {
        method: 'POST',
        body: data,
      });
    } catch (e) {
      console.warn('[AuditAPI] log failed:', e.message);
    }
  },
};

/* ═══════════════════════════════════════════════════
   SYSTEM / CACHE API
   ═══════════════════════════════════════════════════ */
export const SystemAPI = {
  clearCache: async (confirmation = 'CONFIRM_CACHE_CLEAR') => {
    return await apiRequest('/system/clear-cache', {
      method: 'POST',
      body: { confirmation },
    });
  },
};

/* ═══════════════════════════════════════════════════
   CIRCULARS API
   ═══════════════════════════════════════════════════ */
export const CircularsAPI = {
  getActive: async () => {
    try {
      const rows = await apiRequest('/circulars/active');
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[CircularsAPI] getActive failed, using cache:', e.message);
    }
    const all = getCached('circulars', []);
    
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    return all.filter(c => {
      if (c.status !== 'Active') return false;
      if (c.date && new Date(c.date) < oneYearAgo) return false;
      return true;
    });
  },

  getAll: async () => {
    try {
      const rows = await apiRequest('/circulars');
      if (Array.isArray(rows)) {
        setCached('circulars', rows);
        return rows;
      }
    } catch (e) {
      console.warn('[CircularsAPI] API failed, using cache:', e.message);
    }
    return getCached('circulars', []);
  },

  create: async (item) => {
    try {
      const res = await apiRequest('/circulars', {
        method: 'POST',
        body: item,
      });
      const list = getCached('circulars', []);
      setCached('circulars', [res, ...list]);
      return res;
    } catch (e) {
      const localItem = { ...item, id: Date.now() };
      const list = getCached('circulars', []);
      setCached('circulars', [localItem, ...list]);
      return localItem;
    }
  },

  update: async (id, item) => {
    try {
      const res = await apiRequest(`/circulars/${id}`, {
        method: 'PUT',
        body: item,
      });
      const list = getCached('circulars', []).map(c => (c.id === id ? res : c));
      setCached('circulars', list);
      return res;
    } catch (e) {
      const localItem = { ...item, id };
      const list = getCached('circulars', []).map(c => (c.id === id ? localItem : c));
      setCached('circulars', list);
      return localItem;
    }
  },

  remove: async (id) => {
    try {
      await apiRequest(`/circulars/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('[CircularsAPI] Local delete fallback:', e.message);
    }
    const list = getCached('circulars', []).filter(c => c.id !== id);
    setCached('circulars', list);
    return { success: true };
  },
};

/* ═══════════════════════════════════════════════════
   COHORTS API (Placement Lifecycle Management)
   ═══════════════════════════════════════════════════ */
export const CohortsAPI = {
  getAll: async () => {
    try {
      const rows = await apiRequest('/cohorts');
      if (Array.isArray(rows)) {
        setCached('cohorts', rows);
        return rows;
      }
    } catch (e) {
      console.warn('[CohortsAPI] API failed, using cache:', e.message);
    }
    return getCached('cohorts', [
      {
        batchYear: 2027,
        cohortName: 'Class of 2027 (Pre-Final Year Active)',
        status: 'Active',
        placementStatus: 'In Progress (Active Season)',
        startDate: '2026-07-01',
        totalRegistered: 209,
      },
      {
        batchYear: 2026,
        cohortName: 'Class of 2026 (B.Tech & M.Tech)',
        status: 'Completed',
        placementStatus: 'Concluded & Archived',
        startDate: '2025-08-01',
        endDate: '2026-06-30',
        totalRegistered: 175,
      },
    ]);
  },

  startCohort: async (batchYear) => {
    return await apiRequest(`/cohorts/${batchYear}/start`, { method: 'POST' });
  },

  endCohort: async (batchYear) => {
    return await apiRequest(`/cohorts/${batchYear}/end`, { method: 'POST' });
  },

  update: async (batchYear, data) => {
    return await apiRequest(`/cohorts/${batchYear}`, {
      method: 'PUT',
      body: data,
    });
  },

  delete: async (batchYear) => {
    return await apiRequest(`/cohorts/${batchYear}`, {
      method: 'DELETE',
    });
  },
};


export const BrochureAPI = {
  getActive: async () => {
    try {
      const res = await fetch(`${API_BASE}/brochures/active`);
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('[BrochureAPI] getActive failed, using static fallback:', e.message);
    }
    return {
      title: 'CUPGS, BPUT, Odisha - Institutional Placement Brochure',
      fileName: 'CUPGS_Placement_Brochure.pdf',
      downloadUrl: '/data/brochures/CUPGS_Placement_Brochure.pdf',
      fileSize: 34576509,
      formattedSize: '32.97 MB',
      academicYear: '2026-2027',
    };
  },

  getAll: async () => {
    return await apiRequest('/brochures');
  },

  uploadBrochure: async (formData) => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/brochures/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Failed to upload placement brochure.');
    }
    return data;
  },

  activate: async (id) => {
    return await apiRequest(`/brochures/${id}/activate`, { method: 'PUT' });
  },

  archive: async (id) => {
    return await apiRequest(`/brochures/${id}/archive`, { method: 'PUT' });
  },

  update: async (id, data) => {
    return await apiRequest(`/brochures/${id}`, {
      method: 'PUT',
      body: data,
    });
  },

  delete: async (id) => {
    return await apiRequest(`/brochures/${id}`, { method: 'DELETE' });
  },

  getDownloadUrl: () => `${API_BASE}/brochures/download`,
  getDownloadUrlById: (id) => `${API_BASE}/brochures/${id}/download`,
};

/* ═══════════════════════════════════════════════════
   12. INTERNSHIP DRIVES API (Campus Hosted Internship Drives)
   ═══════════════════════════════════════════════════ */
export const InternshipDrivesAPI = {
  getActive: async () => {
    try {
      const rows = await apiRequest('/internship-drives/active');
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[InternshipDrivesAPI] getActive failed:', e.message);
    }
    return [];
  },

  getAll: async () => {
    try {
      const rows = await apiRequest('/internship-drives');
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[InternshipDrivesAPI] getAll failed:', e.message);
    }
    return [];
  },

  getOne: async (id) => {
    return await apiRequest(`/internship-drives/${id}`);
  },

  create: async (data) => {
    return await apiRequest('/internship-drives', {
      method: 'POST',
      body: data,
    });
  },

  update: async (id, data) => {
    return await apiRequest(`/internship-drives/${id}`, {
      method: 'PUT',
      body: data,
    });
  },

  remove: async (id) => {
    return await apiRequest(`/internship-drives/${id}`, {
      method: 'DELETE',
    });
  },

  apply: async (driveId, data) => {
    return await apiRequest(`/internship-drives/${driveId}/apply`, {
      method: 'POST',
      body: data,
    });
  },
};

/* ═══════════════════════════════════════════════════
   13. INTERNSHIP APPLICATIONS API (2-Tier HoD & Placement Approval)
   ═══════════════════════════════════════════════════ */
export const InternshipApplicationsAPI = {
  getAll: async (params = {}) => {
    const qs = new URLSearchParams();
    if (params.driveId) qs.append('driveId', params.driveId);
    if (params.department) qs.append('department', params.department);
    if (params.status) qs.append('status', params.status);
    const queryString = qs.toString() ? `?${qs.toString()}` : '';
    try {
      const rows = await apiRequest(`/internship-applications${queryString}`);
      if (Array.isArray(rows)) return rows;
    } catch (e) {
      console.warn('[InternshipApplicationsAPI] getAll failed:', e.message);
    }
    return [];
  },

  getStudentDossier: async (appId) => {
    return await apiRequest(`/internship-applications/${appId}/dossier`);
  },

  hodReview: async (appId, { action, remarks }) => {
    return await apiRequest(`/internship-applications/${appId}/hod-review`, {
      method: 'PATCH',
      body: { action, remarks },
    });
  },

  placementSanction: async (appId, { action, remarks, autoEnrollTracker }) => {
    return await apiRequest(`/internship-applications/${appId}/placement-sanction`, {
      method: 'PATCH',
      body: { action, remarks, autoEnrollTracker },
    });
  },
};




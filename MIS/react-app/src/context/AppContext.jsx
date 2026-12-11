import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AuthAPI,
  StudentsAPI,
  InternshipsAPI,
  DrivesAPI,
  TrainingAPI,
  MessagesAPI,
  CompaniesAPI,
  AuditAPI,
  SystemAPI,
  CircularsAPI,
  CohortsAPI,
  getCurrentUser,
  getToken,
} from '../services/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Theme management: defaults to 'light' for classical Konark #fffcf2 & #873731 palette
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('bputTheme') || localStorage.getItem('apexNexusTheme') || 'light';
  });

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('bputTheme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Auth State
  const [currentUser, setCurrentUser] = useState(() => {
    const t = getToken();
    const u = getCurrentUser();
    return t && u ? u : null;
  });
  const [token, setTokenState] = useState(() => getToken());

  const isMainAdmin = currentUser?.role === 'Main Admin' || (!currentUser?.role && currentUser !== null);
  const isSubAdmin = currentUser?.role === 'Sub Admin';

  // Layout State
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('apexNexusSidebarCollapsed') === 'true';
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('apexNexusSidebarCollapsed', String(next));
      return next;
    });
  };

  // Global Cohort / Batch Filter
  const [globalBatch, setGlobalBatch] = useState('');

  // Main Data Collections
  const [students, setStudents] = useState([]);
  const [internships, setInternships] = useState([]);
  const [drives, setDrives] = useState([]);
  const [trainingPrograms, setTrainingPrograms] = useState([]);
  const [messageLogs, setMessageLogs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [subAdmins, setSubAdmins] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [circulars, setCirculars] = useState([]);
  const [cohorts, setCohorts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Drilldown View Navigation Context
  const [drilldownMetric, setDrilldownMetric] = useState('total');
  const [drilldownBranch, setDrilldownBranch] = useState(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);

  // Toast System (Professional indicators, no unnecessary emojis)
  const [toast, setToast] = useState({
    show: false,
    message: '',
    icon: '✓',
    type: 'success',
  });

  const showToast = useCallback((message, icon = '✓', type = 'success') => {
    setToast({ show: true, message, icon, type });
    const timer = setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3800);
    return () => clearTimeout(timer);
  }, []);

  // Fetch all initial data
  const refreshAllData = useCallback(async () => {
    // Cohorts are publicly viewable
    try {
      const coh = await CohortsAPI.getAll();
      setCohorts(coh || []);
    } catch (e) {
      console.warn('[AppContext] Failed to load cohorts:', e);
    }

    const activeToken = getToken();
    if (!activeToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [stus, interns, drvs, trngs, msgs, circs] = await Promise.all([
        StudentsAPI.getAll(),
        InternshipsAPI.getAll(),
        DrivesAPI.getAll(),
        TrainingAPI.getAll(),
        MessagesAPI.getHistory(),
        CircularsAPI.getAll(),
      ]);
      setStudents(stus || []);
      setInternships(interns || []);
      setDrives(drvs || []);
      setTrainingPrograms(trngs || []);
      setMessageLogs(msgs || []);
      setCirculars(circs || []);

      // If Main Admin is logged in, fetch admin-exclusive collections
      const user = getCurrentUser();
      if (user && (user.role === 'Main Admin' || !user.role)) {
        const [comps, subs, logs] = await Promise.all([
          CompaniesAPI.getAll().catch(() => []),
          AuthAPI.getSubAdmins().catch(() => []),
          AuditAPI.getAll().catch(() => []),
        ]);
        setCompanies(comps || []);
        setSubAdmins(subs || []);
        setAuditLogs(logs || []);
      }
    } catch (err) {
      console.error('[AppContext] Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData]);

  const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

  const logout = useCallback(async (isTimeout = false, customMsg = '') => {
    await AuthAPI.logout();
    setCurrentUser(null);
    setTokenState(null);
    localStorage.setItem('mis_logout_event', String(Date.now()));
    if (isTimeout) {
      showToast(customMsg || 'Session expired due to 30 minutes of inactivity', '!', 'warning');
    } else {
      showToast('Session securely terminated', 'i', 'info');
    }
  }, [showToast]);

  // 30-Minute Inactivity Session Tracking & Cross-Tab Synchronization
  useEffect(() => {
    if (!currentUser || !token) return;

    if (!localStorage.getItem('mis_last_active')) {
      localStorage.setItem('mis_last_active', String(Date.now()));
    }

    let lastRecorded = Date.now();
    const handleUserInteraction = () => {
      const now = Date.now();
      // Throttle storage updates to once every 10 seconds
      if (now - lastRecorded > 10000) {
        lastRecorded = now;
        localStorage.setItem('mis_last_active', String(now));
      }
    };

    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(ev => window.addEventListener(ev, handleUserInteraction, { passive: true }));

    // Periodic check for inactivity timeout
    const interval = setInterval(() => {
      const storedLastActive = Number(localStorage.getItem('mis_last_active') || Date.now());
      if (Date.now() - storedLastActive >= INACTIVITY_TIMEOUT_MS) {
        logout(true, 'Your session has expired after 30 minutes of inactivity. Please log in again.');
      }
    }, 15000);

    // Cross-tab synchronization via storage event
    const handleStorageChange = (e) => {
      if (e.key === 'mis_logout_event') {
        setCurrentUser(null);
        setTokenState(null);
      }
    };
    window.addEventListener('storage', handleStorageChange);

    // Backend 401 session-expired event
    const handleSessionExpired = (e) => {
      if (getToken() || getCurrentUser()) {
        logout(true, e.detail?.message || 'Session expired. Please log in again.');
      }
    };
    window.addEventListener('mis:session-expired', handleSessionExpired);

    return () => {
      events.forEach(ev => window.removeEventListener(ev, handleUserInteraction));
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('mis:session-expired', handleSessionExpired);
    };
  }, [currentUser, token, logout]);

  // Auth actions
  const login = async (email, password) => {
    const user = await AuthAPI.login(email, password);
    setCurrentUser(user);
    setTokenState(getToken());
    localStorage.setItem('mis_last_active', String(Date.now()));
    showToast(`Welcome back, ${user.name || 'Administrator'}`, '✓', 'success');
    await refreshAllData();
    return user;
  };

  // Student CRUD
  const addStudent = async (studentData) => {
    const newStudent = await StudentsAPI.create(studentData);
    setStudents(prev => [newStudent, ...prev]);
    showToast(`Enrolled candidate: ${newStudent.name}`, '✓', 'success');
    return newStudent;
  };

  const updateStudent = async (id, studentData) => {
    const updated = await StudentsAPI.update(id, studentData);
    setStudents(prev => prev.map(s => (s.id === id ? updated : s)));
    showToast(`Updated dossier for: ${updated.name}`, '✓', 'success');
    return updated;
  };

  const deleteStudent = async (id) => {
    const target = students.find(s => s.id === id);
    await StudentsAPI.remove(id);
    setStudents(prev => prev.filter(s => s.id !== id));
    showToast(`Candidate record removed: ${target?.name || id}`, '✓', 'info');
  };

  const importStudentsBatch = async (newStudents) => {
    const inserted = await StudentsAPI.bulkCreate(newStudents);
    setStudents(prev => [...inserted, ...prev]);
    showToast(`Successfully imported ${inserted.length} candidate profiles!`, '✓', 'success');
    return inserted;
  };

  // Internship CRUD
  const addInternship = async (data) => {
    const created = await InternshipsAPI.create(data);
    setInternships(prev => [created, ...prev]);
    showToast(`Logged internship at ${created.company}`, '✓', 'success');
    return created;
  };

  const updateInternship = async (id, data) => {
    const updated = await InternshipsAPI.update(id, data);
    setInternships(prev => prev.map(i => (i.id === id ? updated : i)));
    showToast(`Updated internship for ${updated.name || updated.company}`, '✓', 'success');
    return updated;
  };

  const deleteInternship = async (id) => {
    await InternshipsAPI.remove(id);
    setInternships(prev => prev.filter(i => i.id !== id));
    showToast('Internship record removed', '✓', 'info');
  };

  // Drive CRUD
  const addDrive = async (data) => {
    const created = await DrivesAPI.create(data);
    setDrives(prev => [created, ...prev]);
    showToast(`Scheduled drive: ${created.company}`, '✓', 'success');
    return created;
  };

  const updateDrive = async (id, data) => {
    const updated = await DrivesAPI.update(id, data);
    setDrives(prev => prev.map(d => (d.id === id ? updated : d)));
    showToast(`Updated drive: ${updated.company}`, '✓', 'success');
    return updated;
  };

  const deleteDrive = async (id) => {
    await DrivesAPI.remove(id);
    setDrives(prev => prev.filter(d => d.id !== id));
    showToast('Drive removed', '✓', 'info');
  };

  // Training Program CRUD
  const addTraining = async (data) => {
    const created = await TrainingAPI.create(data);
    setTrainingPrograms(prev => [created, ...prev]);
    showToast(`Created training: ${created.name}`, '✓', 'success');
    return created;
  };

  const updateTraining = async (id, data) => {
    const updated = await TrainingAPI.update(id, data);
    setTrainingPrograms(prev => prev.map(t => (t.id === id ? updated : t)));
    showToast(`Updated training: ${updated.name}`, '✓', 'success');
    return updated;
  };

  const deleteTraining = async (id) => {
    await TrainingAPI.remove(id);
    setTrainingPrograms(prev => prev.filter(t => t.id !== id));
    showToast('Training module removed', '✓', 'info');
  };

  // Circulars CRUD
  const addCircular = async (data) => {
    const created = await CircularsAPI.create(data);
    setCirculars(prev => [created, ...prev]);
    showToast(`Published circular: ${created.title}`, '✓', 'success');
    return created;
  };

  const updateCircular = async (id, data) => {
    const updated = await CircularsAPI.update(id, data);
    setCirculars(prev => prev.map(c => (c.id === id ? updated : c)));
    showToast(`Updated circular: ${updated.title}`, '✓', 'success');
    return updated;
  };

  const deleteCircular = async (id) => {
    await CircularsAPI.remove(id);
    setCirculars(prev => prev.filter(c => c.id !== id));
    showToast('Circular removed', '✓', 'info');
  };

  // Company Management (Main Admin)
  const updateCompanyStatus = async (id, status) => {
    const res = await CompaniesAPI.updateStatus(id, status);
    setCompanies(prev => prev.map(c => (c.id === id ? { ...c, status } : c)));
    showToast(`Company status updated to ${status}`, '✓', 'success');
    return res;
  };

  const updateCompany = async (id, data) => {
    const res = await CompaniesAPI.update(id, data);
    setCompanies(prev => prev.map(c => (c.id === id ? { ...c, ...data } : c)));
    showToast('Company details updated', '✓', 'success');
    return res;
  };

  const deleteCompany = async (id) => {
    await CompaniesAPI.remove(id);
    setCompanies(prev => prev.filter(c => c.id !== id));
    showToast('Company registration removed', '✓', 'info');
  };

  // Sub Admin Management (Main Admin)
  const updateSubAdminStatus = async (id, status) => {
    const res = await AuthAPI.updateSubAdminStatus(id, status);
    setSubAdmins(prev => prev.map(u => (u.id === id ? { ...u, status } : u)));
    showToast(`Sub Admin status updated to ${status}`, '✓', 'success');
    return res;
  };

  const deleteSubAdmin = async (id) => {
    await AuthAPI.deleteSubAdmin(id);
    setSubAdmins(prev => prev.filter(u => u.id !== id));
    showToast('Sub Admin removed', '✓', 'info');
  };

  // Message Broadcast
  const broadcastMessage = async (payload) => {
    const res = await MessagesAPI.send(payload);
    const history = await MessagesAPI.getHistory();
    setMessageLogs(history);
    if (res?.status === 'Pending') {
      showToast('Broadcast request submitted for Main Admin authorization', '✓', 'info');
    } else {
      showToast(
        `Dispatched broadcast to ${payload.recipientCount || 'selected'} recipients`,
        '✓',
        'success'
      );
    }
    return res;
  };

  const approveBroadcast = async (id) => {
    const res = await MessagesAPI.approve(id);
    const history = await MessagesAPI.getHistory();
    setMessageLogs(history);
    showToast('Broadcast approved and dispatched via institutional mail', '✓', 'success');
    return res;
  };

  const rejectBroadcast = async (id, reason) => {
    const res = await MessagesAPI.reject(id, reason);
    const history = await MessagesAPI.getHistory();
    setMessageLogs(history);
    showToast('Broadcast request rejected', 'i', 'info');
    return res;
  };

  // Safe Cache Cleaning
  const clearSystemCache = async (confirmation = 'CONFIRM_CACHE_CLEAR') => {
    const res = await SystemAPI.clearCache(confirmation);
    showToast('System application cache cleared safely', '✓', 'success');
    return res;
  };

  // Cohort Lifecycle Management (Start/End Placements)
  const startCohort = async (batchYear) => {
    try {
      const res = await CohortsAPI.startCohort(batchYear);
      showToast(`Initiated active placement season for ${batchYear} batch cohort`, '✓', 'success');
      const updated = await CohortsAPI.getAll();
      setCohorts(updated);
      return res;
    } catch (err) {
      showToast(err.message || 'Failed to start placement cohort', '!', 'error');
      throw err;
    }
  };

  const endCohort = async (batchYear) => {
    try {
      const res = await CohortsAPI.endCohort(batchYear);
      showToast(`Concluded and archived ${batchYear} placement season`, '✓', 'info');
      const updated = await CohortsAPI.getAll();
      setCohorts(updated);
      return res;
    } catch (err) {
      showToast(err.message || 'Failed to conclude placement cohort', '!', 'error');
      throw err;
    }
  };

  const updateCohort = async (batchYear, data) => {
    try {
      const res = await CohortsAPI.update(batchYear, data);
      showToast(`Updated cohort ${batchYear} record`, '✓', 'success');
      const updated = await CohortsAPI.getAll();
      setCohorts(updated);
      return res;
    } catch (err) {
      showToast(err.message || 'Failed to update cohort', '!', 'error');
      throw err;
    }
  };

  const deleteCohort = async (batchYear) => {
    try {
      const res = await CohortsAPI.delete(batchYear);
      showToast(`Deleted cohort ${batchYear} from database`, '✓', 'success');
      const updated = await CohortsAPI.getAll();
      setCohorts(updated);
      return res;
    } catch (err) {
      showToast(err.message || 'Failed to delete cohort', '!', 'error');
      throw err;
    }
  };

  // Dynamic Batch Cohort List extracted from students
  const availableBatches = Array.from(
    new Set(students.map(s => Number(s.batch || s.passYear)).filter(Boolean))
  ).sort((a, b) => b - a);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        currentUser,
        token,
        isMainAdmin,
        isSubAdmin,
        login,
        logout,
        sidebarCollapsed,
        toggleSidebarCollapse,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        globalBatch,
        setGlobalBatch,
        availableBatches,
        students,
        internships,
        drives,
        trainingPrograms,
        messageLogs,
        companies,
        subAdmins,
        auditLogs,
        circulars,
        loading,
        refreshAllData,
        toast,
        showToast,
        drilldownMetric,
        setDrilldownMetric,
        drilldownBranch,
        setDrilldownBranch,
        selectedCandidateId,
        setSelectedCandidateId,
        addStudent,
        updateStudent,
        deleteStudent,
        importStudentsBatch,
        addInternship,
        updateInternship,
        deleteInternship,
        addDrive,
        updateDrive,
        deleteDrive,
        addTraining,
        updateTraining,
        deleteTraining,
        addCircular,
        updateCircular,
        deleteCircular,
        updateCompanyStatus,
        updateCompany,
        deleteCompany,
        updateSubAdminStatus,
        deleteSubAdmin,
        broadcastMessage,
        approveBroadcast,
        rejectBroadcast,
        clearSystemCache,
        cohorts,
        startCohort,
        endCohort,
        updateCohort,
        deleteCohort,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

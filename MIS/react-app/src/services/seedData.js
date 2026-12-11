// Empty seed data for BPUT MIS
export const INITIAL_STUDENTS = [];
export const INITIAL_INTERNSHIPS = [];
export const INITIAL_DRIVES = [];
export const INITIAL_TRAINING = [];
export const INITIAL_MESSAGES = [];

export const EXPORT_FIELD_CATEGORIES = [
  'Identity & Personal',
  'Academic Progression',
  'Semester SGPA / BPUT Scores',
  'Placement & CTC Analytics',
  'Research, Internships & Skills',
  'Contact & Alerts',
];

export const EXPORT_FIELDS = [
  // ── 1. Identity & Personal ──
  { key: 'regno', label: 'Registration No', category: 'Identity & Personal', def: true },
  { key: 'name', label: 'Full Name', category: 'Identity & Personal', def: true },
  { key: 'fatherName', label: 'Father / Guardian Name', category: 'Identity & Personal', def: false },
  { key: 'gender', label: 'Gender', category: 'Identity & Personal', def: true },
  { key: 'category', label: 'Category / Caste', category: 'Identity & Personal', def: false },
  { key: 'dob', label: 'Date of Birth', category: 'Identity & Personal', def: false },

  // ── 2. Academic Progression ──
  { key: 'degree', label: 'Degree / Program', category: 'Academic Progression', def: true },
  { key: 'branch', label: 'Branch / Discipline', category: 'Academic Progression', def: true },
  { key: 'pathway', label: 'Educational Pathway', category: 'Academic Progression', def: true },
  { key: 'specialization', label: 'M.Tech Specialization', category: 'Academic Progression', def: false },
  { key: 'passYear', label: 'Batch / Cohort Year', category: 'Academic Progression', def: true },
  { key: 'graduationDate', label: 'Expected Graduation Date', category: 'Academic Progression', def: true },
  { key: 'academicYear', label: 'Academic Year of Study', category: 'Academic Progression', def: false },
  { key: 'degreeStatus', label: 'Degree Status', category: 'Academic Progression', def: false },
  { key: 'tenthPercent', label: '10th %', category: 'Academic Progression', def: true },
  { key: 'twelfthPercent', label: '12th %', category: 'Academic Progression', def: true },
  { key: 'diplomaPercent', label: 'Diploma %', category: 'Academic Progression', def: false },
  { key: 'cgpa', label: 'Cumulative CGPA', category: 'Academic Progression', def: true },
  { key: 'bputPercentage', label: 'BPUT Percentage (%)', category: 'Academic Progression', def: true },
  { key: 'backlogs', label: 'Active Backlogs', category: 'Academic Progression', def: true },
  { key: 'historicalBacklogs', label: 'Historical Backlogs', category: 'Academic Progression', def: false },
  { key: 'yearGap', label: 'Academic Year Gap', category: 'Academic Progression', def: false },

  // ── 3. Semester SGPA / BPUT Scores ──
  { key: 'sem1Sgpa', label: 'Sem 1 SGPA', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem2Sgpa', label: 'Sem 2 SGPA', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem3Sgpa', label: 'Sem 3 SGPA', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem4Sgpa', label: 'Sem 4 SGPA', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem5Sgpa', label: 'Sem 5 SGPA', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem6Sgpa', label: 'Sem 6 SGPA', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem7Sgpa', label: 'Sem 7 SGPA', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem8Sgpa', label: 'Sem 8 SGPA', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem9Sgpa', label: 'Sem 9 SGPA (Dual Degree)', category: 'Semester SGPA / BPUT Scores', def: false },
  { key: 'sem10Sgpa', label: 'Sem 10 SGPA (Dual Degree)', category: 'Semester SGPA / BPUT Scores', def: false },

  // ── 4. Placement & CTC Analytics ──
  { key: 'status', label: 'Placement Status', category: 'Placement & CTC Analytics', def: true },
  { key: 'selection', label: 'Selected Company', category: 'Placement & CTC Analytics', def: true },
  { key: 'pkg', label: 'Offered CTC (LPA)', category: 'Placement & CTC Analytics', def: true },
  { key: 'ctcTier', label: 'CTC Tier / Category', category: 'Placement & CTC Analytics', def: true },
  { key: 'baseFixedPay', label: 'Base Fixed Pay (LPA)', category: 'Placement & CTC Analytics', def: false },
  { key: 'jobrole', label: 'Job Role / Designation', category: 'Placement & CTC Analytics', def: false },
  { key: 'offerDate', label: 'Offer Date', category: 'Placement & CTC Analytics', def: false },
  { key: 'offerLetterReleased', label: 'Offer Letter Released', category: 'Placement & CTC Analytics', def: false },
  { key: 'hostOrganisation', label: 'Host Organisation', category: 'Placement & CTC Analytics', def: false },
  { key: 'placementRiskStatus', label: 'Placement Risk Status', category: 'Placement & CTC Analytics', def: false },
  { key: 'companiesApplied', label: 'Companies Applied', category: 'Placement & CTC Analytics', def: false },

  // ── 5. Research, Internships & Skills ──
  { key: 'gateQualified', label: 'GATE Qualified / AICTE Status', category: 'Research, Internships & Skills', def: false },
  { key: 'aictePgScholarship', label: 'AICTE PG Scholarship (₹12,400/mo)', category: 'Research, Internships & Skills', def: false },
  { key: 'researchPaper', label: 'Research Publication (UGC-CARE / Scopus)', category: 'Research, Internships & Skills', def: false },
  { key: 'thesisTopic', label: 'Thesis / Dissertation Topic', category: 'Research, Internships & Skills', def: false },
  { key: 'facultyEvaluator', label: 'Faculty Evaluator / Mentor', category: 'Research, Internships & Skills', def: false },
  { key: 'internshipsCompleted', label: 'Internships Completed', category: 'Research, Internships & Skills', def: false },
  { key: 'trainingAttended', label: 'Industry Training Attended', category: 'Research, Internships & Skills', def: false },
  { key: 'skills', label: 'Technical Skills', category: 'Research, Internships & Skills', def: true },
  { key: 'certifications', label: 'Certifications', category: 'Research, Internships & Skills', def: false },
  { key: 'remarks', label: 'Institutional Remarks', category: 'Research, Internships & Skills', def: false },

  // ── 6. Contact & Alerts ──
  { key: 'mobile', label: 'Mobile Number', category: 'Contact & Alerts', def: true },
  { key: 'email', label: 'Email Address', category: 'Contact & Alerts', def: true },
  { key: 'whatsappOptIn', label: 'WhatsApp Alerts Opt-In', category: 'Contact & Alerts', def: false },
];

const { pgTable, serial, varchar, integer, doublePrecision, text, date, timestamp, boolean } = require('drizzle-orm/pg-core');

const students = pgTable('students', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  regNo: varchar('regNo', { length: 50 }).unique().notNull(),
  branch: varchar('branch', { length: 50 }).notNull(),
  degree: varchar('degree', { length: 50 }).default('B.Tech'),
  academicYear: integer('academicYear').default(4),
  researchPaper: boolean('researchPaper').default(false),
  whatsappOptIn: boolean('whatsappOptIn').default(true),
  batch: integer('batch'),
  dob: varchar('dob', { length: 255 }),
  mobile: varchar('mobile', { length: 255 }),
  email: varchar('email', { length: 255 }),
  tenthPercent: doublePrecision('tenthPercent'),
  twelfthPercent: doublePrecision('twelfthPercent'),
  diplomaPercent: doublePrecision('diplomaPercent'),
  cgpa: doublePrecision('cgpa'),
  bputPercentage: doublePrecision('bputPercentage'),
  yearGap: integer('yearGap').default(0),
  backlogs: integer('backlogs').default(0),
  activeBacklogs: integer('activeBacklogs').default(0),
  historicalBacklogs: integer('historicalBacklogs').default(0),
  status: varchar('status', { length: 100 }).default('Eligible'),
  skills: text('skills'),
  trainingAttended: text('trainingAttended'),
  selectedCompany: varchar('selectedCompany', { length: 255 }),
  offeredCTC: doublePrecision('offeredCTC'),
  jobRole: varchar('jobRole', { length: 255 }),
  offerDate: date('offerDate'),
  companiesApplied: text('companiesApplied'),
  pathway: varchar('pathway', { length: 100 }),
  gender: varchar('gender', { length: 50 }),
  category: varchar('category', { length: 50 }),
  fatherName: varchar('fatherName', { length: 255 }),
  sem1Sgpa: varchar('sem1Sgpa', { length: 50 }),
  sem2Sgpa: varchar('sem2Sgpa', { length: 50 }),
  sem3Sgpa: varchar('sem3Sgpa', { length: 50 }),
  sem4Sgpa: varchar('sem4Sgpa', { length: 50 }),
  sem5Sgpa: varchar('sem5Sgpa', { length: 50 }),
  sem6Sgpa: varchar('sem6Sgpa', { length: 50 }),
  sem7Sgpa: varchar('sem7Sgpa', { length: 50 }),
  sem8Sgpa: varchar('sem8Sgpa', { length: 50 }),
  sem9Sgpa: varchar('sem9Sgpa', { length: 50 }),
  sem10Sgpa: varchar('sem10Sgpa', { length: 50 }),
  graduationDate: varchar('graduationDate', { length: 50 }),
  educationPathway: varchar('educationPathway', { length: 100 }),
  aictePgScholarship: varchar('aictePgScholarship', { length: 100 }),
  degreeStatus: varchar('degreeStatus', { length: 100 }),
  placementRiskStatus: varchar('placementRiskStatus', { length: 100 }),
  ctcTier: varchar('ctcTier', { length: 100 }),
  baseFixedPay: doublePrecision('baseFixedPay'),
  offerLetterReleased: varchar('offerLetterReleased', { length: 100 }),
  hostOrganisation: varchar('hostOrganisation', { length: 255 }),
  facultyEvaluator: varchar('facultyEvaluator', { length: 255 }),
  mentor: varchar('mentor', { length: 255 }),
  specialization: varchar('specialization', { length: 255 }),
  gateQualified: varchar('gateQualified', { length: 100 }),
  certifications: text('certifications'),
  internshipsCompleted: integer('internshipsCompleted').default(0),
  thesisTopic: text('thesisTopic'),
  researchPublication: varchar('researchPublication', { length: 255 }),
  remarks: text('remarks'),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

/**
 * BPUT Calculation & Sequential Validation Utility
 * Enforces sequential grade entry and computes cumulative CGPA + BPUT Percentage.
 */
function computeBputMetrics(student) {
  const isLateral = String(student.educationPathway || student.pathway || '').toLowerCase().includes('diploma');
  const isDualDegree = String(student.degree || '').toLowerCase().includes('dual');
  
  const maxSems = isDualDegree ? 10 : 8;
  const startSem = isLateral ? 3 : 1;
  
  const sgpaList = [];
  let previousFilled = true;

  for (let i = startSem; i <= maxSems; i++) {
    const val = student[`sem${i}Sgpa`] || student[`sgpaSem${i}`];
    const isNum = val !== null && val !== undefined && val !== '' && !isNaN(Number(val));
    
    if (isNum) {
      if (!previousFilled) {
        throw new Error(
          `Sequential Fill Error: Semester ${i} SGPA cannot be entered until Semester ${i - 1} SGPA is filled.`
        );
      }
      const numVal = Math.min(10.0, Math.max(0.0, Number(val)));
      sgpaList.push(numVal);
    } else {
      previousFilled = false;
    }
  }

  // Calculate Cumulative CGPA
  let cgpa = null;
  let bputPercentage = null;

  if (sgpaList.length > 0) {
    const sum = sgpaList.reduce((acc, curr) => acc + curr, 0);
    cgpa = Number((sum / sgpaList.length).toFixed(2));
    // BPUT Official Formula: (CGPA - 0.5) * 10
    bputPercentage = Number(((cgpa - 0.5) * 10).toFixed(2));
  }

  // Resolve Graduation Date
  let graduationDate = student.graduationDate;
  if (!graduationDate && student.batch) {
    const baseYear = Number(student.batch);
    const gradYear = isDualDegree ? baseYear + 1 : baseYear;
    graduationDate = `${gradYear}-06-30`;
  }

  return {
    ...student,
    cgpa: cgpa != null ? cgpa : student.cgpa,
    bputPercentage: bputPercentage != null ? bputPercentage : student.bputPercentage,
    graduationDate,
  };
}

module.exports = { students, computeBputMetrics };

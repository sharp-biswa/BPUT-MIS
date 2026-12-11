/**
 * BPUT & AICTE Academic Intelligence Helper
 * Provides regex decoding for BPUT Registration Numbers,
 * official BPUT percentage calculation, and cascading AICTE specializations.
 */

// Official BPUT Percentage Formula: % = (CGPA - 0.5) * 10
export const calculateBputPercentage = (cgpa) => {
  const num = parseFloat(cgpa);
  if (isNaN(num) || num < 0 || num > 10) return null;
  const pct = (num - 0.5) * 10;
  return Math.max(0, Math.min(100, Math.round(pct * 100) / 100));
};

// AICTE Approved Specializations by Branch
export const AICTE_SPECIALIZATIONS = {
  CSE: [
    'Computer Science & Engineering',
    'Artificial Intelligence & Machine Learning (AI&ML)',
    'Data Science & Analytics',
    'Cyber Security',
    'Software Engineering',
  ],
  ECE: [
    'Electronics & Communication Engineering',
    'VLSI & Embedded Systems',
    'Communication Systems',
    'Signal Processing',
  ],
  EE: [
    'Electrical Engineering',
    'Power Systems Engineering',
    'Power Electronics & Drives',
    'Renewable Energy Systems',
  ],
  ME: [
    'Mechanical Engineering',
    'Thermal Engineering',
    'Machine Design',
    'Manufacturing & Automation',
  ],
  CE: [
    'Civil Engineering',
    'Structural Engineering',
    'Geotechnical Engineering',
    'Transportation Engineering',
    'Environmental Engineering',
  ],
};

// Educational Pathway Options
export const EDUCATIONAL_PATHWAYS = [
  { value: '12th Science (Regular)', label: '12th Science (Standard 4-Year B.Tech - 8 Sems)' },
  { value: 'Diploma (Lateral Entry)', label: 'Diploma (3-Year Lateral Entry - 2nd Year Direct)' },
  { value: 'Dual Degree (Continuing)', label: 'Normal Dual Degree (5-Year Integrated B.Tech + M.Tech - 9 Sems)' },
  { value: 'Dual Degree (4th Year Exit)', label: 'Dual Degree Exit (4th-Year B.Tech Exit - 8 Sems)' },
  { value: 'Direct PG (GATE/OJEE)', label: 'Direct PG (2-Year Standalone M.Tech - 4 Sems)' },
];

// Faculty Mentors by Department
export const FACULTY_MENTORS = {
  CSE: ['Prof. K. Ray', 'Prof. S. Pattnaik', 'Prof. A. Mohanty', 'Prof. R. Mishra'],
  ECE: ['Prof. D. Senapati', 'Prof. P. K. Nayak', 'Prof. B. Behera'],
  EE: ['Prof. M. K. Jena', 'Prof. S. Tripathy', 'Prof. N. C. Sahoo'],
  ME: ['Not Assigned', 'Prof. H. K. Dash', 'Prof. S. S. Mohapatra'],
  CE: ['Prof. L. N. Panda', 'Prof. T. K. Pradhan'],
};

/**
 * Decode BPUT Registration Number
 * Pattern Structure:
 * - Positions 0-1: Admission Year (e.g. "22" -> 2022)
 * - Positions 2-3: Program Code
 *   - "01": 4-Year B.Tech Regular
 *   - "21": 3-Year B.Tech Lateral Entry (from Diploma)
 *   - "17": 5-Year Integrated Dual Degree (B.Tech + M.Tech)
 *   - "07": 2-Year Standalone M.Tech (AICTE PG)
 */
export const decodeBputRegNo = (regNoStr) => {
  if (!regNoStr) return null;
  const clean = String(regNoStr).trim();
  if (clean.length < 4) return null;

  const yearPrefix = clean.slice(0, 2);
  const progCode = clean.slice(2, 4);

  const admissionYear = 2000 + parseInt(yearPrefix, 10);
  if (isNaN(admissionYear) || admissionYear < 2010 || admissionYear > 2035) {
    return null;
  }

  let degree = 'B.Tech';
  let programName = 'B.Tech (4-Year Regular)';
  let pathway = '12th Science (Regular)';
  let passYear = admissionYear + 4;
  let academicYearsMax = 4;
  let sem1and2Exempt = false;
  let isDualDegree = false;
  let isMTech = false;
  let badgeText = '';

  if (progCode === '01') {
    degree = 'B.Tech';
    programName = '4-Year Regular B.Tech';
    pathway = '12th Science (Regular)';
    passYear = admissionYear + 4;
    academicYearsMax = 4;
    sem1and2Exempt = false;
    badgeText = `4-Yr B.Tech Regular | Admitted ${admissionYear} | Passout ${passYear}`;
  } else if (progCode === '21') {
    degree = 'B.Tech';
    programName = '3-Year Lateral Entry B.Tech';
    pathway = 'Diploma (Lateral Entry)';
    passYear = admissionYear + 3;
    academicYearsMax = 4;
    sem1and2Exempt = true; // S1 and S2 NA
    badgeText = `Lateral Entry B.Tech | Admitted ${admissionYear} | Passout ${passYear} (Sem 1-2 NA)`;
  } else if (progCode === '17') {
    degree = 'Dual Degree';
    programName = '5-Year Integrated Dual Degree (B.Tech + M.Tech)';
    pathway = 'Dual Degree (Continuing)';
    passYear = admissionYear + 5;
    academicYearsMax = 5;
    isDualDegree = true;
    badgeText = `Normal Dual Degree (9 Sems) | Admitted ${admissionYear} | Passout ${passYear} (or 8-Sem Exit in ${admissionYear + 4})`;
  } else if (progCode === '07') {
    degree = 'M.Tech';
    programName = '2-Year Standalone M.Tech';
    pathway = 'Direct PG (GATE/OJEE)';
    passYear = admissionYear + 2;
    academicYearsMax = 2;
    isMTech = true;
    badgeText = `2-Yr AICTE M.Tech | Admitted ${admissionYear} | Passout ${passYear}`;
  } else {
    // Generic fallback based on length or standard 4-year
    badgeText = `Admitted ${admissionYear} | Estimated Passout ${admissionYear + 4}`;
  }

  return {
    raw: clean,
    admissionYear,
    progCode,
    degree,
    programName,
    pathway,
    passYear,
    academicYearsMax,
    sem1and2Exempt,
    isDualDegree,
    isMTech,
    badgeText,
  };
};

import { useState, useRef, useEffect, useMemo } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useApp } from '../context/AppContext';
import { EXPORT_FIELDS, EXPORT_FIELD_CATEGORIES } from '../services/seedData';
import ImportPreviewModal from '../components/Modals/ImportPreviewModal';
import ExportOptionsModal from '../components/Modals/ExportOptionsModal';
import { decodeBputRegNo, calculateBputPercentage } from '../utils/bputRegexHelper';

export default function ImportExport({ defaultTab }) {
  const {
    students,
    updateStudent,
    importStudentsBatch,
    addInternship,
    addDrive,
    showToast,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const initialTab = searchParams.get('tab') || location.state?.tab || defaultTab || 'students';
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    const qTab = searchParams.get('tab') || defaultTab;
    if (qTab && ['students', 'placement', 'internships', 'drives', 'export'].includes(qTab)) {
      setActiveTab(qTab);
    }
  }, [searchParams, defaultTab]);

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    setSearchParams({ tab: newTab });
  };

  // Scope handling if user jumped from Students database with selected candidates
  const passedSelectedIds = location.state?.selectedIds || null;
  const [exportScope, setExportScope] = useState(
    passedSelectedIds && passedSelectedIds.length > 0 ? 'selected' : 'all'
  );

  const datasetToExport = useMemo(() => {
    if (exportScope === 'selected' && passedSelectedIds && passedSelectedIds.length > 0) {
      const idSet = new Set(passedSelectedIds);
      const subset = students.filter(s => idSet.has(s.id));
      return subset.length > 0 ? subset : students;
    }
    return students;
  }, [exportScope, passedSelectedIds, students]);

  const fileInputRef = useRef(null);

  // Import preview & progress state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState([]);
  const [previewHeaders, setPreviewHeaders] = useState([]);
  const [previewSummary, setPreviewSummary] = useState('');
  const [currentImportType, setCurrentImportType] = useState('students');
  const [validationResults, setValidationResults] = useState({
    validCount: 0,
    invalidCount: 0,
    missingColumns: [],
  });
  const [ingestionProgress, setIngestionProgress] = useState({
    inProgress: false,
    progressPct: 0,
    currentStage: '',
    processedCount: 0,
    totalCount: 0,
    isComplete: false,
  });

  // Export fields state
  const [selectedFields, setSelectedFields] = useState(() => {
    const s = new Set();
    EXPORT_FIELDS.forEach(f => {
      if (f.def) s.add(f.key);
    });
    return s;
  });

  const [exportModalOpen, setExportModalOpen] = useState(false);

  const toggleField = (key) => {
    setSelectedFields(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectAllFields = () => {
    setSelectedFields(new Set(EXPORT_FIELDS.map(f => f.key)));
  };

  const deselectAllFields = () => {
    setSelectedFields(new Set());
  };

  const selectCategoryFields = (category) => {
    setSelectedFields(prev => {
      const next = new Set(prev);
      EXPORT_FIELDS.filter(f => f.category === category).forEach(f => next.add(f.key));
      return next;
    });
  };

  const deselectCategoryFields = (category) => {
    setSelectedFields(prev => {
      const next = new Set(prev);
      EXPORT_FIELDS.filter(f => f.category === category).forEach(f => next.delete(f.key));
      return next;
    });
  };

  const applyPreset = (presetName) => {
    if (presetName === 'all') {
      selectAllFields();
    } else if (presetName === 'none') {
      deselectAllFields();
    } else if (presetName === 'academic') {
      const academicKeys = EXPORT_FIELDS
        .filter(f => ['Identity & Personal', 'Academic Progression', 'Semester SGPA / BPUT Scores'].includes(f.category))
        .map(f => f.key);
      setSelectedFields(new Set(academicKeys));
    } else if (presetName === 'placement') {
      const placementKeys = EXPORT_FIELDS
        .filter(f => ['Identity & Personal', 'Academic Progression', 'Placement & CTC Analytics'].includes(f.category))
        .map(f => f.key);
      setSelectedFields(new Set(placementKeys));
    } else if (presetName === 'research') {
      const researchKeys = EXPORT_FIELDS
        .filter(f => ['Identity & Personal', 'Academic Progression', 'Research, Internships & Skills'].includes(f.category))
        .map(f => f.key);
      setSelectedFields(new Set(researchKeys));
    }
  };

  // Download Sample Templates for all 4 modules updated with complete institutional schema
  const handleDownloadTemplate = (type) => {
    let headers = [];
    let sampleRows = [];
    let filename = '';

    if (type === 'students') {
      headers = [
        'Registration No',
        'Full Name',
        'Branch',
        'Degree',
        'Educational Pathway',
        'Batch Year',
        'Expected Graduation Date',
        'Gender',
        'Category',
        'Father Name',
        'DOB',
        'Mobile',
        'Email',
        '10th %',
        '12th %',
        'Diploma %',
        'CGPA',
        'BPUT Percentage (%)',
        'Sem 1 SGPA',
        'Sem 2 SGPA',
        'Sem 3 SGPA',
        'Sem 4 SGPA',
        'Sem 5 SGPA',
        'Sem 6 SGPA',
        'Sem 7 SGPA',
        'Sem 8 SGPA',
        'Sem 9 SGPA (Dual Degree)',
        'Sem 10 SGPA (Dual Degree)',
        'Active Backlogs',
        'Historical Backlogs',
        'Year Gap',
        'Placement Status',
        'Selected Company',
        'Offered CTC (LPA)',
        'CTC Tier',
        'Base Fixed Pay (LPA)',
        'Job Role',
        'Offer Date',
        'Offer Letter Released',
        'Host Organisation',
        'Faculty Evaluator / Mentor',
        'GATE Qualified',
        'AICTE PG Scholarship',
        'M.Tech Specialization',
        'M.Tech Thesis Topic',
        'Research Publication',
        'Technical Skills',
        'Industry Training',
        'Certifications',
        'Remarks',
      ];
      sampleRows = [
        {
          'Registration No': '2201105199',
          'Full Name': 'Pooja Mohapatra',
          'Branch': 'CSE',
          'Degree': 'B.Tech',
          'Educational Pathway': '12th Science (Regular)',
          'Batch Year': 2026,
          'Expected Graduation Date': '2026-06-30',
          'Gender': 'Female',
          'Category': 'General',
          'Father Name': 'Rabindra Mohapatra',
          'DOB': '2003-05-12',
          'Mobile': '9876543299',
          'Email': 'pooja.m@bput.ac.in',
          '10th %': 91.5,
          '12th %': 88.0,
          'Diploma %': '',
          'CGPA': 8.78,
          'BPUT Percentage (%)': 82.8,
          'Sem 1 SGPA': 8.50,
          'Sem 2 SGPA': 8.65,
          'Sem 3 SGPA': 8.70,
          'Sem 4 SGPA': 8.80,
          'Sem 5 SGPA': 8.75,
          'Sem 6 SGPA': 8.90,
          'Sem 7 SGPA': 8.85,
          'Sem 8 SGPA': 9.05,
          'Sem 9 SGPA (Dual Degree)': '',
          'Sem 10 SGPA (Dual Degree)': '',
          'Active Backlogs': 0,
          'Historical Backlogs': 0,
          'Year Gap': 0,
          'Placement Status': 'Placed',
          'Selected Company': 'Tata Consultancy Services',
          'Offered CTC (LPA)': 7.5,
          'CTC Tier': 'Dream',
          'Base Fixed Pay (LPA)': 7.0,
          'Job Role': 'Systems Engineer',
          'Offer Date': '2025-09-15',
          'Offer Letter Released': 'Yes',
          'Host Organisation': 'TCS Innovation Labs',
          'Faculty Evaluator / Mentor': 'Prof. S. Pattnaik',
          'GATE Qualified': 'No',
          'AICTE PG Scholarship': 'Not Applicable',
          'M.Tech Specialization': '',
          'M.Tech Thesis Topic': '',
          'Research Publication': 'Published (Scopus)',
          'Technical Skills': 'Java, React, SQL, Cloud Computing',
          'Industry Training': 'AWS Cloud Practitioner Bootcamp',
          'Certifications': 'AWS Certified Developer',
          'Remarks': 'Institutional topper candidate',
        },
        {
          'Registration No': '2321105012',
          'Full Name': 'Soumya Ranjan Panda',
          'Branch': 'ECE',
          'Degree': 'B.Tech',
          'Educational Pathway': 'Diploma (Lateral Entry)',
          'Batch Year': 2026,
          'Expected Graduation Date': '2026-06-30',
          'Gender': 'Male',
          'Category': 'OBC',
          'Father Name': 'Bikash Panda',
          'DOB': '2002-11-20',
          'Mobile': '9861234567',
          'Email': 'soumya.p@bput.ac.in',
          '10th %': 84.0,
          '12th %': '',
          'Diploma %': 86.5,
          'CGPA': 8.23,
          'BPUT Percentage (%)': 77.3,
          'Sem 1 SGPA': '',
          'Sem 2 SGPA': '',
          'Sem 3 SGPA': 8.10,
          'Sem 4 SGPA': 8.15,
          'Sem 5 SGPA': 8.25,
          'Sem 6 SGPA': 8.30,
          'Sem 7 SGPA': 8.20,
          'Sem 8 SGPA': 8.40,
          'Sem 9 SGPA (Dual Degree)': '',
          'Sem 10 SGPA (Dual Degree)': '',
          'Active Backlogs': 0,
          'Historical Backlogs': 0,
          'Year Gap': 0,
          'Placement Status': 'Eligible',
          'Selected Company': '',
          'Offered CTC (LPA)': 0,
          'CTC Tier': 'Regular',
          'Base Fixed Pay (LPA)': 0,
          'Job Role': '',
          'Offer Date': '',
          'Offer Letter Released': 'Pending',
          'Host Organisation': '',
          'Faculty Evaluator / Mentor': 'Prof. D. Senapati',
          'GATE Qualified': 'Yes',
          'AICTE PG Scholarship': 'Not Applicable',
          'M.Tech Specialization': '',
          'M.Tech Thesis Topic': '',
          'Research Publication': 'Under Review',
          'Technical Skills': 'Embedded C, Verilog, IoT, Python',
          'Industry Training': 'VLSI Physical Design Workshop',
          'Certifications': 'ARM Cortex Certified Developer',
          'Remarks': 'Lateral Entry student (Sem 1 & 2 exempt; progression starts at Sem 3)',
        },
        {
          'Registration No': '2217105008',
          'Full Name': 'Ananya Priyadarshini',
          'Branch': 'EE',
          'Degree': 'Dual Degree (B.Tech + M.Tech)',
          'Educational Pathway': 'Dual Degree (Continuing)',
          'Batch Year': 2026,
          'Expected Graduation Date': '2027-06-30',
          'Gender': 'Female',
          'Category': 'General',
          'Father Name': 'Pradeep Priyadarshi',
          'DOB': '2003-08-14',
          'Mobile': '9437123890',
          'Email': 'ananya.p@bput.ac.in',
          '10th %': 93.0,
          '12th %': 90.5,
          'Diploma %': '',
          'CGPA': 8.99,
          'BPUT Percentage (%)': 84.9,
          'Sem 1 SGPA': 8.70,
          'Sem 2 SGPA': 8.80,
          'Sem 3 SGPA': 8.90,
          'Sem 4 SGPA': 8.85,
          'Sem 5 SGPA': 9.00,
          'Sem 6 SGPA': 9.10,
          'Sem 7 SGPA': 8.95,
          'Sem 8 SGPA': 9.05,
          'Sem 9 SGPA (Dual Degree)': 9.20,
          'Sem 10 SGPA (Dual Degree)': 9.30,
          'Active Backlogs': 0,
          'Historical Backlogs': 0,
          'Year Gap': 0,
          'Placement Status': 'Higher Studies',
          'Selected Company': '',
          'Offered CTC (LPA)': 0,
          'CTC Tier': 'Regular',
          'Base Fixed Pay (LPA)': 0,
          'Job Role': '',
          'Offer Date': '',
          'Offer Letter Released': 'NA',
          'Host Organisation': 'BPUT CUPGS High Voltage Lab',
          'Faculty Evaluator / Mentor': 'Prof. M. K. Jena',
          'GATE Qualified': 'Yes',
          'AICTE PG Scholarship': 'Active (₹12,400/mo)',
          'M.Tech Specialization': 'Power Systems Engineering',
          'M.Tech Thesis Topic': 'Grid Integration of Renewable Energy & Microgrid Stability',
          'Research Publication': 'Published (Scopus)',
          'Technical Skills': 'MATLAB/Simulink, PSCAD, Power World, Python',
          'Industry Training': 'OPTCL Grid Substation Automation Internship',
          'Certifications': 'IEEE Power & Energy Society Certified',
          'Remarks': '5-Year Integrated Dual Degree Cohort 2022 graduating in June 2027 (+1 year)',
        },
        {
          'Registration No': '2407105003',
          'Full Name': 'Rakesh Kumar Nayak',
          'Branch': 'CE',
          'Degree': 'M.Tech',
          'Educational Pathway': 'Direct PG (GATE/OJEE)',
          'Batch Year': 2026,
          'Expected Graduation Date': '2026-06-30',
          'Gender': 'Male',
          'Category': 'General',
          'Father Name': 'Kailash Chandra Nayak',
          'DOB': '2001-04-18',
          'Mobile': '9777123456',
          'Email': 'rakesh.n@bput.ac.in',
          '10th %': 86.5,
          '12th %': 84.0,
          'Diploma %': '',
          'CGPA': 9.00,
          'BPUT Percentage (%)': 85.0,
          'Sem 1 SGPA': 8.80,
          'Sem 2 SGPA': 8.90,
          'Sem 3 SGPA': 9.10,
          'Sem 4 SGPA': 9.20,
          'Sem 9 SGPA (Dual Degree)': '',
          'Sem 10 SGPA (Dual Degree)': '',
          'Active Backlogs': 0,
          'Historical Backlogs': 0,
          'Year Gap': 0,
          'Placement Status': 'Placed',
          'Selected Company': 'Larsen & Toubro Ltd (L&T Construction)',
          'Offered CTC (LPA)': 8.5,
          'CTC Tier': 'Dream',
          'Base Fixed Pay (LPA)': 8.0,
          'Job Role': 'Postgraduate Engineer Trainee (PGET)',
          'Offer Date': '2025-11-20',
          'Offer Letter Released': 'Yes',
          'Host Organisation': 'L&T Heavy Civil Infrastructure',
          'Faculty Evaluator / Mentor': 'Prof. L. N. Panda',
          'GATE Qualified': 'Yes (Score: 710)',
          'AICTE PG Scholarship': 'Active (₹12,400/mo)',
          'M.Tech Specialization': 'Structural Engineering',
          'M.Tech Thesis Topic': 'Seismic Vulnerability & Performance of High-Rise RCC Framed Structures',
          'Research Publication': 'Published (UGC-CARE)',
          'Technical Skills': 'STAAD.Pro, ETABS, Revit Structure, AutoCAD Civil',
          'Industry Training': 'Advanced Bridge Design & Rehabilitation Lab',
          'Certifications': 'Autodesk Certified Structural Designer',
          'Remarks': 'AICTE GATE PG Scholarship Recipient (₹12,400/month)',
        },
      ];
      filename = 'BPUT_Student_Template.xlsx';
    } else if (type === 'placement') {
      headers = [
        'Registration No',
        'Student Name',
        'Branch',
        'Degree',
        'Batch Year',
        'Expected Graduation Date',
        'Selected Company',
        'Offered CTC (LPA)',
        'CTC Tier / Category',
        'Base Fixed Pay (LPA)',
        'Job Role',
        'Offer Date',
        'Offer Letter Released',
        'Host Organisation',
        'Placement Status',
        'Remarks',
      ];
      sampleRows = [
        {
          'Registration No': '2201105001',
          'Student Name': 'Aarav Sharma',
          'Branch': 'CSE',
          'Degree': 'B.Tech',
          'Batch Year': 2026,
          'Expected Graduation Date': '2026-06-30',
          'Selected Company': 'Tata Technologies',
          'Offered CTC (LPA)': 7.5,
          'CTC Tier / Category': 'Dream (6-10 LPA)',
          'Base Fixed Pay (LPA)': 7.0,
          'Job Role': 'Software Development Engineer',
          'Offer Date': '2025-01-10',
          'Offer Letter Released': 'Yes',
          'Host Organisation': 'Tata Tech Digital Hub',
          'Placement Status': 'Confirmed Offer (Placed)',
          'Remarks': 'On-campus recruitment round 1 accept',
        },
        {
          'Registration No': '2201105002',
          'Student Name': 'Sneha Mohanty',
          'Branch': 'ECE',
          'Degree': 'B.Tech',
          'Batch Year': 2026,
          'Expected Graduation Date': '2026-06-30',
          'Selected Company': 'Micron Technology',
          'Offered CTC (LPA)': 12.0,
          'CTC Tier / Category': 'Super Dream (10+ LPA)',
          'Base Fixed Pay (LPA)': 11.2,
          'Job Role': 'Silicon Validation Engineer',
          'Offer Date': '2025-01-14',
          'Offer Letter Released': 'Yes',
          'Host Organisation': 'Micron India R&D',
          'Placement Status': 'Confirmed Offer (Placed)',
          'Remarks': 'Marquee VLSI core offer',
        },
        {
          'Registration No': '2217105005',
          'Student Name': 'Rohan Sahoo',
          'Branch': 'EE',
          'Degree': 'Dual Degree (B.Tech + M.Tech)',
          'Batch Year': 2026,
          'Expected Graduation Date': '2027-06-30',
          'Selected Company': 'Schneider Electric',
          'Offered CTC (LPA)': 9.5,
          'CTC Tier / Category': 'Dream (6-10 LPA)',
          'Base Fixed Pay (LPA)': 8.8,
          'Job Role': 'Power Systems Design Engineer',
          'Offer Date': '2025-02-05',
          'Offer Letter Released': 'Yes',
          'Host Organisation': 'Schneider R&D Centre',
          'Placement Status': 'Confirmed Offer (Placed)',
          'Remarks': 'Dual Degree 5-Year Integrated campus offer',
        },
        {
          'Registration No': '2407105003',
          'Student Name': 'Rakesh Kumar Nayak',
          'Branch': 'CE',
          'Degree': 'M.Tech',
          'Batch Year': 2026,
          'Expected Graduation Date': '2026-06-30',
          'Selected Company': 'Larsen & Toubro Ltd (L&T Construction)',
          'Offered CTC (LPA)': 8.5,
          'CTC Tier / Category': 'Dream (6-10 LPA)',
          'Base Fixed Pay (LPA)': 8.0,
          'Job Role': 'Postgraduate Engineer Trainee (PGET)',
          'Offer Date': '2025-11-20',
          'Offer Letter Released': 'Yes',
          'Host Organisation': 'L&T Heavy Civil Infrastructure',
          'Placement Status': 'Confirmed Offer (Placed)',
          'Remarks': 'AICTE GATE PG recruitment',
        },
      ];
      filename = 'BPUT_Placement_Template.xlsx';
    } else if (type === 'internships') {
      headers = [
        'Registration No',
        'Student Name',
        'Branch',
        'Degree',
        'Company Name',
        'Engagement Type',
        'Role / Domain',
        'Monthly Stipend (INR)',
        'Start Date',
        'End Date',
        'Duration',
        'Work Mode',
        'Location',
        'Internal Faculty Guide / Mentor',
        'Status',
        'Skills Acquired',
        'Evaluation Remarks',
      ];
      sampleRows = [
        {
          'Registration No': '2201105014',
          'Student Name': 'Sneha Patel',
          'Branch': 'CSE',
          'Degree': 'B.Tech',
          'Company Name': 'Infosys Springboard',
          'Engagement Type': 'Internship',
          'Role / Domain': 'Cloud Architecture Intern',
          'Monthly Stipend (INR)': 25000,
          'Start Date': '2025-05-01',
          'End Date': '2025-07-01',
          'Duration': '2 Months',
          'Work Mode': 'Hybrid',
          'Location': 'Bhubaneswar',
          'Internal Faculty Guide / Mentor': 'Prof. K. Ray',
          'Status': 'Active',
          'Skills Acquired': 'Kubernetes, Docker, Microservices, Spring Boot',
          'Evaluation Remarks': 'Satisfactory mid-term project evaluation',
        },
        {
          'Registration No': '2201105020',
          'Student Name': 'Debasis Rout',
          'Branch': 'ME',
          'Degree': 'B.Tech',
          'Company Name': 'Tata Steel Ltd',
          'Engagement Type': 'Internship',
          'Role / Domain': 'Thermal Plant Automation Intern',
          'Monthly Stipend (INR)': 20000,
          'Start Date': '2025-06-01',
          'End Date': '2025-07-31',
          'Duration': '2 Months',
          'Work Mode': 'On-site',
          'Location': 'Jamshedpur',
          'Internal Faculty Guide / Mentor': 'Prof. H. K. Dash',
          'Status': 'Completed',
          'Skills Acquired': 'PLC, SCADA, Industrial IoT, Thermodynamics',
          'Evaluation Remarks': 'Completed summer industrial training successfully',
        },
        {
          'Registration No': '2217105008',
          'Student Name': 'Ananya Priyadarshini',
          'Branch': 'EE',
          'Degree': 'Dual Degree',
          'Company Name': 'Power Grid Corporation of India (PGCIL)',
          'Engagement Type': 'PPO',
          'Role / Domain': 'Smart Grid Trainee',
          'Monthly Stipend (INR)': 30000,
          'Start Date': '2025-01-15',
          'End Date': '2025-06-15',
          'Duration': '5 Months',
          'Work Mode': 'On-site',
          'Location': 'Bhubaneswar',
          'Internal Faculty Guide / Mentor': 'Prof. M. K. Jena',
          'Status': 'Converted to PPO',
          'Skills Acquired': 'SCADA, Power Quality, Substation Automation',
          'Evaluation Remarks': 'Converted to full-time graduate engineer offer',
        },
        {
          'Registration No': '2407105003',
          'Student Name': 'Rakesh Kumar Nayak',
          'Branch': 'CE',
          'Degree': 'M.Tech',
          'Company Name': 'National Highways Authority of India (NHAI)',
          'Engagement Type': 'Major Project',
          'Role / Domain': 'Structural Research Fellow',
          'Monthly Stipend (INR)': 12400,
          'Start Date': '2025-07-01',
          'End Date': '2025-12-31',
          'Duration': '6 Months',
          'Work Mode': 'On-site',
          'Location': 'Cuttack / Bhubaneswar',
          'Internal Faculty Guide / Mentor': 'Prof. L. N. Panda',
          'Status': 'Active',
          'Skills Acquired': 'Seismic Design, STAAD.Pro, Bridge Health Monitoring',
          'Evaluation Remarks': 'M.Tech Phase-I Dissertation Industry Collaboration (AICTE GATE)',
        },
      ];
      filename = 'BPUT_Internship_Template.xlsx';
    } else if (type === 'drives') {
      headers = [
        'Company Name',
        'Job Role / Designation',
        'Drive Date',
        'Drive Type',
        'Offered CTC (LPA)',
        'Salary Package Range',
        'Minimum CGPA Cutoff',
        'Maximum Allowed Backlogs',
        'Eligible Branches',
        'Required Degree / Qualification',
        'Selection Process Stages',
        'Selection Mode / Venue',
        'Job Location',
        'Application Deadline',
        'Drive Status',
        'Drive Instructions & Notes',
      ];
      sampleRows = [
        {
          'Company Name': 'Tata Consultancy Services',
          'Job Role / Designation': 'Systems Engineer',
          'Drive Date': '2025-04-15',
          'Drive Type': 'Placement',
          'Offered CTC (LPA)': 7.0,
          'Salary Package Range': '7.0 - 9.0 LPA',
          'Minimum CGPA Cutoff': 6.5,
          'Maximum Allowed Backlogs': 0,
          'Eligible Branches': 'CSE, ECE, EE, ME, CE',
          'Required Degree / Qualification': 'B.Tech, M.Tech',
          'Selection Process Stages': 'Online Cognitive Test -> Technical Interview -> HR Round',
          'Selection Mode / Venue': 'On-Campus (CUPGS Auditorium)',
          'Job Location': 'Pan India / Bhubaneswar',
          'Application Deadline': '2025-04-10',
          'Drive Status': 'Upcoming',
          'Drive Instructions & Notes': 'Online cognitive & coding test on day 1, followed by technical and managerial rounds on day 2.',
        },
        {
          'Company Name': 'Cognizant',
          'Job Role / Designation': 'GenC Next Specialist',
          'Drive Date': '2025-05-02',
          'Drive Type': 'Placement',
          'Offered CTC (LPA)': 6.75,
          'Salary Package Range': '6.75 LPA',
          'Minimum CGPA Cutoff': 7.0,
          'Maximum Allowed Backlogs': 0,
          'Eligible Branches': 'CSE, ECE, EE, ME, CE',
          'Required Degree / Qualification': 'B.Tech',
          'Selection Process Stages': 'Proctored Coding -> Tech Viva -> Management Round',
          'Selection Mode / Venue': 'Virtual / Online Assessment',
          'Job Location': 'Kolkata / Bangalore / Hyderabad',
          'Application Deadline': '2025-04-26',
          'Drive Status': 'Upcoming',
          'Drive Instructions & Notes': 'Candidates must ensure webcams are active throughout the 120-minute proctored programming round.',
        },
        {
          'Company Name': 'Larsen & Toubro Ltd (L&T Construction)',
          'Job Role / Designation': 'Postgraduate Engineer Trainee (PGET)',
          'Drive Date': '2025-05-18',
          'Drive Type': 'Placement',
          'Offered CTC (LPA)': 8.5,
          'Salary Package Range': '8.5 - 10.0 LPA',
          'Minimum CGPA Cutoff': 7.5,
          'Maximum Allowed Backlogs': 0,
          'Eligible Branches': 'CE, ME, EE',
          'Required Degree / Qualification': 'M.Tech, Dual Degree',
          'Selection Process Stages': 'Domain Technical Screening -> Technical Presentation -> HR Interview',
          'Selection Mode / Venue': 'On-Campus (CUPGS Conference Hall)',
          'Job Location': 'Chennai / Mumbai / Bhubaneswar',
          'Application Deadline': '2025-05-10',
          'Drive Status': 'Upcoming',
          'Drive Instructions & Notes': 'Dedicated PG recruitment drive for M.Tech and Dual Degree final year candidates.',
        },
      ];
      filename = 'BPUT_Drive_Template.xlsx';
    }

    const ws = XLSX.utils.json_to_sheet(sampleRows, { header: headers });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, filename);
    showToast(`Downloaded updated template: ${filename}`, '✓', 'success');
  };

  // Download Custom Spreadsheet Template containing currently selected schema columns
  const handleDownloadCustomSchemaTemplate = () => {
    if (selectedFields.size === 0) {
      showToast('Select at least one schema column to generate a custom template', '!', 'error');
      return;
    }
    const defs = EXPORT_FIELDS.filter(f => selectedFields.has(f.key));
    const headers = defs.map(f => f.label);

    const sampleRowObj = {};
    defs.forEach(f => {
      switch (f.key) {
        case 'regno': sampleRowObj[f.label] = '2201105199'; break;
        case 'name': sampleRowObj[f.label] = 'Pooja Mohapatra'; break;
        case 'fatherName': sampleRowObj[f.label] = 'Rabindra Mohapatra'; break;
        case 'gender': sampleRowObj[f.label] = 'Female'; break;
        case 'category': sampleRowObj[f.label] = 'General'; break;
        case 'dob': sampleRowObj[f.label] = '2003-05-12'; break;
        case 'degree': sampleRowObj[f.label] = 'B.Tech'; break;
        case 'branch': sampleRowObj[f.label] = 'CSE'; break;
        case 'pathway': sampleRowObj[f.label] = '12th Science (Regular)'; break;
        case 'specialization': sampleRowObj[f.label] = ''; break;
        case 'passYear': sampleRowObj[f.label] = 2026; break;
        case 'graduationDate': sampleRowObj[f.label] = '2026-06-30'; break;
        case 'academicYear': sampleRowObj[f.label] = 4; break;
        case 'degreeStatus': sampleRowObj[f.label] = 'Eligible for Degree'; break;
        case 'tenthPercent': sampleRowObj[f.label] = 91.5; break;
        case 'twelfthPercent': sampleRowObj[f.label] = 88.0; break;
        case 'diplomaPercent': sampleRowObj[f.label] = ''; break;
        case 'cgpa': sampleRowObj[f.label] = 8.78; break;
        case 'bputPercentage': sampleRowObj[f.label] = 82.8; break;
        case 'sem1Sgpa': sampleRowObj[f.label] = 8.50; break;
        case 'sem2Sgpa': sampleRowObj[f.label] = 8.65; break;
        case 'sem3Sgpa': sampleRowObj[f.label] = 8.70; break;
        case 'sem4Sgpa': sampleRowObj[f.label] = 8.80; break;
        case 'sem5Sgpa': sampleRowObj[f.label] = 8.75; break;
        case 'sem6Sgpa': sampleRowObj[f.label] = 8.90; break;
        case 'sem7Sgpa': sampleRowObj[f.label] = 8.85; break;
        case 'sem8Sgpa': sampleRowObj[f.label] = 9.05; break;
        case 'sem9Sgpa': sampleRowObj[f.label] = ''; break;
        case 'sem10Sgpa': sampleRowObj[f.label] = ''; break;
        case 'backlogs': sampleRowObj[f.label] = 0; break;
        case 'historicalBacklogs': sampleRowObj[f.label] = 0; break;
        case 'yearGap': sampleRowObj[f.label] = 0; break;
        case 'status': sampleRowObj[f.label] = 'Placed'; break;
        case 'selection': sampleRowObj[f.label] = 'Tata Consultancy Services'; break;
        case 'pkg': sampleRowObj[f.label] = 7.5; break;
        case 'ctcTier': sampleRowObj[f.label] = 'Dream (6-10 LPA)'; break;
        case 'baseFixedPay': sampleRowObj[f.label] = 7.0; break;
        case 'jobrole': sampleRowObj[f.label] = 'Systems Engineer'; break;
        case 'offerDate': sampleRowObj[f.label] = '2025-09-15'; break;
        case 'offerLetterReleased': sampleRowObj[f.label] = 'Yes'; break;
        case 'hostOrganisation': sampleRowObj[f.label] = 'TCS Innovation Labs'; break;
        case 'placementRiskStatus': sampleRowObj[f.label] = 'Safe'; break;
        case 'companiesApplied': sampleRowObj[f.label] = 3; break;
        case 'gateQualified': sampleRowObj[f.label] = 'No'; break;
        case 'aictePgScholarship': sampleRowObj[f.label] = 'Not Applicable'; break;
        case 'researchPaper': sampleRowObj[f.label] = 'Published (Scopus)'; break;
        case 'thesisTopic': sampleRowObj[f.label] = ''; break;
        case 'facultyEvaluator': sampleRowObj[f.label] = 'Prof. S. Pattnaik'; break;
        case 'internshipsCompleted': sampleRowObj[f.label] = 1; break;
        case 'trainingAttended': sampleRowObj[f.label] = 'AWS Cloud Practitioner Bootcamp'; break;
        case 'skills': sampleRowObj[f.label] = 'Java, React, SQL, Cloud Computing'; break;
        case 'certifications': sampleRowObj[f.label] = 'AWS Certified Developer'; break;
        case 'remarks': sampleRowObj[f.label] = 'Institutional topper candidate'; break;
        case 'mobile': sampleRowObj[f.label] = '9876543299'; break;
        case 'email': sampleRowObj[f.label] = 'pooja.m@bput.ac.in'; break;
        case 'whatsappOptIn': sampleRowObj[f.label] = 'Yes'; break;
        default: sampleRowObj[f.label] = '';
      }
    });

    const ws = XLSX.utils.json_to_sheet([sampleRowObj], { header: headers });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Custom Template');
    const filename = `BPUT_Custom_Template_${Date.now()}.xlsx`;
    XLSX.writeFile(wb, filename);
    showToast(`Downloaded customized template with ${headers.length} columns: ${filename}`, '✓', 'success');
  };

  // Parse numeric mark or null (handles 'NA', 'na', empty strings without converting to 0 or NaN)
  const parseMark = (v) => {
    if (v === null || v === undefined) return null;
    const str = String(v).trim();
    if (!str || str.toUpperCase() === 'NA' || str.toUpperCase() === 'N/A' || str === '-') return null;
    const n = Number(str);
    return isNaN(n) ? null : n;
  };

  // Universal Field Resolver based on fuzzy/alias matching
  const resolveValue = (row, aliases, defaultVal = '') => {
    if (!row || typeof row !== 'object') return defaultVal;
    const keys = Object.keys(row);

    // Exact normalized match first
    for (const alias of aliases) {
      const cleanAlias = alias.toLowerCase().replace(/[\s_\-%/()]+/g, '');
      const foundKey = keys.find(k => k.toLowerCase().replace(/[\s_\-%/()]+/g, '') === cleanAlias);
      if (foundKey && row[foundKey] !== undefined && String(row[foundKey]).trim() !== '') {
        return row[foundKey];
      }
    }

    // Substring match fallback
    for (const alias of aliases) {
      const cleanAlias = alias.toLowerCase().replace(/[\s_\-%/()]+/g, '');
      if (cleanAlias.length < 3) continue;
      const foundKey = keys.find(k => k.toLowerCase().replace(/[\s_\-%/()]+/g, '').includes(cleanAlias));
      if (foundKey && row[foundKey] !== undefined && String(row[foundKey]).trim() !== '') {
        return row[foundKey];
      }
    }

    return defaultVal;
  };

  // Pre-ingestion validation engine with flexible alias mapping & BPUT auto-decoding
  const validateStudentRows = (rawRows, headers) => {
    const seenFileRegs = new Set();
    const seenFileEmails = new Set();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const ALLOWED_BRANCHES = ['CSE', 'ECE', 'EE', 'ME', 'CE'];

    let validCount = 0;
    let invalidCount = 0;
    const missingColumns = [];

    const validatedRows = rawRows.map((row, idx) => {
      const errors = [];

      // Resolve fields via aliases (supports BPUT official columns: Regn Number, Full Name, Parent Dept, etc.)
      const name = String(resolveValue(row, ['full name', 'fullname', 'name', 'student_name', 'student name', 'candidate_name', 'candidate name', 'student', 'Candidate Name', 'Full Name'], '')).trim();
      const regNo = String(resolveValue(row, ['regn number', 'regn no', 'regn', 'registration no', 'registration number', 'reg no', 'roll no', 'roll number', 'rollno', 'regno', 'Regn Number', 'Registration No'], '')).trim();
      let rawBranch = String(resolveValue(row, ['branch', 'parent dept', 'department', 'dept', 'discipline', 'stream', 'Branch', 'Parent Dept'], '')).trim().toUpperCase();
      let email = String(resolveValue(row, ['email address', 'email', 'mail', 'email_id', 'institutional_email', 'Email Address', 'Email'], '')).trim();
      const cgpaStr = resolveValue(row, ['cumulative cgpa', 'cgpa', 'cgpa_score', 'overall_cgpa', 'btech_cgpa', 'Cumulative CGPA', 'CGPA'], '');
      const bputPctRaw = resolveValue(row, ['bput percentage (%)', 'bput percentage', 'bput %', 'percentage', 'BPUT Percentage (%)'], '');
      
      const tenth = parseMark(resolveValue(row, ['10th %', '10th', 'tenth', 'tenth_percent', 'tenth_percentage', 'ssc', '10th %'], null));
      const twelfth = parseMark(resolveValue(row, ['12th %', '12th', 'twelfth', 'twelfth_percent', 'twelfth_percentage', 'hsc', '12th %'], null));
      const diploma = parseMark(resolveValue(row, ['diploma %', 'diploma', 'diploma_percent', 'polytechnic', 'Diploma %'], null));
      
      const status = resolveValue(row, ['placement / offer status', 'placement status', 'offer status', 'status', 'placed_status', 'selection_status', 'Status', 'Placement / Offer Status'], 'Eligible');
      const company = resolveValue(row, ['final placed / target company', 'final placed company', 'placed company', 'company', 'selected_company', 'company_name', 'recruiter', 'selection', 'Final Placed Company', 'Final Placed / Target Company', 'Selected Company'], '');
      const pkg = parseMark(resolveValue(row, ['offered ctc (lpa)', 'offered ctc', 'ctc (lpa)', 'pkg', 'package', 'ctc', 'package_lpa', 'ctc_lpa', 'Offered CTC (LPA)', 'Offered CTC'], 0)) || 0;
      const jobRole = resolveValue(row, ['job role', 'role', 'designation', 'position', 'Job Role'], '');
      const mentor = resolveValue(row, ['faculty evaluator', 'internal thesis guide / supervisor', 'mentor', 'faculty_mentor', 'assigned_mentor', 'Faculty Evaluator', 'Faculty Mentor', 'Supervisor'], '');
      const passYearRaw = resolveValue(row, ['passout year', 'passing year', 'batch year', 'passout_year', 'pass_year', 'batch', 'batch_year', 'Passout Year', 'Batch Year'], '');
      const gradDateRaw = resolveValue(row, ['expected graduation date', 'graduation date', 'passout date', 'grad date', 'Expected Graduation Date', 'Graduation Date'], '');
      const pathwayRaw = resolveValue(row, ['education pathway', 'pathway', 'Education Pathway'], '');
      const gender = resolveValue(row, ['gender', 'sex', 'Gender'], '');
      const category = resolveValue(row, ['category', 'caste', 'Category'], '');
      const fatherName = resolveValue(row, ['father name', 'father_name', 'guardian name', 'parent name', 'Father Name'], '');
      const dob = resolveValue(row, ['date of birth', 'dob', 'birth date', 'Date of Birth'], '');
      const mobile = resolveValue(row, ['mobile no', 'mobile', 'phone', 'contact', 'Mobile No'], '');
      const degreeRaw = resolveValue(row, ['degree', 'program level', 'course', 'Degree', 'Program Level'], '');
      const ctcTier = resolveValue(row, ['ctc tier / category', 'ctc tier', 'tier', 'CTC Tier / Category'], '');
      const baseFixedPay = parseMark(resolveValue(row, ['base fixed pay (lpa)', 'base fixed pay', 'fixed pay', 'base pay', 'Base Fixed Pay (LPA)'], null));
      const offerLetterReleased = resolveValue(row, ['offer letter released', 'offer letter', 'Offer Letter Released'], '');
      const hostOrganisation = resolveValue(row, ['host organisation', 'host organization', 'host org', 'Host Organisation'], '');
      const gateQualified = resolveValue(row, ['gate qualified', 'aicte gate scholarship status', 'gate', 'GATE Qualified'], '');
      const aicteScholarshipRaw = resolveValue(row, ['aicte pg scholarship', 'aicte scholarship', 'gate stipend', 'AICTE PG Scholarship', 'AICTE PG Scholarship (₹12,400/mo)'], '');
      const skills = resolveValue(row, ['technical skills', 'skills', 'skill', 'Technical Skills'], '');
      const industryTraining = resolveValue(row, ['industry training', 'training attended', 'training', 'Industry Training'], '');
      const certifications = resolveValue(row, ['certifications', 'certification', 'Certifications'], '');
      const internshipsCompleted = Number(resolveValue(row, ['internships completed', 'internships', 'Internships Completed'], 0)) || 0;
      const activeBacklogs = Number(resolveValue(row, ['active backlogs', 'backlogs', 'backlog', 'Active Backlogs'], 0)) || 0;
      const historicalBacklogs = Number(resolveValue(row, ['historical backlogs', 'Historical Backlogs'], 0)) || 0;
      const degreeStatus = resolveValue(row, ['degree status', 'degree eligibility status', 'Degree Status'], '');
      const placementRiskStatus = resolveValue(row, ['placement risk status', 'risk status', 'Placement Risk Status'], '');
      const specialization = resolveValue(row, ['m.tech specialization (aicte/bput)', 'mtech specialization', 'specialization', 'M.Tech Specialization (AICTE/BPUT)'], '');
      const thesisTopic = resolveValue(row, ['m.tech dissertation / thesis topic', 'thesis topic', 'dissertation', 'M.Tech Dissertation / Thesis Topic'], '');
      const researchPublication = resolveValue(row, ['mandatory research publication', 'research publication', 'research paper', 'Mandatory Research Publication'], '');
      const remarks = resolveValue(row, ['remarks', 'remark', 'notes', 'Remarks'], '');

      const sem1 = resolveValue(row, ['sem 1 sgpa', 'sem1 sgpa', 'sem 1', 'sgpa 1', 'Sem 1 SGPA'], '');
      const sem2 = resolveValue(row, ['sem 2 sgpa', 'sem2 sgpa', 'sem 2', 'sgpa 2', 'Sem 2 SGPA'], '');
      const sem3 = resolveValue(row, ['sem 3 sgpa', 'sem3 sgpa', 'sem 3', 'sgpa 3', 'Sem 3 SGPA'], '');
      const sem4 = resolveValue(row, ['sem 4 sgpa', 'sem4 sgpa', 'sem 4', 'sgpa 4', 'Sem 4 SGPA'], '');
      const sem5 = resolveValue(row, ['sem 5 sgpa', 'sem5 sgpa', 'sem 5', 'sgpa 5', 'Sem 5 SGPA'], '');
      const sem6 = resolveValue(row, ['sem 6 sgpa', 'sem6 sgpa', 'sem 6', 'sgpa 6', 'Sem 6 SGPA'], '');
      const sem7 = resolveValue(row, ['sem 7 sgpa', 'sem7 sgpa', 'sem 7', 'sgpa 7', 'Sem 7 SGPA'], '');
      const sem8 = resolveValue(row, ['sem 8 sgpa', 'sem8 sgpa', 'sem 8', 'sgpa 8', 'Sem 8 SGPA'], '');
      const sem9 = resolveValue(row, ['sem 9 sgpa (dual degree)', 'sem 9 sgpa', 'sem9 sgpa', 'sem 9', 'sgpa 9', 'Sem 9 SGPA', 'Sem 9 SGPA (Dual Degree)'], '');
      const sem10 = resolveValue(row, ['sem 10 sgpa (dual degree)', 'sem 10 sgpa', 'sem10 sgpa', 'sem 10', 'sgpa 10', 'Sem 10 SGPA', 'Sem 10 SGPA (Dual Degree)'], '');

      // Check required mandatory fields
      if (!name) errors.push('Missing Full Name');
      if (!regNo) errors.push('Missing Registration / Roll No');

      // Auto-decode BPUT Registration attributes
      const decoded = decodeBputRegNo(regNo);

      // Determine program pathways & degree level
      const resolvedDegree = degreeRaw || decoded?.degree || (decoded?.isMTech ? 'M.Tech' : 'B.Tech');
      const isDualDegree = String(resolvedDegree).toLowerCase().includes('dual') ||
                           String(pathwayRaw).toLowerCase().includes('dual') ||
                           String(regNo).startsWith('2217') ||
                           String(regNo).startsWith('2317') ||
                           Boolean(decoded?.isDualDegree);

      const isMTech = String(resolvedDegree).toLowerCase().includes('m.tech') ||
                      String(pathwayRaw).toLowerCase().includes('pg') ||
                      String(regNo).startsWith('2407') ||
                      String(regNo).startsWith('2507') ||
                      Boolean(decoded?.isMTech);

      const isLateral = !isMTech && (
        String(pathwayRaw).toLowerCase().includes('diploma') ||
        String(pathwayRaw).toLowerCase().includes('lateral') ||
        String(regNo).startsWith('232') ||
        String(regNo).startsWith('222') ||
        (diploma != null && diploma > 0 && (twelfth == null || twelfth === 0)) ||
        Boolean(decoded?.sem1and2Exempt)
      );

      const resolvedPathway = pathwayRaw || (
        isLateral ? 'Diploma (Lateral Entry)' :
        isDualDegree ? 'Dual Degree (Continuing)' :
        isMTech ? 'Direct PG (GATE/OJEE)' :
        '12th Science (Regular)'
      );

      // Branch Enforcement (Section 1.4: IT stream dropped from BPUT CUPGS)
      let branch = rawBranch || 'CSE';
      if (
        rawBranch === 'IT' ||
        rawBranch === 'INFORMATION TECHNOLOGY' ||
        rawBranch.includes('INFORMATION TECH') ||
        rawBranch === 'B.TECH IT' ||
        rawBranch === 'BTECH IT'
      ) {
        errors.push("Branch 'IT' has been decommissioned from BPUT CUPGS; allowed branches are strictly: CSE, ECE, EE, ME, CE");
      } else if (rawBranch) {
        if (rawBranch.includes('COMPUTER') || rawBranch === 'CS') branch = 'CSE';
        else if (rawBranch.includes('ELECTRONIC') || rawBranch.includes('ETC')) branch = 'ECE';
        else if (rawBranch.includes('ELECTRICAL') && !rawBranch.includes('ELECTRONIC')) branch = 'EE';
        else if (rawBranch.includes('MECHANICAL')) branch = 'ME';
        else if (rawBranch.includes('CIVIL')) branch = 'CE';

        if (!ALLOWED_BRANCHES.includes(branch)) {
          errors.push(`Invalid Branch '${rawBranch}'. Allowed BPUT branches are strictly: CSE, ECE, EE, ME, CE`);
        }
      }

      // Auto-generate institutional email if missing (so valid student is not blocked)
      if (!email && regNo) {
        email = `${regNo.toLowerCase()}@bput.ac.in`;
      } else if (email && !emailRegex.test(email)) {
        errors.push('Invalid email format');
      }

      // Sequential Semester Grade Fill Rule (Section 1.2: No skipping Semester N before N-1)
      const startSem = isLateral ? 3 : 1;
      const maxSems = isDualDegree ? 10 : (isMTech ? 4 : 8);

      const semValuesMap = {
        1: parseMark(sem1),
        2: parseMark(sem2),
        3: parseMark(sem3),
        4: parseMark(sem4),
        5: parseMark(sem5),
        6: parseMark(sem6),
        7: parseMark(sem7),
        8: parseMark(sem8),
        9: parseMark(sem9),
        10: parseMark(sem10),
      };

      const recordedSgpas = [];
      let previousFilled = true;

      for (let s = startSem; s <= maxSems; s++) {
        const val = semValuesMap[s];
        if (val !== null) {
          if (!previousFilled) {
            errors.push(
              `Sequential Fill Violation: Semester ${s} SGPA cannot be entered until Semester ${s - 1} SGPA is populated.`
            );
          }
          if (val < 0 || val > 10) {
            errors.push(`Semester ${s} SGPA must be between 0.0 and 10.0 (received ${val}).`);
          } else {
            recordedSgpas.push(val);
          }
        } else {
          previousFilled = false;
        }
      }

      // Cumulative CGPA & Official BPUT Percentage Auto-Calculation (Section 1.1)
      let resolvedCgpa = null;
      let resolvedBputPct = null;

      if (recordedSgpas.length > 0) {
        const sum = recordedSgpas.reduce((acc, curr) => acc + curr, 0);
        resolvedCgpa = Math.round((sum / recordedSgpas.length) * 100) / 100;
        // Official BPUT University Formula: (CGPA - 0.5) * 10
        resolvedBputPct = Math.max(0, Math.min(100, Math.round((resolvedCgpa - 0.5) * 1000) / 100));
      } else if (cgpaStr !== '') {
        let cgpaVal = Number(cgpaStr);
        if (isNaN(cgpaVal) || cgpaVal < 0) {
          errors.push('CGPA must be a positive numeric value');
        } else {
          if (cgpaVal > 10) {
            if (cgpaVal <= 100) cgpaVal = Math.round((cgpaVal / 10) * 100) / 100;
            else if (cgpaVal <= 1000) cgpaVal = Math.round((cgpaVal / 100) * 100) / 100;
            else cgpaVal = 7.5;
          }
          resolvedCgpa = cgpaVal;
          resolvedBputPct = bputPctRaw !== '' && !isNaN(Number(bputPctRaw))
            ? Number(bputPctRaw)
            : Math.max(0, Math.min(100, Math.round((cgpaVal - 0.5) * 1000) / 100));
        }
      }

      // Expected Graduation Date Timeline Resolution (Section 1.3)
      const resolvedPassYear = Number(passYearRaw || decoded?.passYear || 2026);
      let resolvedGraduationDate = gradDateRaw ? String(gradDateRaw).split('T')[0] : '';
      if (!resolvedGraduationDate && resolvedPassYear) {
        const gradYear = isDualDegree ? resolvedPassYear + 1 : resolvedPassYear;
        resolvedGraduationDate = `${gradYear}-06-30`;
      }

      // AICTE PG Scholarship Resolution (Section 1.5)
      let resolvedAicteScholarship = aicteScholarshipRaw;
      if (!resolvedAicteScholarship) {
        if (isMTech) {
          const isGate = String(gateQualified).toLowerCase().includes('yes') ||
                         (!isNaN(Number(gateQualified)) && Number(gateQualified) > 0);
          resolvedAicteScholarship = isGate ? 'Active (₹12,400/mo)' : 'Not Applicable';
        } else {
          resolvedAicteScholarship = 'Not Applicable';
        }
      }

      // Duplicate in file check
      const lowerReg = regNo.toLowerCase();
      const lowerEmail = email.toLowerCase();
      if (lowerReg && seenFileRegs.has(lowerReg)) {
        errors.push('Duplicate RegNo in file');
      } else if (lowerReg) {
        seenFileRegs.add(lowerReg);
      }

      if (lowerEmail && seenFileEmails.has(lowerEmail)) {
        errors.push('Duplicate Email in file');
      } else if (lowerEmail) {
        seenFileEmails.add(lowerEmail);
      }

      if (errors.length > 0) {
        invalidCount++;
      } else {
        validCount++;
      }

      return {
        ...row,
        _errors: errors,
        _resolvedName: name || 'Unnamed Student',
        _resolvedRegNo: regNo,
        _resolvedBranch: branch,
        _resolvedEmail: email,
        _resolvedCgpa: resolvedCgpa != null ? resolvedCgpa : 7.0,
        _resolvedBputPct: resolvedBputPct != null ? resolvedBputPct : (resolvedCgpa ? calculateBputPercentage(resolvedCgpa) : 0),
        _resolvedTenth: tenth,
        _resolvedTwelfth: twelfth,
        _resolvedDiploma: diploma,
        _resolvedStatus: status,
        _resolvedCompany: company,
        _resolvedPkg: pkg,
        _resolvedJobRole: jobRole,
        _resolvedMentor: mentor || (branch === 'ME' ? 'Not Assigned' : ''),
        _resolvedPassYear: resolvedPassYear,
        _resolvedGraduationDate: resolvedGraduationDate,
        _resolvedDegree: resolvedDegree,
        _resolvedPathway: resolvedPathway,
        _resolvedGender: gender,
        _resolvedCategory: category,
        _resolvedFatherName: fatherName,
        _resolvedDob: dob,
        _resolvedMobile: mobile,
        _resolvedCtcTier: ctcTier || (pkg >= 10 ? 'Super Dream (10+ LPA)' : pkg >= 6 ? 'Dream (6-10 LPA)' : pkg > 0 ? 'Regular (<6.0 LPA)' : 'Unplaced / In Pipeline'),
        _resolvedBaseFixedPay: baseFixedPay != null ? baseFixedPay : (pkg > 0 ? Math.round(pkg * 0.85 * 100) / 100 : 0),
        _resolvedOfferLetterReleased: offerLetterReleased || (pkg > 0 ? 'Yes (Verified)' : 'NA'),
        _resolvedHostOrg: hostOrganisation || 'CUPGS',
        _resolvedGateQualified: gateQualified || 'No',
        _resolvedAicteScholarship: resolvedAicteScholarship,
        _resolvedSkills: skills,
        _resolvedTraining: industryTraining,
        _resolvedCertifications: certifications,
        _resolvedInternshipsCompleted: internshipsCompleted,
        _resolvedActiveBacklogs: activeBacklogs,
        _resolvedHistoricalBacklogs: historicalBacklogs,
        _resolvedDegreeStatus: degreeStatus || (activeBacklogs > 0 ? `Backlogs Pending (${activeBacklogs})` : 'Eligible for Degree (On Track)'),
        _resolvedPlacementRiskStatus: placementRiskStatus || (activeBacklogs > 0 ? 'Offer at Risk' : 'Safe'),
        _resolvedSpecialization: specialization,
        _resolvedThesisTopic: thesisTopic,
        _resolvedResearchPublication: researchPublication,
        _resolvedRemarks: remarks,
        _resolvedSem1: isLateral ? '' : sem1,
        _resolvedSem2: isLateral ? '' : sem2,
        _resolvedSem3: sem3,
        _resolvedSem4: sem4,
        _resolvedSem5: sem5,
        _resolvedSem6: sem6,
        _resolvedSem7: sem7,
        _resolvedSem8: sem8,
        _resolvedSem9: sem9,
        _resolvedSem10: sem10,
      };
    });

    return {
      validatedRows,
      validCount,
      invalidCount,
      missingColumns,
    };
  };

  const [isDragging, setIsDragging] = useState(false);

  // Universal Workbook Parser for File Upload, Drag & Drop, and 1-Click Presets
  const parseWorkbook = (wb, type) => {
    if (!wb.SheetNames || wb.SheetNames.length === 0) {
      showToast('Uploaded spreadsheet appears empty', '!', 'error');
      return;
    }

    // Parse either the first sheet or combine all master sheets
    let combinedRows = [];
    let allHeaders = new Set();

    wb.SheetNames.forEach(sName => {
      const ws = wb.Sheets[sName];
      const sheetJson = XLSX.utils.sheet_to_json(ws, { defval: '' });
      if (sheetJson && sheetJson.length > 0) {
        sheetJson.forEach(row => {
          combinedRows.push({ ...row, _sheetSource: sName });
          Object.keys(row).forEach(k => allHeaders.add(k));
        });
      }
    });

    if (combinedRows.length === 0) {
      showToast('Uploaded spreadsheet contains no data rows', '!', 'error');
      return;
    }

    const headers = Array.from(allHeaders);
    setPreviewHeaders(headers);
    setCurrentImportType(type);

    if (type === 'students') {
      const { validatedRows, validCount, invalidCount, missingColumns } =
        validateStudentRows(combinedRows, headers);

      setPreviewData(validatedRows);
      setValidationResults({ validCount, invalidCount, missingColumns });

      const sheetInfo = wb.SheetNames.length > 1 ? ` across ${wb.SheetNames.length} sheets (${wb.SheetNames.join(', ')})` : '';
      setPreviewSummary(
        `Validated ${combinedRows.length} records${sheetInfo}: ${validCount} ready for live ingestion, ${invalidCount} flagged/excluded.`
      );
    } else {
      setPreviewData(combinedRows);
      setValidationResults({ validCount: combinedRows.length, invalidCount: 0, missingColumns: [] });
      setPreviewSummary(`Discovered ${combinedRows.length} records ready for ingestion.`);
    }

    // Reset progress bar state
    setIngestionProgress({
      inProgress: false,
      progressPct: 0,
      currentStage: '',
      processedCount: 0,
      totalCount: combinedRows.length,
      isComplete: false,
    });

    setPreviewOpen(true);
  };

  const processFile = (file, type) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        parseWorkbook(wb, type);
      } catch (err) {
        showToast('Failed to parse Excel file: ' + err.message, '!', 'error');
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleFileUpload = (e, type) => {
    const file = e.target.files?.[0];
    if (file) processFile(file, type);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e, type) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processFile(file, type);
    }
  };

  // Commit Ingestion with Live Visual Progress Bar
  const handleConfirmIngestion = async () => {
    if (currentImportType === 'students') {
      const validRows = previewData.filter(r => !r._errors || r._errors.length === 0);
      const totalValid = validRows.length;
      if (totalValid === 0) return;

      setIngestionProgress({
        inProgress: true,
        progressPct: 5,
        currentStage: 'Stage 1/4: Normalizing student records & calculating BPUT scores...',
        processedCount: 0,
        totalCount: totalValid,
        isComplete: false,
      });

      const parsed = validRows.map((row, idx) => {
        const regNo = String(row._resolvedRegNo || `22000${idx}`).trim();
        const rawCgpa = row._resolvedCgpa !== '' ? Number(row._resolvedCgpa) : 7.0;
        const bputPct = row._resolvedBputPct ?? calculateBputPercentage(rawCgpa);

        return {
          id: Date.now() + idx,
          name: row._resolvedName,
          regno: regNo,
          branch: row._resolvedBranch,
          degree: row._resolvedDegree,
          pathway: row._resolvedPathway,
          passYear: Number(row._resolvedPassYear),
          dob: row._resolvedDob || row['DOB'] || row['dob'] || '',
          mobile: String(row._resolvedMobile || row['Mobile'] || row['mobile'] || ''),
          email: row._resolvedEmail,
          tenth: row._resolvedTenth,
          twelfth: row._resolvedTwelfth,
          diploma: row._resolvedDiploma,
          cgpa: rawCgpa,
          bputPercentage: bputPct,
          gap: Number(row['Year Gap'] || row['year_gap'] || row['Total Gap (Years)'] || 0),
          backlog: row._resolvedActiveBacklogs,
          activeBacklogs: row._resolvedActiveBacklogs,
          historicalBacklogs: row._resolvedHistoricalBacklogs,
          status: row._resolvedStatus,
          skills: row._resolvedSkills || row['Skills'] || row['skills'] || '',
          trainingAttended: row._resolvedTraining || row['Training'] || row['training'] || '',
          selection: row._resolvedCompany,
          pkg: Number(row._resolvedPkg),
          jobrole: row._resolvedJobRole,
          pdate: row['Offer Date'] || row['offer_date'] || '',
          companiesApplied: Number(row['Companies Applied'] || 0),
          gender: row._resolvedGender,
          category: row._resolvedCategory,
          fatherName: row._resolvedFatherName,
          ctcTier: row._resolvedCtcTier,
          baseFixedPay: row._resolvedBaseFixedPay,
          offerLetterReleased: row._resolvedOfferLetterReleased,
          hostOrganisation: row._resolvedHostOrg,
          facultyEvaluator: row._resolvedMentor,
          mentor: row._resolvedMentor,
          specialization: row._resolvedSpecialization,
          gateQualified: row._resolvedGateQualified,
          certifications: row._resolvedCertifications,
          internshipsCompleted: row._resolvedInternshipsCompleted,
          degreeStatus: row._resolvedDegreeStatus,
          placementRiskStatus: row._resolvedPlacementRiskStatus,
          thesisTopic: row._resolvedThesisTopic,
          researchPublication: row._resolvedResearchPublication,
          remarks: row._resolvedRemarks,
          sem1Sgpa: row._resolvedSem1,
          sem2Sgpa: row._resolvedSem2,
          sem3Sgpa: row._resolvedSem3,
          sem4Sgpa: row._resolvedSem4,
          sem5Sgpa: row._resolvedSem5,
          sem6Sgpa: row._resolvedSem6,
          sem7Sgpa: row._resolvedSem7,
          sem8Sgpa: row._resolvedSem8,
          sem9Sgpa: row._resolvedSem9 || '',
          sem10Sgpa: row._resolvedSem10 || '',
          graduationDate: row._resolvedGraduationDate || '',
          educationPathway: row._resolvedPathway || '',
          aictePgScholarship: row._resolvedAicteScholarship || '',
        };
      });

      // Sequential batch chunks with live visual progress
      const chunkSize = 25;
      const totalChunks = Math.ceil(parsed.length / chunkSize);

      for (let c = 0; c < totalChunks; c++) {
        const chunk = parsed.slice(c * chunkSize, (c + 1) * chunkSize);
        const stageNum = c === 0 ? '2/4' : c === totalChunks - 1 ? '4/4' : '3/4';
        const pct = Math.min(95, Math.round(((c + 1) / totalChunks) * 90) + 5);

        setIngestionProgress(prev => ({
          ...prev,
          progressPct: pct,
          currentStage: `Stage ${stageNum}: Ingesting batch chunk ${c + 1} of ${totalChunks} (${chunk.length} profiles)...`,
          processedCount: Math.min(totalValid, (c + 1) * chunkSize),
        }));

        await importStudentsBatch(chunk);
        // Small delay for smooth visual feedback in the UI
        await new Promise(r => setTimeout(r, 120));
      }

      setIngestionProgress({
        inProgress: false,
        progressPct: 100,
        currentStage: '✓ Ingestion successfully completed! Registry is up to date.',
        processedCount: totalValid,
        totalCount: totalValid,
        isComplete: true,
      });

      showToast(`Successfully ingested ${totalValid} student profiles!`, '✓', 'success');
    } else if (currentImportType === 'placement') {
      let updatedCount = 0;
      setIngestionProgress({
        inProgress: true,
        progressPct: 20,
        currentStage: 'Stage 1/2: Processing placement offers & updating candidate profiles...',
        processedCount: 0,
        totalCount: previewData.length,
        isComplete: false,
      });

      for (let i = 0; i < previewData.length; i++) {
        const row = previewData[i];
        const regNo = String(
          resolveValue(row, ['registration no', 'reg no', 'regno', 'regn number', 'regn no', 'Registration No', 'Regn Number', 'Roll No'], '')
        ).trim();

        if (!regNo) continue;
        const targetStudent = students.find(
          s => String(s.regno || s.regNo || '').trim().toLowerCase() === regNo.toLowerCase()
        );

        const company = String(resolveValue(row, ['selected company', 'company', 'recruiter', 'Selected Company', 'Company Name'], '')).trim();
        const pkgRaw = parseMark(resolveValue(row, ['offered ctc lpa', 'offered ctc (lpa)', 'ctc', 'offered ctc', 'Offered CTC LPA', 'Offered CTC (LPA)'], 0));
        const role = String(resolveValue(row, ['job role', 'role', 'designation', 'Job Role'], '')).trim();
        const offerDate = String(resolveValue(row, ['offer date', 'date', 'Offer Date'], '')).trim();
        const ctcTier = String(resolveValue(row, ['ctc tier / category', 'ctc tier', 'tier', 'CTC Tier / Category'], '')).trim();
        const baseFixedPay = parseMark(resolveValue(row, ['base fixed pay lpa', 'base fixed pay (lpa)', 'base fixed pay', 'Base Fixed Pay LPA', 'Base Fixed Pay (LPA)'], null));
        const offerLetter = String(resolveValue(row, ['offer letter released', 'offer letter', 'Offer Letter Released'], 'Yes')).trim();
        const hostOrg = String(resolveValue(row, ['host organisation', 'host organization', 'Host Organisation'], '')).trim();
        const status = String(resolveValue(row, ['placement status', 'status', 'Placement Status'], 'Confirmed Offer (Placed)')).trim();
        const remarks = String(resolveValue(row, ['remarks', 'notes', 'Remarks'], '')).trim();

        if (targetStudent) {
          await updateStudent(targetStudent.id, {
            selection: company || targetStudent.selection,
            selectedCompany: company || targetStudent.selectedCompany,
            pkg: pkgRaw != null ? Number(pkgRaw) : targetStudent.pkg,
            offeredCTC: pkgRaw != null ? Number(pkgRaw) : targetStudent.offeredCTC,
            jobrole: role || targetStudent.jobrole,
            jobRole: role || targetStudent.jobRole,
            pdate: offerDate || targetStudent.pdate,
            offerDate: offerDate || targetStudent.offerDate,
            ctcTier: ctcTier || (pkgRaw >= 10 ? 'Super Dream' : pkgRaw >= 6 ? 'Dream' : 'Regular'),
            baseFixedPay: baseFixedPay != null ? Number(baseFixedPay) : targetStudent.baseFixedPay,
            offerLetterReleased: offerLetter || targetStudent.offerLetterReleased,
            hostOrganisation: hostOrg || targetStudent.hostOrganisation,
            status: status || 'Placed',
            remarks: remarks || targetStudent.remarks,
          });
          updatedCount++;
        }

        const pct = Math.round(((i + 1) / previewData.length) * 100);
        setIngestionProgress(prev => ({
          ...prev,
          progressPct: pct,
          processedCount: i + 1,
        }));
      }

      setIngestionProgress({
        inProgress: false,
        progressPct: 100,
        currentStage: `✓ Successfully synchronized placement records for ${updatedCount} candidates!`,
        processedCount: previewData.length,
        totalCount: previewData.length,
        isComplete: true,
      });
      showToast(`Successfully updated placement records for ${updatedCount} candidate(s)!`, '✓', 'success');
    } else if (currentImportType === 'internships') {
      let count = 0;
      for (const row of previewData) {
        let internBranch = String(resolveValue(row, ['branch', 'dept', 'Branch'], 'CSE')).toUpperCase().trim();
        if (internBranch === 'IT' || internBranch === 'INFORMATION TECHNOLOGY') {
          internBranch = 'CSE'; // Decommissioned IT stream maps to parent CSE
        }
        await addInternship({
          name: resolveValue(row, ['student name', 'name', 'Student Name', 'Candidate Name'], ''),
          regno: String(resolveValue(row, ['registration no', 'reg no', 'regno', 'Registration No', 'Regn Number'], '')).trim(),
          branch: internBranch,
          company: resolveValue(row, ['company name', 'company', 'Company Name', 'Company'], ''),
          role: resolveValue(row, ['role / domain', 'role', 'domain', 'Role / Domain', 'Job Role'], 'Intern'),
          type: resolveValue(row, ['internship type', 'type', 'Internship Type', 'Type'], 'Paid'),
          stipend: Number(parseMark(resolveValue(row, ['monthly stipend (inr)', 'monthly stipend', 'stipend', 'Monthly Stipend (INR)', 'Stipend'], 0)) || 0),
          start: resolveValue(row, ['start date', 'start', 'Start Date'], ''),
          end: resolveValue(row, ['end date', 'end', 'End Date'], ''),
          duration: resolveValue(row, ['duration', 'Duration'], '2 Months'),
          workMode: resolveValue(row, ['work mode', 'mode', 'Work Mode'], 'On-site'),
          location: resolveValue(row, ['location', 'Location'], 'Bhubaneswar'),
          mentor: resolveValue(row, ['faculty mentor / supervisor', 'faculty mentor', 'mentor', 'Faculty Mentor / Supervisor', 'Mentor'], ''),
          status: resolveValue(row, ['status', 'Status'], 'Active'),
          skills: resolveValue(row, ['skills acquired', 'skills', 'Skills Acquired', 'Technical Skills'], ''),
        });
        count++;
      }
      showToast(`Imported ${count} internship engagements`, '✓', 'success');
    } else if (currentImportType === 'drives') {
      let count = 0;
      for (const row of previewData) {
        let eligibleBranches = resolveValue(row, ['eligible branches', 'branches', 'Eligible Branches'], 'CSE, ECE, EE, ME, CE');
        if (eligibleBranches.includes('IT')) {
          eligibleBranches = eligibleBranches.replace(/\bIT\b/g, '').replace(/,\s*,/g, ',').replace(/^,\s*|,\s*$/g, '').trim();
          if (!eligibleBranches) eligibleBranches = 'CSE, ECE, EE, ME, CE';
        }
        if (eligibleBranches.toLowerCase().includes('all')) {
          eligibleBranches = 'CSE, ECE, EE, ME, CE';
        }
        await addDrive({
          company: resolveValue(row, ['company name', 'company', 'Company Name', 'Company'], ''),
          jobTitle: resolveValue(row, ['job role / designation', 'job role', 'role', 'designation', 'Job Role / Designation'], 'Software Engineer'),
          date: resolveValue(row, ['drive date', 'date', 'Drive Date'], ''),
          pkg: String(resolveValue(row, ['offered ctc (lpa)', 'offered ctc', 'ctc', 'Offered CTC (LPA)', 'Offered CTC'], '6.0')),
          salaryPackage: resolveValue(row, ['salary package range', 'package', 'salary package', 'Salary Package Range'], ''),
          cgpa: String(resolveValue(row, ['minimum cgpa cutoff', 'min cgpa', 'cgpa', 'Minimum CGPA Cutoff', 'Min CGPA'], '6.5')),
          branches: eligibleBranches,
          qualification: resolveValue(row, ['required degree / qualification', 'degree', 'qualification', 'Required Degree / Qualification'], 'B.Tech'),
          mode: resolveValue(row, ['selection mode / venue', 'work mode', 'mode', 'Selection Mode / Venue'], 'On-Campus'),
          location: resolveValue(row, ['job location', 'location', 'Job Location'], 'Bhubaneswar'),
          applicationDeadline: resolveValue(row, ['application deadline', 'deadline', 'Application Deadline'], ''),
          status: resolveValue(row, ['drive status', 'status', 'Drive Status'], 'Upcoming'),
          notes: resolveValue(row, ['drive instructions & notes', 'notes', 'instructions', 'Drive Instructions & Notes'], ''),
        });
        count++;
      }
      showToast(`Imported ${count} recruitment drives`, '✓', 'success');
    }
  };

  // Trigger Universal Dataset Export Modal
  const handleOpenExportModal = () => {
    if (selectedFields.size === 0) {
      showToast('Select at least one column to export', '!', 'error');
      return;
    }
    setExportModalOpen(true);
  };

  const selectedExportDefinitions = EXPORT_FIELDS.filter(f => selectedFields.has(f.key));

  return (
    <div className="page active" id="page-import">
      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--border-light)', paddingBottom: '12px', overflowX: 'auto' }}>
        <button
          className={`btn btn-sm ${activeTab === 'students' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => handleTabChange('students')}
        >
          Import Students
        </button>
        <button
          className={`btn btn-sm ${activeTab === 'placement' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => handleTabChange('placement')}
        >
          Import Placements
        </button>
        <button
          className={`btn btn-sm ${activeTab === 'internships' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => handleTabChange('internships')}
        >
          Import Internships
        </button>
        <button
          className={`btn btn-sm ${activeTab === 'drives' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => handleTabChange('drives')}
        >
          Import Drives
        </button>
        <button
          className={`btn btn-sm ${activeTab === 'export' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => handleTabChange('export')}
          style={activeTab === 'export' ? { background: 'linear-gradient(135deg, #873731 0%, #a0433c 100%)', color: '#fff', fontWeight: 800 } : { fontWeight: 700 }}
        >
          Universal Column Exporter
        </button>
      </div>

      {/* Hidden File Input for uploading */}
      <input
        type="file"
        ref={fileInputRef}
        accept=".xlsx, .xls, .csv"
        style={{ display: 'none' }}
        onChange={e => handleFileUpload(e, activeTab)}
      />

      {/* Tab 1: Student Import */}
      {activeTab === 'students' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Bulk Student Profile Ingestion with Data Validation</div>
              <div className="card-subtitle">
                Ingests batch student records with pre-validation of required columns, email syntax, and duplicate checks
              </div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => handleDownloadTemplate('students')}>
              Download Template
            </button>
          </div>

          <div
            className="upload-zone"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, 'students')}
            style={{
              border: isDragging ? '2.5px dashed var(--konark-red)' : '2px dashed var(--border-strong)',
              borderRadius: 'var(--radius-lg)',
              padding: '48px 20px',
              textAlign: 'center',
              cursor: 'pointer',
              background: isDragging ? 'rgba(200, 150, 62, 0.16)' : 'var(--surface-alt)',
              boxShadow: isDragging ? '0 0 20px rgba(135, 55, 49, 0.25)' : 'none',
              transform: isDragging ? 'scale(1.01)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>
              'Drop File Here'
            </div>
            <div className="upload-title" style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 800, color: 'var(--konark-red)' }}>
              {isDragging ? 'Release to Drop Spreadsheet Here' : 'Drag & Drop Student Excel (.xlsx, .xls, .csv)'}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '6px' }}>
              or click to browse from local workstation. Automatic BPUT validation, RegNo decoding, and CTC tier categorization will be performed.
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Placement Import */}
      {activeTab === 'placement' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Placement Offers Ingestion</div>
              <div className="card-subtitle">Bulk update candidate recruitment offers and compensation packages</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => handleDownloadTemplate('placement')}>
              Download Template
            </button>
          </div>

          <div
            className="upload-zone"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, 'placement')}
            style={{
              border: isDragging ? '2.5px dashed var(--konark-red)' : '2px dashed var(--border-strong)',
              borderRadius: 'var(--radius-lg)',
              padding: '48px 20px',
              textAlign: 'center',
              cursor: 'pointer',
              background: isDragging ? 'rgba(200, 150, 62, 0.16)' : 'var(--surface-alt)',
              boxShadow: isDragging ? '0 0 20px rgba(135, 55, 49, 0.25)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            
            <div className="upload-title" style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 800 }}>
              {isDragging ? 'Release to Drop Placement Offers' : 'Upload Placement Offers Spreadsheet'}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Drag &amp; drop or click to browse. Maps confirmed recruitment offers &amp; CTC to student registration numbers.
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Internship Import */}
      {activeTab === 'internships' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Internships Ingestion</div>
              <div className="card-subtitle">Import industrial training engagements and monthly stipends</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => handleDownloadTemplate('internships')}>
              Download Template
            </button>
          </div>

          <div
            className="upload-zone"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, 'internships')}
            style={{
              border: isDragging ? '2.5px dashed var(--konark-red)' : '2px dashed var(--border-strong)',
              borderRadius: 'var(--radius-lg)',
              padding: '48px 20px',
              textAlign: 'center',
              cursor: 'pointer',
              background: isDragging ? 'rgba(200, 150, 62, 0.16)' : 'var(--surface-alt)',
              boxShadow: isDragging ? '0 0 20px rgba(135, 55, 49, 0.25)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            
            <div className="upload-title" style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 800 }}>
              {isDragging ? 'Release to Drop Internships' : 'Upload Internships Spreadsheet'}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Supports paid/unpaid training programs, mentor assignments, and roles
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Drives Import */}
      {activeTab === 'drives' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Recruitment Drives Ingestion</div>
              <div className="card-subtitle">Bulk schedule upcoming campus placement drives</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => handleDownloadTemplate('drives')}>
              Download Template
            </button>
          </div>

          <div
            className="upload-zone"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, 'drives')}
            style={{
              border: isDragging ? '2.5px dashed var(--konark-red)' : '2px dashed var(--border-strong)',
              borderRadius: 'var(--radius-lg)',
              padding: '48px 20px',
              textAlign: 'center',
              cursor: 'pointer',
              background: isDragging ? 'rgba(200, 150, 62, 0.16)' : 'var(--surface-alt)',
              boxShadow: isDragging ? '0 0 20px rgba(135, 55, 49, 0.25)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            
            <div className="upload-title" style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 800 }}>
              {isDragging ? 'Release to Drop Recruitment Drives' : 'Upload Recruitment Drives Spreadsheet'}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Import drive dates, offered CTCs, eligibility cutoffs, and participating branches
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Universal Schema Exporter */}
      {activeTab === 'export' && (
        <div className="card">
          <div className="card-header" style={{ alignItems: 'flex-start' }}>
            <div>
              <div className="card-title">
                Universal Column Exporter (Excel, Word, PDF)
              </div>
              <div className="card-subtitle">
                Select tailored schema attributes to generate official documents with exact layouts, university letterhead, and verified database attributes.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => applyPreset('all')}
                title={`Select all ${EXPORT_FIELDS.length} available columns`}
              >
                All Schema ({EXPORT_FIELDS.length})
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => applyPreset('academic')}
                title="Select Identity, Academic Progression, and SGPA columns"
              >
                Academic Dossier
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => applyPreset('placement')}
                title="Select Placement, Recruiter, and CTC metrics"
              >
                Placement &amp; CTC
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => applyPreset('research')}
                title="Select Research, Gate, Mentor, and Skills"
              >
                Research &amp; PG
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => applyPreset('none')}
                style={{ color: '#be123c', borderColor: '#fca5a5' }}
              >
                Deselect All
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDownloadCustomSchemaTemplate}
                title="Download an Excel template containing all currently selected columns"
                style={{ borderColor: 'var(--konark-gold)', color: 'var(--konark-red)', fontWeight: 700 }}
              >
                Download Selected Template ({selectedFields.size})
              </button>
            </div>
          </div>

          {/* Export Scope Selector Banner (Shown especially when jumped from Students registry) */}
          {passedSelectedIds && passedSelectedIds.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                background: 'rgba(200, 150, 62, 0.1)',
                border: '1.5px solid var(--konark-gold)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '20px',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                
                <div>
                  <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--konark-red)' }}>
                    Export Scope: {exportScope === 'selected' ? `Targeting ${passedSelectedIds.length} Candidate(s) Selected from Students Database` : `Targeting All Enrolled Students (${students.length} Total Records)`}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {exportScope === 'selected'
                      ? `Output will include only the ${passedSelectedIds.length} candidate profiles you chose on the previous screen.`
                      : `Output will encompass the full active student registry across all batches and branches.`}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${exportScope === 'selected' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setExportScope('selected')}
                  style={{ fontWeight: 700 }}
                >
                  ✓ Selected Candidates ({passedSelectedIds.length})
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${exportScope === 'all' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setExportScope('all')}
                  style={{ fontWeight: 700 }}
                >
                  All Candidates ({students.length})
                </button>
              </div>
            </div>
          )}

          {/* Categorized Schema Selection Sections */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
            {EXPORT_FIELD_CATEGORIES.map(category => {
              const categoryFields = EXPORT_FIELDS.filter(f => f.category === category);
              const selectedCount = categoryFields.filter(f => selectedFields.has(f.key)).length;
              const allCategorySelected = selectedCount === categoryFields.length && categoryFields.length > 0;

              return (
                <div
                  key={category}
                  style={{
                    background: 'var(--surface-alt)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    padding: '16px 18px',
                  }}
                >
                  {/* Category Header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '14px',
                      paddingBottom: '10px',
                      borderBottom: '1px solid rgba(0,0,0,0.06)',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 800, fontSize: '14px', color: 'var(--konark-red)' }}>
                        {category}
                      </span>
                      <span
                        className="tag"
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          background: selectedCount > 0 ? 'rgba(200, 150, 62, 0.18)' : 'rgba(0,0,0,0.05)',
                          color: selectedCount > 0 ? 'var(--konark-red)' : 'var(--text-muted)',
                        }}
                      >
                        {selectedCount} of {categoryFields.length} selected
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ fontSize: '11px', padding: '3px 8px', height: 'auto' }}
                        onClick={() => allCategorySelected ? deselectCategoryFields(category) : selectCategoryFields(category)}
                      >
                        {allCategorySelected ? 'Deselect Category' : 'Select All in Category'}
                      </button>
                    </div>
                  </div>

                  {/* Columns Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {categoryFields.map(f => {
                      const isChecked = selectedFields.has(f.key);

                      return (
                        <label
                          key={f.key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            userSelect: 'none',
                            padding: '8px 12px',
                            borderRadius: 'var(--radius-sm)',
                            background: isChecked ? 'rgba(200, 150, 62, 0.12)' : 'var(--surface)',
                            border: isChecked ? '1px solid var(--konark-gold)' : '1px solid var(--border-light)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleField(f.key)}
                            style={{ accentColor: 'var(--konark-red)', cursor: 'pointer', width: '15px', height: '15px' }}
                          />
                          <span style={{ fontWeight: isChecked ? 700 : 500, color: 'var(--text-main)', flex: 1 }}>
                            {f.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky Summary & Export Action Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              flexWrap: 'wrap',
              padding: '16px 20px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-alt)',
              border: '1.5px solid var(--border)',
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--text-main)' }}>
                Ready to Export: <strong>{datasetToExport.length} candidate records</strong> with <strong>{selectedFields.size} schema columns</strong>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Multi-format support: Excel (.xlsx) data grid, MS Word (.docx) letterhead table, and Adobe PDF (.pdf) print report
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleDownloadCustomSchemaTemplate}
                disabled={selectedFields.size === 0}
                style={{
                  fontWeight: 700,
                  padding: '10px 18px',
                  borderColor: 'var(--konark-gold)',
                  color: 'var(--konark-red)',
                }}
              >
                Download Template (.xlsx)
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleOpenExportModal}
                disabled={selectedFields.size === 0 || datasetToExport.length === 0}
                style={{
                  fontWeight: 800,
                  padding: '10px 22px',
                  boxShadow: '0 4px 14px rgba(135, 55, 49, 0.3)',
                }}
              >
                Export Dataset ({selectedFields.size} Fields Selected)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-Ingestion Validation Modal */}
      <ImportPreviewModal
        isOpen={previewOpen}
        onClose={() => {
          setPreviewOpen(false);
          setIngestionProgress({
            inProgress: false,
            progressPct: 0,
            currentStage: '',
            processedCount: 0,
            totalCount: 0,
            isComplete: false,
          });
        }}
        data={previewData}
        headers={previewHeaders}
        summary={previewSummary}
        validationResults={validationResults}
        onConfirm={handleConfirmIngestion}
        ingestionProgress={ingestionProgress}
      />

      {/* Universal Multi-Format Exporter Modal */}
      <ExportOptionsModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        data={datasetToExport}
        fieldDefinitions={selectedExportDefinitions}
        title="Biju Patnaik University of Technology (BPUT), Odisha"
        subtitle="Centre for UG & PG Studies (CUPGS) — Comprehensive Institutional Registry Export"
        filenamePrefix="BPUT_Custom_Registry"
        sheetName="Custom Export"
        onSuccess={(fmt, count) =>
          showToast(`Generated ${fmt.toUpperCase()} dataset with ${count} records`, '✓', 'success')
        }
      />
    </div>
  );
}

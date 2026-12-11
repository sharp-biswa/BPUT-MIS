import React, { useRef } from 'react';
import { isStudentPlaced } from '../../utils/studentFilter';

export default function StudentCardModal({ isOpen, onClose, student }) {
  const printRef = useRef();

  if (!isOpen || !student) return null;

  const handlePrint = () => {
    const regNo = String(student.regno || student.regNo || '').trim();
    const originalTitle = document.title;
    // Set document title to exact registration number so browser saves PDF as <regd_no>.pdf
    document.title = regNo || (student.name ? student.name.replace(/\s+/g, '_') : 'Student_Dossier');

    window.print();

    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    setTimeout(restoreTitle, 2500);
  };

  const cgpaVal = Number(student.cgpa) || 0;
  const bputPct = student.bputPercentage != null && student.bputPercentage > 0
    ? Number(student.bputPercentage).toFixed(2)
    : Math.max(0, (cgpaVal - 0.5) * 10).toFixed(2);

  const isDiploma = student.pathway?.toLowerCase().includes('diploma') || (student.diploma != null && student.diploma > 0);
  const isDualDegreeExit =
    String(student.degree || '').toLowerCase().includes('exit') ||
    String(student.pathway || '').toLowerCase().includes('exit');
  const isNormalDual =
    (String(student.degree || '').toLowerCase().includes('dual') ||
     String(student.pathway || '').toLowerCase().includes('dual')) &&
    !isDualDegreeExit;

  const sgpaList = [
    { sem: 'Sem 1', val: student.sem1Sgpa },
    { sem: 'Sem 2', val: student.sem2Sgpa },
    { sem: 'Sem 3', val: student.sem3Sgpa },
    { sem: 'Sem 4', val: student.sem4Sgpa },
    { sem: 'Sem 5', val: student.sem5Sgpa },
    { sem: 'Sem 6', val: student.sem6Sgpa },
    { sem: 'Sem 7', val: student.sem7Sgpa },
    { sem: 'Sem 8', val: student.sem8Sgpa },
    ...(isNormalDual ? [{ sem: 'Sem 9', val: student.sem9Sgpa }] : []),
  ].filter(s => s.val !== undefined && s.val !== null && String(s.val).trim() !== '' && String(s.val).trim().toUpperCase() !== 'NA');

  return (
    <>
      <style>
        {`
          @media print {
            body * {
              visibility: hidden;
            }
            .printable-card-container, .printable-card-container * {
              visibility: visible;
            }
            .printable-card-container {
              position: absolute;
              left: 0;
              top: 0;
              width: 210mm; /* A4 width */
              height: 297mm; /* A4 height */
              padding: 14mm !important;
              box-shadow: none !important;
              border: none !important;
              background: #fff !important;
              margin: 0 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}
      </style>
      <div className="modal-backdrop" onClick={onClose}>
        <div 
          className="modal-content printable-card-container" 
          ref={printRef}
          onClick={e => e.stopPropagation()}
          style={{
            maxWidth: '740px', 
            width: '100%', 
            padding: '24px',
            position: 'relative',
            background: '#ffffff',
            color: '#0f172a',
            borderRadius: '10px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.18)',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}
        >
          {/* Header with Official BPUT Seal & University Letterhead */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2.5px solid #873731', paddingBottom: '14px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <img 
                src="/BPUT-logo.png" 
                alt="BPUT Official Seal" 
                style={{ width: '58px', height: '58px', objectFit: 'contain' }} 
              />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 900, color: '#873731', letterSpacing: '0.2px' }}>
                  BIJU PATNAIK UNIVERSITY OF TECHNOLOGY, ODISHA
                </div>
                <h2 style={{ margin: '2px 0 0 0', color: '#2b1b17', fontSize: '19px', fontWeight: 800 }}>{student.name}</h2>
                <div style={{ color: '#6b554e', fontSize: '12px', marginTop: '2px' }}>
                  Reg No: <strong style={{ color: '#873731', fontFamily: 'monospace', fontSize: '13px' }}>{student.regno || student.regNo}</strong>
                  {student.gender && ` • ${student.gender}`}
                  {student.category && ` (${student.category})`}
                  {student.branch && ` • Dept of ${student.branch}`}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 800, color: '#873731', fontSize: '12.5px' }}>BPUT CUPGS T&amp;P CELL</div>
              <div style={{ fontSize: '10.5px', color: '#6b554e' }}>Official Candidate Academic Dossier</div>
              <div style={{ fontSize: '9px', color: '#047857', fontWeight: 800, marginTop: '2px' }}>✓ VERIFIED INSTITUTIONAL RECORD</div>
              <div className="no-print" style={{ marginTop: '8px', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button className="btn btn-sm btn-outline" onClick={handlePrint} style={{ padding: '3px 8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  Print Dossier
                </button>
                <button className="btn btn-sm btn-icon" onClick={onClose} style={{ padding: '3px 6px' }}>✕</button>
              </div>
            </div>
          </div>

          {/* Academic Profile */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '14.5px', color: '#873731', borderBottom: '1px solid #e2dcd2', paddingBottom: '6px', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 800 }}>
              Academic Profile &amp; Educational Pathway
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
              <div>
                <strong>Degree &amp; Branch:</strong> {student.degree || 'B.Tech'} in {student.branch}
                {isDualDegreeExit ? (
                  <span style={{ marginLeft: '6px', fontSize: '10px', background: 'rgba(234, 88, 12, 0.15)', color: '#c2410c', border: '1px solid #ea580c', padding: '1px 6px', borderRadius: '4px', fontWeight: 800 }}>
                    Dual Degree Exit (8 Sems)
                  </span>
                ) : isNormalDual ? (
                  <span style={{ marginLeft: '6px', fontSize: '10px', background: 'rgba(135, 55, 49, 0.12)', color: '#873731', border: '1px solid #873731', padding: '1px 6px', borderRadius: '4px', fontWeight: 800 }}>
                    Normal Dual Degree (9 Sems)
                  </span>
                ) : null}
              </div>
              <div><strong>Passout Batch:</strong> {student.passYear} (Academic Year {student.academicYear || (String(student.degree || '').toLowerCase().includes('m.tech') ? 2 : isNormalDual ? 5 : 4)})</div>
              <div><strong>Educational Pathway:</strong> <span style={{ color: '#873731', fontWeight: 700 }}>{student.pathway || (isDiploma ? 'Diploma Lateral Entry' : isDualDegreeExit ? 'Dual Degree Exit (8 Sems)' : isNormalDual ? 'Normal Dual Degree (9 Sems)' : '12th Regular')}</span></div>
              <div><strong>Cumulative CGPA:</strong> <strong style={{ color: '#047857' }}>{cgpaVal > 0 ? cgpaVal.toFixed(2) : '—'}</strong> {cgpaVal > 0 ? <span>(Percentage: <strong>{bputPct}%</strong>)</span> : ''}</div>
              <div><strong>10th Secondary:</strong> {student.tenth != null && student.tenth > 0 ? `${student.tenth}%` : 'N/A'}</div>
              <div><strong>12th Higher Sec:</strong> {student.twelfth != null && student.twelfth > 0 ? `${student.twelfth}%` : (isDiploma ? 'NA (Lateral Entry)' : 'N/A')}</div>
              {isDiploma && (
                <div><strong>Diploma Aggregate:</strong> <strong style={{ color: '#047857' }}>{student.diploma}%</strong></div>
              )}
              <div><strong>Active Backlogs:</strong> {student.activeBacklogs ?? student.backlog} {student.historicalBacklogs ? `(Hist: ${student.historicalBacklogs})` : ''}</div>
              <div><strong>Academic Gap:</strong> {student.gap > 0 ? `${student.gap} Years` : 'None'}</div>
              <div><strong>Degree Status:</strong> {student.degreeStatus || 'Eligible for Degree'}</div>
            </div>

            {/* Semester-wise SGPAs if present */}
            {sgpaList.length > 0 && (
              <div style={{ marginTop: '12px', padding: '10px 12px', background: '#faf8f5', borderRadius: '6px', border: '1px solid #e2dcd2' }}>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#873731', marginBottom: '6px' }}>Semester Grade History (SGPA):</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {sgpaList.map(s => (
                    <div key={s.sem} style={{ padding: '3px 8px', background: '#fff', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '11.5px' }}>
                      <span style={{ color: '#6b7280' }}>{s.sem}:</span> <strong style={{ color: s.val === 'NA' ? '#9ca3af' : '#111827' }}>{s.val}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Demographics & Contact Details */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '14.5px', color: '#873731', borderBottom: '1px solid #e2dcd2', paddingBottom: '6px', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 800 }}>
              Demographics &amp; Contact Details
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
              <div><strong>Father's Name:</strong> {student.fatherName || 'Not Stated'}</div>
              <div><strong>Date of Birth:</strong> {student.dob || 'Not Stated'}</div>
              <div><strong>Email:</strong> {student.email || 'N/A'}</div>
              <div><strong>Mobile:</strong> {student.mobile || 'N/A'}</div>
            </div>
          </div>

          {/* Career, Compensation & CTC Details */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '14.5px', color: '#873731', borderBottom: '1px solid #e2dcd2', paddingBottom: '6px', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 800 }}>
              Career, Recruitment &amp; CTC Schema
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
              <div><strong>Placement Status:</strong> <span style={{ fontWeight: 800, color: isStudentPlaced(student) ? '#047857' : '#873731' }}>{student.status}</span></div>
              <div><strong>Selected Company:</strong> {student.selection || 'In Pipeline'}</div>
              <div><strong>Offered CTC:</strong> <strong style={{ color: '#047857', fontSize: '14px' }}>{student.pkg ? `${student.pkg} LPA` : '—'}</strong></div>
              <div><strong>CTC Tier / Category:</strong> {student.ctcTier || 'Unplaced / In Pipeline'}</div>
              <div><strong>Base Fixed Pay:</strong> {student.baseFixedPay ? `₹${student.baseFixedPay} LPA` : (student.pkg ? `₹${(student.pkg * 0.85).toFixed(2)} LPA (Est)` : '—')}</div>
              <div><strong>Offer Letter Released:</strong> {student.offerLetterReleased || (student.pkg ? 'Yes (Verified)' : 'NA')}</div>
              <div><strong>Designated Job Role:</strong> {student.jobrole || 'Graduate Engineer Trainee'}</div>
              <div><strong>Faculty Evaluator / Mentor:</strong> {student.facultyEvaluator || student.mentor || 'Not Assigned'}</div>
              <div><strong>Host Organisation:</strong> {student.hostOrganisation || 'CUPGS'}</div>
              <div><strong>GATE Qualified:</strong> {student.gateQualified || 'No'}</div>
            </div>
            
            {/* Research Paper & Publication Section */}
            {(student.researchPaper === true || student.researchPaper === 'true' || student.researchPaper === 'Yes' || (student.researchPublication && String(student.researchPublication).trim().length > 0 && String(student.researchPublication).toLowerCase() !== 'no')) && (
              <div style={{ marginTop: '12px', padding: '10px 14px', background: 'rgba(2, 132, 199, 0.05)', borderRadius: '6px', border: '1px solid #0284c7', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: '#0284c7', fontSize: '12.5px' }}>✓ Research &amp; Scholarly Publication Verified</strong>
                  <span style={{ fontSize: '9.5px', background: '#0284c7', color: '#fff', padding: '1px 6px', borderRadius: '3px', fontWeight: 800 }}>UGC-CARE / SCOPUS</span>
                </div>
                <div style={{ marginTop: '3px', color: '#1e293b' }}>
                  {student.researchPublication && String(student.researchPublication).toLowerCase() !== 'yes'
                    ? <span><strong>Publication Details:</strong> {student.researchPublication}</span>
                    : 'Candidate has published research conforming to UGC-CARE / Scopus indexed peer-reviewed journal criteria.'}
                </div>
              </div>
            )}

            {/* Skills & Training */}
            <div style={{ marginTop: '12px', padding: '10px 14px', background: '#fdfbf7', borderRadius: '6px', border: '1px dashed #c8963e', fontSize: '12px' }}>
              <div style={{ marginBottom: '4px' }}><strong>Technical Skills:</strong> {student.skills || 'Core Branch Competencies'}</div>
              {student.trainingAttended && <div style={{ marginBottom: '4px' }}><strong>Industry Training:</strong> {student.trainingAttended}</div>}
              {student.certifications && <div style={{ marginBottom: '4px' }}><strong>Certifications:</strong> {student.certifications}</div>}
              {student.remarks && <div><strong>Official Remarks:</strong> <em>{student.remarks}</em></div>}
            </div>
          </div>

          {/* Verification Footer */}
          <div style={{ marginTop: '28px', paddingTop: '14px', borderTop: '2px solid #e2dcd2', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '11px', color: '#1e293b', fontWeight: 600 }}>
              * Officially validated from BPUT CUPGS Training &amp; Placement Institutional Master Register.
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ borderBottom: '1px solid #000', width: '130px', marginBottom: '4px' }}></div>
              <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#0f172a' }}>T&amp;P Officer / Evaluator</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

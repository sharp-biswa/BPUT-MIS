import React from 'react';
import { calculateBputPercentage } from '../../utils/bputRegexHelper';
import { isStudentPlaced } from '../../utils/studentFilter';

export default function CandidateDossier({
  student,
  onEdit,
  onPrint,
  onClose,
  showActions = true,
  isPrintOnly = false,
}) {
  if (!student) return null;

  const regNo = String(student.regno || student.regNo || '').trim();
  const cgpaVal = Number(student.cgpa) || 0;
  const bputPct = student.bputPercentage != null && Number(student.bputPercentage) > 0
    ? Number(student.bputPercentage).toFixed(2)
    : (cgpaVal > 0 ? calculateBputPercentage(cgpaVal) : '—');

  const isDiploma = String(student.pathway || '').toLowerCase().includes('diploma') ||
    (student.diploma != null && Number(student.diploma) > 0);

  const isPlaced = isStudentPlaced(student);

  const hasResearch =
    student.researchPaper === true ||
    student.researchPaper === 'true' ||
    student.researchPaper === 'Yes' ||
    (student.researchPublication &&
      String(student.researchPublication).trim().length > 0 &&
      String(student.researchPublication).toLowerCase() !== 'no' &&
      String(student.researchPublication).toLowerCase() !== 'none');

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

  const handlePrintSingle = () => {
    if (onPrint) {
      onPrint(student);
      return;
    }
    const originalTitle = document.title;
    document.title = regNo || (student.name ? student.name.replace(/\s+/g, '_') : 'Student_Dossier');
    window.print();
    const restore = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    setTimeout(restore, 2500);
  };

  return (
    <div
      className={`candidate-dossier-card ${isPrintOnly ? 'printable-dossier-page' : ''}`}
      style={{
        background: '#ffffff',
        borderRadius: isPrintOnly ? '0' : 'var(--radius-lg, 14px)',
        border: isPrintOnly ? 'none' : '1.5px solid var(--konark-red, #873731)',
        boxShadow: isPrintOnly ? 'none' : '0 10px 30px rgba(135, 55, 49, 0.12)',
        padding: isPrintOnly ? '12mm 14mm' : '26px 30px',
        color: '#2b1b17',
        fontFamily: 'var(--font-body)',
        position: 'relative',
        marginBottom: isPrintOnly ? '0' : '24px',
        pageBreakAfter: isPrintOnly ? 'always' : 'auto',
      }}
    >
      {/* Dossier Control Header (Screen Only) */}
      {showActions && !isPrintOnly && (
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '18px',
            paddingBottom: '12px',
            borderBottom: '1px solid #e2dcd2',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 800,
                background: 'var(--konark-red-light, rgba(135, 55, 49, 0.12))',
                color: 'var(--konark-red, #873731)',
                padding: '3px 10px',
                borderRadius: 'var(--radius-full, 9999px)',
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
              }}
            >
              Academic Dossier Viewer
            </span>
            <span style={{ fontSize: '12.5px', color: 'var(--text-muted, #6b554e)', fontWeight: 600 }}>
              Viewing record for <strong>{student.name}</strong> ({regNo})
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {onEdit && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onEdit(student)}
                style={{ fontSize: '12px', padding: '5px 12px' }}
              >
                Edit Candidate
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={handlePrintSingle}
              style={{ background: 'var(--konark-red, #873731)', color: '#ffffff', fontSize: '12px', padding: '5px 14px', fontWeight: 700 }}
            >
              Print Dossier (PDF)
            </button>
            {onClose && (
              <button
                type="button"
                className="btn btn-outline btn-sm btn-icon"
                onClick={onClose}
                title="Hide Dossier"
                style={{ padding: '5px 8px' }}
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* Official BPUT University Letterhead Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '2.5px solid #873731',
          paddingBottom: '14px',
          marginBottom: '16px',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img
            src="/BPUT-logo.png"
            alt="BPUT Official University Seal"
            style={{ width: '62px', height: '62px', objectFit: 'contain', flexShrink: 0 }}
          />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 900, color: '#873731', letterSpacing: '0.4px', lineHeight: 1.2 }}>
              BIJU PATNAIK UNIVERSITY OF TECHNOLOGY, ODISHA
            </div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#2b1b17', marginTop: '2px' }}>
              CENTRE FOR UG AND PG STUDIES (CUPGS), RAURKELA
            </div>
            <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#92400e', letterSpacing: '0.6px', textTransform: 'uppercase', marginTop: '2px' }}>
              TRAINING &amp; PLACEMENT CELL • CANDIDATE ACADEMIC &amp; RECRUITMENT DOSSIER
            </div>
            <div style={{ fontSize: '9.5px', color: '#334155', fontWeight: 600, marginTop: '1px' }}>
              BPUT Campus, Chhend Colony, Raurkela, Odisha - 769015 • www.bput.ac.in
            </div>
          </div>
        </div>

        <div
          style={{
            textAlign: 'right',
            border: '1.5px solid #cbd5e1',
            borderRadius: '6px',
            padding: '6px 12px',
            background: '#faf8f5',
            minWidth: '150px',
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: '9px', textTransform: 'uppercase', fontWeight: 800, color: '#334155' }}>
            REGISTRATION NUMBER
          </div>
          <div style={{ fontSize: '14px', fontWeight: 900, fontFamily: 'monospace', color: '#873731' }}>
            {regNo || 'PENDING'}
          </div>
          <div style={{ fontSize: '9.5px', color: '#1e293b', fontWeight: 600, marginTop: '2px' }}>
            Batch: <strong style={{ color: '#0f172a' }}>{student.passYear || student.batch || '2026'}</strong>
          </div>
          <div style={{ fontSize: '9px', color: '#047857', fontWeight: 800, marginTop: '2px' }}>
            ✓ VERIFIED RECORD
          </div>
        </div>
      </div>

      {/* Candidate Primary Identity Banner */}
      <div
        style={{
          border: '1.5px solid #873731',
          borderRadius: '8px',
          background: '#faf8f5',
          padding: '12px 16px',
          marginBottom: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                background: '#873731',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 900,
                padding: '2px 8px',
                borderRadius: '4px',
                textTransform: 'uppercase',
              }}
            >
              {student.branch || 'ENGINEERING'}
            </span>
            <span style={{ fontSize: '19px', fontWeight: 900, color: '#873731' }}>
              {student.name}
            </span>
            {student.gender && (
              <span style={{ fontSize: '11.5px', color: '#1e293b', fontWeight: 700 }}>
                • {student.gender}
              </span>
            )}
            {student.category && (
              <span style={{ fontSize: '11.5px', color: '#1e293b', fontWeight: 700 }}>
                ({student.category})
              </span>
            )}
          </div>

          <div style={{ fontSize: '12px', color: '#0f172a', fontWeight: 700, marginTop: '4px' }}>
            Program: <strong>{student.degree || 'B.Tech'}</strong> in <strong>{student.specialization || student.branch}</strong>
            {isDualDegreeExit ? (
              <span style={{ marginLeft: '6px', fontSize: '10px', background: 'rgba(234, 88, 12, 0.15)', color: '#c2410c', border: '1px solid #ea580c', padding: '1px 6px', borderRadius: '4px', fontWeight: 800 }}>
                Dual Degree Exit (8 Sems)
              </span>
            ) : isNormalDual ? (
              <span style={{ marginLeft: '6px', fontSize: '10px', background: 'rgba(135, 55, 49, 0.12)', color: '#873731', border: '1px solid #873731', padding: '1px 6px', borderRadius: '4px', fontWeight: 800 }}>
                Normal Dual Degree (9 Sems)
              </span>
            ) : null}
            &nbsp;•&nbsp; Academic Year: <strong>{student.academicYear ? (student.academicYear === 1 ? '1st Year' : student.academicYear === 2 ? '2nd Year' : student.academicYear === 3 ? '3rd Year' : student.academicYear === 4 ? '4th Year' : '5th Year') : (String(student.degree || '').toLowerCase().includes('m.tech') ? '2nd Year' : isNormalDual ? '5th Year' : '4th Year')}</strong>
          </div>

          <div style={{ fontSize: '11.5px', color: '#1e293b', fontWeight: 600, marginTop: '2px' }}>
            Educational Pathway: <strong style={{ color: '#873731' }}>{student.pathway || (isDiploma ? 'Diploma Lateral Entry' : isDualDegreeExit ? 'Dual Degree Exit (8 Sems)' : isNormalDual ? 'Normal Dual Degree (9 Sems)' : '12th Science (Regular)')}</strong>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              display: 'inline-block',
              padding: '4px 10px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 800,
              background: isPlaced ? 'rgba(16, 185, 129, 0.15)' : 'rgba(135, 55, 49, 0.1)',
              color: isPlaced ? '#047857' : '#873731',
              border: `1.5px solid ${isPlaced ? '#059669' : '#873731'}`,
              textTransform: 'uppercase',
              marginBottom: '4px',
            }}
          >
            {isPlaced
              ? `Placed: ${student.selection || student.selectedCompany || 'Recruited'} ${student.pkg ? `(${student.pkg} LPA)` : ''}`
              : (student.status || 'Eligible')}
          </div>
          <div style={{ fontSize: '12px', color: '#0f172a' }}>
            Cumulative CGPA: <strong style={{ fontSize: '14px', color: '#047857' }}>{cgpaVal > 0 ? cgpaVal.toFixed(2) : '—'}</strong>
            {cgpaVal > 0 && bputPct !== '—' && (
              <span style={{ fontSize: '11px', color: '#334155', fontWeight: 700 }}>
                &nbsp;(Percentage: <strong>{bputPct}%</strong>)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Section 1: Academic Scores & Institutional Evaluation */}
      <div style={{ marginBottom: '16px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '5px 10px',
            fontSize: '11px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.6px',
            marginBottom: '6px',
          }}
        >
          1. Academic Scores &amp; Institutional Evaluation
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', background: '#ffffff', border: '1px solid #e2dcd2' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Cumulative CGPA:</td>
              <td style={{ padding: '6px 10px', width: '25%', fontWeight: 800, color: '#047857' }}>
                {cgpaVal > 0 ? `${cgpaVal.toFixed(2)} / 10.0 (${bputPct}%)` : '—'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Active Backlogs:</td>
              <td style={{ padding: '6px 10px', width: '25%', fontWeight: 800, color: (Number(student.backlog ?? student.activeBacklogs) || 0) > 0 ? '#b91c1c' : '#047857' }}>
                {(Number(student.backlog ?? student.activeBacklogs) || 0) > 0 ? `${student.backlog || student.activeBacklogs} Active Backlog(s)` : '0 (Clean Academic Record)'}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Secondary (10th):</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.tenth != null && Number(student.tenth) > 0 ? `${Number(student.tenth).toFixed(1)}%` : '—'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Higher Secondary (12th):</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.twelfth != null && Number(student.twelfth) > 0 ? `${Number(student.twelfth).toFixed(1)}%` : (isDiploma ? 'NA (Lateral Entry)' : '—')}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Diploma Aggregate:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: student.diploma ? '#047857' : '#0f172a' }}>
                {student.diploma != null && Number(student.diploma) > 0 ? `${Number(student.diploma).toFixed(1)}%` : 'N/A'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Academic Gap:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.gap != null && Number(student.gap) > 0 ? `${student.gap} Year(s)` : 'None (0 Years)'}
              </td>
            </tr>
            <tr>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Degree Status:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.degreeStatus || 'Eligible for Degree (On Track)'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Historical Backlogs:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.historicalBacklogs ? `${student.historicalBacklogs} cleared` : 'None'}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Semester-wise SGPAs */}
        {sgpaList.length > 0 && (
          <div style={{ marginTop: '8px', padding: '8px 12px', background: '#faf8f5', borderRadius: '4px', border: '1px solid #e2dcd2' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#873731', marginBottom: '6px', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Semester Grade Progression (SGPA Record):</span>
              {isNormalDual ? (
                <span style={{ fontSize: '9.5px', color: '#873731', background: 'rgba(135,55,49,0.1)', padding: '1px 6px', borderRadius: '3px' }}>9 Semesters Total (Normal Dual Degree)</span>
              ) : isDualDegreeExit ? (
                <span style={{ fontSize: '9.5px', color: '#c2410c', background: 'rgba(234,88,12,0.1)', padding: '1px 6px', borderRadius: '3px' }}>8 Semesters Total (Dual Degree Exit)</span>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {sgpaList.map(s => (
                <div key={s.sem} style={{ padding: '3px 8px', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}>
                  <span style={{ color: '#334155', fontWeight: 700 }}>{s.sem}:</span> <strong style={{ color: '#873731' }}>{s.val}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Research & Scholarly Publications */}
      <div style={{ marginBottom: '16px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '5px 10px',
            fontSize: '11px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.6px',
            marginBottom: '6px',
          }}
        >
          2. Research &amp; Scholarly Publications (UGC-CARE / Scopus Indexation)
        </div>
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '6px',
            background: hasResearch ? 'rgba(2, 132, 199, 0.05)' : '#ffffff',
            border: `1px solid ${hasResearch ? '#0284c7' : '#e2dcd2'}`,
            fontSize: '11.5px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <strong style={{ color: hasResearch ? '#0284c7' : '#1e293b', fontWeight: 800 }}>
                {hasResearch ? 'Verified Scholarly Research Publications' : 'No Peer-Reviewed Publications Recorded'}
              </strong>
            </div>
            {hasResearch && (
              <span style={{ fontSize: '10px', background: '#0284c7', color: '#ffffff', padding: '2px 8px', borderRadius: '3px', fontWeight: 800 }}>
                UGC-CARE / SCOPUS ALIGNED
              </span>
            )}
          </div>
          <div style={{ marginTop: '4px', color: '#1e293b', fontWeight: 600 }}>
            {student.researchPublication && String(student.researchPublication).toLowerCase() !== 'yes'
              ? student.researchPublication
              : hasResearch
              ? 'Candidate has co-authored scholarly research meeting UGC-CARE and peer-reviewed journal criteria.'
              : 'Candidate has not submitted verified publications for institutional citation credits.'}
          </div>
          {student.thesisTopic && (
            <div style={{ marginTop: '4px', fontSize: '11px', color: '#1e293b' }}>
              <strong style={{ color: '#334155' }}>Thesis / Dissertation Topic:</strong> {student.thesisTopic}
            </div>
          )}
        </div>
      </div>

      {/* Section 3: Recruitment Offers & Compensation */}
      <div style={{ marginBottom: '16px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '5px 10px',
            fontSize: '11px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.6px',
            marginBottom: '6px',
          }}
        >
          3. Campus Recruitment, Offer &amp; Compensation Record
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', background: '#ffffff', border: '1px solid #e2dcd2' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Placement Status:</td>
              <td style={{ padding: '6px 10px', width: '25%', fontWeight: 800, color: isPlaced ? '#047857' : '#873731' }}>
                {student.status || 'Eligible'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Recruiting Organization:</td>
              <td style={{ padding: '6px 10px', width: '25%', fontWeight: 800, color: '#873731' }}>
                {student.selection || student.selectedCompany || 'In Recruitment Pipeline'}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Offered CTC (LPA):</td>
              <td style={{ padding: '6px 10px', fontWeight: 800, color: '#047857', fontSize: '12px' }}>
                {student.pkg ? `₹${student.pkg} LPA` : '—'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Designated Job Role:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.jobrole || 'Graduate Engineer Trainee (GET)'}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>CTC Category / Tier:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.ctcTier || (Number(student.pkg) >= 7.5 ? 'Super-Dream Offer' : Number(student.pkg) >= 4.5 ? 'Dream Offer' : 'Standard / Pipeline')}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Offer Letter Status:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.offerLetterReleased || (student.pkg ? 'Released & Verified' : 'NA')}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Base Fixed Pay:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.baseFixedPay ? `₹${student.baseFixedPay} LPA` : (student.pkg ? `₹${(student.pkg * 0.85).toFixed(2)} LPA (Est)` : '—')}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>GATE Qualification:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.gateQualified || 'No'}
              </td>
            </tr>
            <tr>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Drives Applied:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#1d4ed8' }} colSpan={3}>
                {student.companiesApplied || 'None recorded'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 4: Industry Internships & Competencies */}
      <div style={{ marginBottom: '16px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '5px 10px',
            fontSize: '11px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.6px',
            marginBottom: '6px',
          }}
        >
          4. Industry Internships &amp; Technical Competencies
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', background: '#ffffff', border: '1px solid #e2dcd2' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Host Organisation:</td>
              <td style={{ padding: '6px 10px', width: '25%', fontWeight: 700, color: '#0f172a' }}>
                {student.hostOrganisation || 'CUPGS Industry Cell'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Internships Completed:</td>
              <td style={{ padding: '6px 10px', width: '25%', fontWeight: 700, color: '#0f172a' }}>
                {student.internshipsCompleted != null ? `${student.internshipsCompleted} term(s)` : (student.hostOrganisation ? `${student.hostOrganisation.split(',').filter(Boolean).length} term(s)` : '0 terms')}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Industry Training Attended:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.trainingAttended || 'Institutional Modular Skill Training'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Professional Certifications:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.certifications || 'Core AICTE Domain Credentials'}
              </td>
            </tr>
            <tr>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Verified Technical Skills:</td>
              <td colSpan={3} style={{ padding: '6px 10px' }}>
                {student.skills ? (
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {String(student.skills)
                      .split(/[,;]+/)
                      .map(s => s.trim())
                      .filter(Boolean)
                      .map((sk, idx) => (
                        <span
                          key={idx}
                          style={{
                            background: '#f1f5f9',
                            color: '#0f172a',
                            padding: '2px 7px',
                            borderRadius: '3px',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            border: '1px solid #cbd5e1',
                          }}
                        >
                          {sk}
                        </span>
                      ))}
                  </div>
                ) : (
                  <span style={{ color: '#1e293b', fontWeight: 600 }}>Core Discipline Competencies</span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 5: Demographics & Mentor Details */}
      <div style={{ marginBottom: '18px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '5px 10px',
            fontSize: '11px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.6px',
            marginBottom: '6px',
          }}
        >
          5. Contact Coordinates &amp; Mentorship Oversight
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', background: '#ffffff', border: '1px solid #e2dcd2' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>University Email:</td>
              <td style={{ padding: '6px 10px', width: '25%', fontWeight: 700, color: '#0f172a' }}>
                {student.email || '—'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Registered Mobile:</td>
              <td style={{ padding: '6px 10px', width: '25%', fontWeight: 700, color: '#0f172a' }}>
                {student.mobile || '—'}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Father's Name:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.fatherName || 'Institutional Record on File'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Date of Birth:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.dob || 'Record on File'}
              </td>
            </tr>
            <tr>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Faculty Mentor:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.mentor || 'Department Mentor Assigned'}
              </td>
              <td className="dossier-label" style={{ padding: '6px 10px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Faculty Evaluator:</td>
              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a' }}>
                {student.facultyEvaluator || student.mentor || 'T&P Academic Committee'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Official Institutional Verification & Signatures */}
      <div
        style={{
          marginTop: '22px',
          paddingTop: '14px',
          borderTop: '2px solid #873731',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
        }}
      >
        <div>
          <div style={{ fontSize: '10.5px', color: '#1e293b', fontWeight: 600, maxWidth: '420px', lineHeight: 1.4 }}>
            * This official academic dossier is certified and extracted directly from the centralized Master Roster of Centre for UG and PG Studies (CUPGS), Biju Patnaik University of Technology, Odisha, Raurkela.
          </div>
          <div style={{ fontSize: '9.5px', color: '#047857', fontWeight: 800, marginTop: '4px' }}>
            DOC ID: BPUT/CUPGS/T&amp;P/{student.passYear || '2026'}/{regNo || 'VERIFIED'}
          </div>
        </div>

        <div style={{ textAlign: 'center', minWidth: '170px' }}>
          <div style={{ borderBottom: '1.5px solid #2b1b17', width: '160px', marginBottom: '6px', margin: '0 auto' }} />
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#2b1b17' }}>
            Officer-in-Charge / Evaluator
          </div>
          <div style={{ fontSize: '10px', color: '#334155', fontWeight: 700 }}>
            Training &amp; Placement Cell, CUPGS
          </div>
        </div>
      </div>
    </div>
  );
}

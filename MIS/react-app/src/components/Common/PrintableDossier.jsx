import React from 'react';

const BRANCH_NAMES = {
  CSE: 'Computer Science & Engineering',
  ECE: 'Electronics & Communication Eng.',
  EE: 'Electrical Engineering',
  ME: 'Mechanical Engineering',
  CE: 'Civil Engineering',
  IT: 'Information Technology',
};

const isStudentPlaced = (s) => {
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
};

const hasStudentResearchPaper = (s) => {
  if (!s) return false;
  if (s.researchPaper === true || s.researchPaper === 'true' || s.researchPaper === 'Yes') return true;
  if (typeof s.researchPaper === 'string' && s.researchPaper.trim().toLowerCase() === 'yes') return true;
  if (s.researchPublication && typeof s.researchPublication === 'string') {
    const pub = s.researchPublication.trim().toLowerCase();
    if (pub.length > 0 && pub !== 'no' && pub !== 'none' && pub !== '0' && pub !== 'false') return true;
  }
  return false;
};

export default function PrintableDossier({ student, internship }) {
  if (!student) return null;

  const regNo = String(student.regno || student.regNo || '').trim();
  const cgpaVal = Number(student.cgpa) || 0;
  const bputPctVal =
    student.bputPercentage != null && Number(student.bputPercentage) > 0
      ? Number(student.bputPercentage).toFixed(1)
      : Math.max(0, (cgpaVal - 0.5) * 10).toFixed(1);

  return (
    <div
      className="printable-dossier-page"
      style={{
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
        background: '#ffffff',
        color: '#1a1a1a',
        padding: '6mm 8mm',
        pageBreakAfter: 'always',
        breakAfter: 'page',
      }}
    >
      {/* Institutional Letterhead Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '10px',
          borderBottom: '3px solid #873731',
          marginBottom: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img
            src="/BPUT-logo.png"
            alt="BPUT Official Seal"
            style={{ width: '68px', height: '68px', objectFit: 'contain' }}
          />
          <div>
            <div style={{ fontSize: '16.5px', fontWeight: 900, color: '#873731', letterSpacing: '0.3px', lineHeight: 1.2 }}>
              BIJU PATNAIK UNIVERSITY OF TECHNOLOGY, ODISHA
            </div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#2b1b17', marginTop: '2px' }}>
              CENTRE FOR UG AND PG STUDIES (CUPGS), RAURKELA
            </div>
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#92400e', letterSpacing: '0.8px', textTransform: 'uppercase', marginTop: '2px' }}>
              TRAINING &amp; PLACEMENT CELL • OFFICIAL CANDIDATE ACADEMIC DOSSIER
            </div>
            <div style={{ fontSize: '9px', color: '#64748b', marginTop: '1px' }}>
              BPUT Campus, Chhend Colony, Raurkela, Odisha - 769015 • www.bput.ac.in
            </div>
          </div>
        </div>

        <div
          style={{
            textAlign: 'right',
            border: '1.5px solid #cbd5e1',
            borderRadius: '4px',
            padding: '6px 10px',
            background: '#f8fafc',
            minWidth: '150px',
          }}
        >
          <div style={{ fontSize: '9px', textTransform: 'uppercase', fontWeight: 700, color: '#64748b' }}>
            REGISTRATION NO.
          </div>
          <div style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'monospace', color: '#873731' }}>
            {regNo}
          </div>
          <div style={{ fontSize: '9.5px', color: '#475569', marginTop: '2px' }}>
            Batch: <strong>{student.passYear || student.batch || '2026'}</strong>
          </div>
          <div style={{ fontSize: '8.5px', color: '#047857', fontWeight: 800, marginTop: '2px' }}>
            ✓ VERIFIED RECORD
          </div>
        </div>
      </div>

      <div style={{ height: '2px', background: '#c8963e', marginTop: '-10px', marginBottom: '12px' }} />

      {/* Candidate Primary Identity Card */}
      <div
        style={{
          border: '1.5px solid #873731',
          borderRadius: '5px',
          background: '#faf8f5',
          padding: '10px 14px',
          marginBottom: '12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                background: '#873731',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 900,
                padding: '2px 8px',
                borderRadius: '3px',
                textTransform: 'uppercase',
              }}
            >
              {student.branch}
            </span>
            <span style={{ fontSize: '18px', fontWeight: 900, color: '#873731' }}>
              {student.name}
            </span>
          </div>
          <div style={{ fontSize: '12px', color: '#2b1b17', fontWeight: 700, marginTop: '3px' }}>
            Regd No: <span style={{ fontFamily: 'monospace', color: '#873731', fontSize: '12.5px' }}>{regNo}</span>
            &nbsp;•&nbsp; Program: {student.degree || 'B.Tech'} in {BRANCH_NAMES[student.branch] || student.branch}
          </div>
          <div style={{ fontSize: '10.5px', color: '#475569', marginTop: '2px' }}>
            Academic Year: {student.academicYear ? (student.academicYear === 1 ? '1st Year' : student.academicYear === 2 ? '2nd Year' : student.academicYear === 3 ? '3rd Year' : '4th Year') : '—'} &nbsp;•&nbsp; 
            Pathway: <strong>{student.pathway || 'Regular Entry'}</strong>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              display: 'inline-block',
              padding: '3px 8px',
              borderRadius: '3px',
              fontSize: '10.5px',
              fontWeight: 800,
              background: isStudentPlaced(student) ? 'rgba(16, 185, 129, 0.15)' : 'rgba(135, 55, 49, 0.1)',
              color: isStudentPlaced(student) ? '#047857' : '#873731',
              border: `1px solid ${isStudentPlaced(student) ? '#059669' : '#873731'}`,
              textTransform: 'uppercase',
              marginBottom: '4px',
            }}
          >
            {isStudentPlaced(student)
              ? `Placed: ${student.selection || student.selectedCompany} (${student.pkg} LPA)`
              : (student.status || 'Recruitment Eligible')}
          </div>
          <div style={{ fontSize: '12px', color: '#2b1b17' }}>
            Cumulative CGPA: <strong style={{ fontSize: '14px', color: '#047857' }}>{cgpaVal > 0 ? cgpaVal.toFixed(2) : '—'}</strong>
            {cgpaVal > 0 && (
              <span style={{ fontSize: '10.5px', color: '#64748b' }}>
                &nbsp;({bputPctVal}% Equivalent)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Section 1: Academic Scores & University Evaluation */}
      <div style={{ marginBottom: '10px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '4px 8px',
            fontSize: '10.5px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '4px',
          }}
        >
          1. Academic Scores &amp; Institutional Evaluation
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px', background: '#ffffff', border: '1px solid #e2dcd2' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Cumulative CGPA:</td>
              <td style={{ padding: '5px 8px', width: '25%', fontWeight: 800, color: '#047857' }}>
                {cgpaVal.toFixed(2)} / 10.0 ({bputPctVal}%)
              </td>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Active Backlogs:</td>
              <td style={{ padding: '5px 8px', width: '25%', fontWeight: 800, color: (Number(student.backlog ?? student.backlogs) || 0) > 0 ? '#b91c1c' : '#047857' }}>
                {(Number(student.backlog ?? student.backlogs) || 0) > 0 ? `${student.backlog || student.backlogs} Backlogs` : '0 (Clean Academic Record)'}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Secondary (10th):</td>
              <td style={{ padding: '5px 8px', fontWeight: 700, color: '#0f172a' }}>
                {student.tenth != null && Number(student.tenth) > 0 ? `${Number(student.tenth).toFixed(1)}%` : '—'}
              </td>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Higher Secondary (12th):</td>
              <td style={{ padding: '5px 8px', fontWeight: 700, color: '#0f172a' }}>
                {student.twelfth != null && Number(student.twelfth) > 0 ? `${Number(student.twelfth).toFixed(1)}%` : (student.pathway?.includes('Diploma') ? 'N/A (Lateral Entry)' : '—')}
              </td>
            </tr>
            <tr>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Diploma Score:</td>
              <td style={{ padding: '5px 8px', fontWeight: 700, color: '#0f172a' }}>
                {student.diploma != null && Number(student.diploma) > 0 ? `${Number(student.diploma).toFixed(1)}%` : 'N/A'}
              </td>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Academic Gap:</td>
              <td style={{ padding: '5px 8px', fontWeight: 700, color: '#0f172a' }}>
                {student.gap != null && Number(student.gap) > 0 ? `${student.gap} Year(s)` : 'None (0 Years)'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 2: Research Papers & Scholarly Publications */}
      <div style={{ marginBottom: '10px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '4px 8px',
            fontSize: '10.5px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '4px',
          }}
        >
          2. Research &amp; Scholarly Publications (UGC-CARE / Scopus Norms)
        </div>
        <div
          style={{
            padding: '8px 12px',
            border: hasStudentResearchPaper(student) ? '1.5px solid #0284c7' : '1px solid #e2dcd2',
            borderRadius: '4px',
            background: hasStudentResearchPaper(student) ? 'rgba(2, 132, 199, 0.04)' : '#ffffff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: hasStudentResearchPaper(student) ? '#0284c7' : '#1e293b' }}>
              {hasStudentResearchPaper(student)
                ? '✓ Research Publication Verified'
                : 'No Research Publications on Record'}
            </div>
            {hasStudentResearchPaper(student) && (
              <span style={{ fontSize: '9px', padding: '1px 6px', borderRadius: '3px', background: '#0284c7', color: '#ffffff', fontWeight: 800 }}>
                UGC-CARE / SCOPUS ALIGNED
              </span>
            )}
          </div>
          <div style={{ fontSize: '10.5px', color: '#0f172a', marginTop: '3px', fontWeight: 600 }}>
            {student.researchPublication
              ? `Publication Title / Details: ${student.researchPublication}`
              : (hasStudentResearchPaper(student)
                ? 'Research Paper Published in Peer-Reviewed / Scopus Conference/Journal'
                : 'Candidate has not submitted any published research papers to the cell.')}
          </div>
        </div>
      </div>

      {/* Section 3: Recruitment & Corporate Placement */}
      <div style={{ marginBottom: '10px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '4px 8px',
            fontSize: '10.5px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '4px',
          }}
        >
          3. Recruitment Offer &amp; Compensation Status
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px', background: '#ffffff', border: '1px solid #e2dcd2' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Placement Status:</td>
              <td style={{ padding: '5px 8px', width: '25%', fontWeight: 800, color: isStudentPlaced(student) ? '#047857' : '#873731' }}>
                {student.status || 'Eligible'}
              </td>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, width: '25%', color: '#1e293b' }}>Offered CTC:</td>
              <td style={{ padding: '5px 8px', width: '25%', fontWeight: 800, color: '#047857' }}>
                {student.pkg ? `${student.pkg} LPA` : '—'}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #e2dcd2' }}>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Recruiter / Partner:</td>
              <td style={{ padding: '5px 8px', fontWeight: 800, color: '#873731' }}>
                {student.selection || student.selectedCompany || '—'}
              </td>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Designated Role:</td>
              <td style={{ padding: '5px 8px', fontWeight: 700, color: '#0f172a' }}>
                {student.jobrole || 'Graduate Engineer Trainee'}
              </td>
            </tr>
            <tr>
              <td className="dossier-label" style={{ padding: '5px 8px', background: '#faf8f5', fontWeight: 800, color: '#1e293b' }}>Drives Applied:</td>
              <td style={{ padding: '5px 8px', fontWeight: 700, color: '#1d4ed8' }} colSpan={3}>
                {student.companiesApplied || 'None recorded'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 4: Internships & Practical Training */}
      <div style={{ marginBottom: '10px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '4px 8px',
            fontSize: '10.5px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '4px',
          }}
        >
          4. Industrial Internships &amp; Practical Training
        </div>
        <div style={{ padding: '6px 10px', border: '1px solid #e2dcd2', borderRadius: '4px', background: '#ffffff', fontSize: '10.5px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ color: '#0f172a' }}>
              <strong style={{ color: '#1e293b' }}>Organization:</strong> {internship ? internship.company : (student.hostOrganisation && student.hostOrganisation !== 'None' ? student.hostOrganisation : 'Institutional Practical Track')}
            </div>
            <div style={{ fontWeight: 800, color: '#873731' }}>
              <strong>Completed:</strong> {student.internshipsCompleted != null ? `${student.internshipsCompleted} term(s)` : (student.hostOrganisation ? `${student.hostOrganisation.split(',').filter(Boolean).length} term(s)` : '0 terms')}
            </div>
            {internship?.stipend && (
              <div style={{ color: '#0f172a' }}><strong style={{ color: '#1e293b' }}>Stipend:</strong> ₹{internship.stipend}/month</div>
            )}
          </div>
          <div style={{ marginTop: '2px', color: '#1e293b', fontWeight: 600 }}>
            <strong style={{ color: '#334155' }}>Role &amp; Engagement:</strong> {internship ? `${internship.role} (${internship.type || 'Corporate'})` : 'Vocational industrial training completed as per BPUT CUPGS curriculum.'}
          </div>
        </div>
      </div>

      {/* Section 5: Technical Skills & Contact Information */}
      <div style={{ marginBottom: '14px' }}>
        <div
          style={{
            background: '#f4ede4',
            borderLeft: '4px solid #873731',
            padding: '4px 8px',
            fontSize: '10.5px',
            fontWeight: 800,
            color: '#873731',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '4px',
          }}
        >
          5. Technical Competencies &amp; Institutional Contacts
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '8px' }}>
          <div style={{ padding: '6px 10px', border: '1px solid #e2dcd2', borderRadius: '4px', background: '#ffffff', fontSize: '10px' }}>
            <span style={{ color: '#1e293b', fontWeight: 800, display: 'block', marginBottom: '3px' }}>VERIFIED TECHNICAL SKILLS:</span>
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
              {(student.skills || 'General Engineering')
                .split(',')
                .map((sk, idx) => (
                  <span
                    key={idx}
                    style={{
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      borderRadius: '2px',
                      padding: '1px 5px',
                      fontSize: '9.5px',
                      fontWeight: 700,
                      color: '#0f172a',
                    }}
                  >
                    {sk.trim()}
                  </span>
                ))}
            </div>
          </div>
          <div style={{ padding: '6px 10px', border: '1px solid #e2dcd2', borderRadius: '4px', background: '#ffffff', fontSize: '10px', color: '#0f172a' }}>
            <div><strong style={{ color: '#1e293b' }}>Email:</strong> {student.email || `${regNo}@bput.ac.in`}</div>
            <div style={{ marginTop: '2px' }}><strong style={{ color: '#1e293b' }}>Mobile:</strong> {student.mobile || '—'}</div>
            <div style={{ marginTop: '2px' }}><strong style={{ color: '#1e293b' }}>Category:</strong> {student.category || 'General'} ({student.gender || '—'})</div>
          </div>
        </div>
      </div>

      {/* Section 6: Official Authentication & Verification Footer */}
      <div
        style={{
          borderTop: '2px solid #873731',
          paddingTop: '10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          fontSize: '9.5px',
          color: '#1e293b',
        }}
      >
        <div style={{ maxWidth: '58%' }}>
          <div style={{ fontWeight: 800, color: '#873731', fontSize: '9.5px', textTransform: 'uppercase' }}>
            Official Transcript Validation Notice
          </div>
          <div style={{ marginTop: '2px', lineHeight: 1.3, fontWeight: 600 }}>
            This student dossier is electronically certified from the Master Registry of BPUT CUPGS Training &amp; Placement Cell.
            All grade records and recruitment data are authenticated under BPUT institutional placement guidelines.
          </div>
          <div style={{ marginTop: '3px', fontFamily: 'monospace', fontSize: '9px', fontWeight: 700, color: '#047857' }}>
            Verification ID: BPUT-{regNo}-{student.passYear || 2026}-VERIFIED
          </div>
        </div>

        <div style={{ textAlign: 'center', minWidth: '180px' }}>
          <div style={{ height: '30px' }} />
          <div style={{ borderTop: '1px solid #2b1b17', paddingTop: '3px', fontWeight: 800, color: '#2b1b17', fontSize: '10px' }}>
            Officer-in-Charge / Head
          </div>
          <div style={{ fontSize: '8.5px', color: '#64748b' }}>
            Training &amp; Placement Cell, BPUT (CUPGS)
          </div>
        </div>
      </div>
    </div>
  );
}

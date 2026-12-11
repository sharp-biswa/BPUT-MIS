import { useEffect } from 'react';
import { isStudentPlaced } from '../../utils/studentFilter';

export default function DashboardAnalyticsDrawer({
  isOpen,
  onClose,
  stats,
  branchData,
  upcomingDrives,
  recentPlacements,
  filteredStudents,
  onDrilldown,
}) {
  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // CTC Package tier calculation
  const placedStudents = filteredStudents.filter(isStudentPlaced);
  const superDream = placedStudents.filter(s => (Number(s.pkg) || 0) >= 10).length;
  const dream = placedStudents.filter(s => (Number(s.pkg) || 0) >= 6 && (Number(s.pkg) || 0) < 10).length;
  const regular = placedStudents.filter(s => (Number(s.pkg) || 0) < 6).length;

  // Pathway distribution
  const regularBtech = filteredStudents.filter(s => !s.pathway || s.pathway.includes('12th')).length;
  const lateralEntry = filteredStudents.filter(s => s.pathway && s.pathway.includes('Lateral')).length;
  const isDualDegreeStudent = (s) => (s.pathway && s.pathway.includes('Dual')) || (s.degree && s.degree.includes('Dual')) || String(s.regno || '').startsWith('2217') || String(s.regno || '').startsWith('2317');
  const dualExit = filteredStudents.filter(s => isDualDegreeStudent(s) && (String(s.degree || '').toLowerCase().includes('exit') || String(s.pathway || '').toLowerCase().includes('exit'))).length;
  const normalDual = filteredStudents.filter(s => isDualDegreeStudent(s) && !(String(s.degree || '').toLowerCase().includes('exit') || String(s.pathway || '').toLowerCase().includes('exit'))).length;
  const mtech = filteredStudents.filter(s => (s.degree === 'M.Tech' || String(s.regno || '').startsWith('2407') || String(s.regno || '').startsWith('2507')) && !isDualDegreeStudent(s)).length;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1050,
        display: 'flex',
        justifyContent: 'flex-end',
        background: 'rgba(20, 10, 8, 0.45)',
        backdropFilter: 'blur(4px)',
        transition: 'all 0.3s ease',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          height: '100%',
          background: 'var(--surface)',
          borderLeft: '2px solid var(--konark-gold)',
          boxShadow: '-8px 0 32px rgba(0, 0, 0, 0.25)',
          overflowY: 'auto',
          padding: '24px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color, #e5e0d4)', paddingBottom: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--konark-red, #873731)' }}>
                Institutional Analytics &amp; Breakdown
              </h2>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted, #716b64)', marginTop: '4px' }}>
              Deep CUPGS departmental metrics, salary distribution &amp; cohort pathways
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-sm btn-outline"
            style={{ borderRadius: '50%', width: '34px', height: '34px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' }}
            title="Close Drawer"
          >
            ×
          </button>
        </div>

        {/* Section 1: Departmental Placement Performance */}
        <div className="card" style={{ padding: '16px', background: 'var(--surface-alt, #fbf7ee)', border: '1px solid rgba(200, 150, 62, 0.3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main, #2b1b17)' }}>
              CUPGS Branch Placement Rates
            </div>
            <span style={{ fontSize: '11px', background: 'var(--konark-red-light, rgba(135,55,49,0.1))', color: 'var(--konark-red, #873731)', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
              {stats.placementRate}% Overall
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {branchData.map((item) => {
              const pct = item.total ? Math.round((item.placed / item.total) * 100) : 0;
              return (
                <div
                  key={item.branch}
                  onClick={() => onDrilldown('branch', item.branch)}
                  style={{
                    cursor: 'pointer',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: 'var(--surface)',
                    border: '1px solid #e7e2d6',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--konark-gold)')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e7e2d6')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                    <span style={{ color: item.color }}>{item.branch}</span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {item.placed} / {item.total} ({pct}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#ece6d9', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: item.color,
                        borderRadius: '4px',
                        transition: 'width 0.5s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2: CTC Package Distribution */}
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '12px', color: 'var(--text-main, #2b1b17)' }}>
            CTC Package Tier Distribution
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Super Dream</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#059669', margin: '4px 0' }}>{superDream}</div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>&ge; 10.0 LPA</div>
            </div>
            <div style={{ background: 'rgba(200, 150, 62, 0.08)', border: '1px solid rgba(200, 150, 62, 0.25)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#c8963e', textTransform: 'uppercase' }}>Dream</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#c8963e', margin: '4px 0' }}>{dream}</div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>6.0 - 9.9 LPA</div>
            </div>
            <div style={{ background: 'rgba(135, 55, 49, 0.08)', border: '1px solid rgba(135, 55, 49, 0.25)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#873731', textTransform: 'uppercase' }}>Standard</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#873731', margin: '4px 0' }}>{regular}</div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>&lt; 6.0 LPA</div>
            </div>
          </div>
        </div>

        {/* Section 3: Educational Pathways Split */}
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '12px', color: 'var(--text-main, #2b1b17)' }}>
            Educational Pathways Split
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
            <div style={{ padding: '10px', border: '1px solid #e7e2d6', borderRadius: '8px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>12th Regular (8 Sems)</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--konark-red)' }}>{regularBtech}</div>
            </div>
            <div style={{ padding: '10px', border: '1px solid #e7e2d6', borderRadius: '8px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Diploma Lateral (6 Sems)</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--konark-gold)' }}>{lateralEntry}</div>
            </div>
            <div style={{ padding: '10px', border: '1px solid #e7e2d6', borderRadius: '8px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Normal Dual (9 Sems)</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#8b5cf6' }}>{normalDual}</div>
            </div>
            <div style={{ padding: '10px', border: '1px solid #e7e2d6', borderRadius: '8px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Dual Exit (8 Sems)</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#ea580c' }}>{dualExit}</div>
            </div>
            <div style={{ padding: '10px', border: '1px solid #e7e2d6', borderRadius: '8px', gridColumn: 'span 2' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>M.Tech Standalone (4 Sems PG)</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#10b981' }}>{mtech}</div>
            </div>
          </div>
        </div>

        {/* Section 4: Upcoming Campus Drives */}
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main, #2b1b17)' }}>
              Scheduled Recruitment Drives
            </div>
            <button
              onClick={() => onDrilldown('drives')}
              style={{ background: 'none', border: 'none', color: 'var(--konark-red)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
            >
              View All ({upcomingDrives.length}) &rarr;
            </button>
          </div>
          {upcomingDrives.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No upcoming drives scheduled.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {upcomingDrives.map((d, idx) => (
                <div key={d.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'var(--surface-alt)', borderRadius: '6px' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13px' }}>{d.company}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Date: {d.date || 'TBD'} &bull; Min CGPA: {d.cgpa || '6.5'}</div>
                  </div>
                  <span style={{ fontWeight: 800, fontSize: '12px', color: 'var(--emerald)' }}>
                    {d.pkg ? `${d.pkg} LPA` : 'Competitive'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 5: Recent Placement Highlights */}
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '10px', color: 'var(--text-main, #2b1b17)' }}>
            Recent Placement Highlights
          </div>
          {recentPlacements.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No recent placement records available.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recentPlacements.map((s, idx) => (
                <div key={s.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 8px', borderBottom: '1px solid #f0ece1' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '12px' }}>{s.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{s.branch} &bull; {s.selection || 'Placed'}</div>
                  </div>
                  <span style={{ fontWeight: 700, fontSize: '12px', color: 'var(--emerald)' }}>
                    {s.pkg ? `${s.pkg} LPA` : 'Confirmed'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

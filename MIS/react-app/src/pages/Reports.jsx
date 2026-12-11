import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import ExportOptionsModal from '../components/Modals/ExportOptionsModal';
import StudentFilterBar from '../components/Common/StudentFilterBar';
import { filterStudentsList, INITIAL_STUDENT_FILTERS, isStudentPlaced } from '../utils/studentFilter';

// Tier config
const TIERS = [
  {
    key: 'superDream',
    label: 'Super Dream',
    range: '>= 15 LPA',
    check: p => p >= 15,
    color: '#be123c',
    bg: 'rgba(190,18,60,0.10)',
    border: 'rgba(190,18,60,0.28)',
  },
  {
    key: 'dream',
    label: 'Dream',
    range: '8 - 14.99 LPA',
    check: p => p >= 8 && p < 15,
    color: '#7c3aed',
    bg: 'rgba(124,58,237,0.10)',
    border: 'rgba(124,58,237,0.28)',
  },
  {
    key: 'prime',
    label: 'Prime',
    range: '4 - 7.99 LPA',
    check: p => p >= 4 && p < 8,
    color: '#873731',
    bg: 'rgba(135,55,49,0.10)',
    border: 'rgba(135,55,49,0.28)',
  },
  {
    key: 'standard',
    label: 'Standard',
    range: '< 4 LPA',
    check: p => p > 0 && p < 4,
    color: '#047857',
    bg: 'rgba(4,120,87,0.10)',
    border: 'rgba(4,120,87,0.28)',
  },
];

const PAGE_SIZES = [10, 20, 50, 100];

export default function Reports() {
  const { students, globalBatch, showToast, currentUser, isMainAdmin } = useApp();

  const userDeptBranch = (!isMainAdmin && currentUser?.department)
    ? (currentUser.department.toUpperCase().includes('COMPUTER') || currentUser.department.toUpperCase().includes('CSE') ? 'CSE'
      : currentUser.department.toUpperCase().includes('ELECTRONIC') || currentUser.department.toUpperCase().includes('ECE') ? 'ECE'
      : currentUser.department.toUpperCase().includes('ELECTRICAL') || currentUser.department.toUpperCase().includes('EE') ? 'EE'
      : currentUser.department.toUpperCase().includes('MECHANICAL') || currentUser.department.toUpperCase().includes('ME') ? 'ME'
      : currentUser.department.toUpperCase().includes('CIVIL') || currentUser.department.toUpperCase().includes('CE') ? 'CE'
      : null)
    : null;

  const [exportModal, setExportModal] = useState({ open: false, type: null });
  const [studentFilters, setStudentFilters] = useState(INITIAL_STUDENT_FILTERS);
  const [recruiterPage, setRecruiterPage] = useState(1);
  const [recruiterPageSize, setRecruiterPageSize] = useState(10);

  const filteredStudents = useMemo(() => {
    let list = students;
    if (globalBatch) list = list.filter(s => String(s.passYear) === String(globalBatch));
    return filterStudentsList(list, studentFilters, userDeptBranch);
  }, [students, globalBatch, studentFilters, userDeptBranch]);

  const placedStudents = useMemo(() => {
    return filteredStudents.filter(isStudentPlaced);
  }, [filteredStudents]);

  const packages = useMemo(() =>
    placedStudents.map(s => Number(s.pkg) || 0).filter(p => p > 0),
    [placedStudents]);

  const stats = useMemo(() => {
    const total = filteredStudents.length;
    const placed = placedStudents.length;
    const rate = total ? Math.round((placed / total) * 100) : 0;
    const max = packages.length ? Math.max(...packages).toFixed(1) : '0.0';
    const avg = packages.length
      ? (packages.reduce((a, b) => a + b, 0) / packages.length).toFixed(2)
      : '0.00';
    const sorted = [...packages].sort((a, b) => a - b);
    let median = '0.0';
    if (sorted.length > 0) {
      const mid = Math.floor(sorted.length / 2);
      median = sorted.length % 2 !== 0
        ? sorted[mid].toFixed(1)
        : ((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1);
    }
    const companies = new Set(placedStudents.map(s => s.selection).filter(Boolean));
    return { total, placed, rate, max, avg, median, companies: companies.size };
  }, [filteredStudents, placedStudents, packages]);

  const tiers = useMemo(() =>
    TIERS.map(t => ({ ...t, count: packages.filter(t.check).length })),
    [packages]);

  const branches = ['CSE', 'ECE', 'EE', 'ME', 'CE'];
  const branchBreakdown = useMemo(() => {
    return branches.map(b => {
      const total = filteredStudents.filter(s => s.branch === b).length;
      const placed = placedStudents.filter(s => s.branch === b).length;
      const rate = total ? Math.round((placed / total) * 100) : 0;
      const pkgs = placedStudents.filter(s => s.branch === b && Number(s.pkg) > 0).map(s => Number(s.pkg));
      const avgPkg = pkgs.length ? (pkgs.reduce((a, b) => a + b, 0) / pkgs.length).toFixed(1) : null;
      return { branch: b, total, placed, rate, avgPkg };
    });
  }, [filteredStudents, placedStudents]);

  const recruiters = useMemo(() => {
    const map = {};
    placedStudents.forEach(s => {
      const comp = s.selection || 'Other Recruiter';
      if (!map[comp]) map[comp] = { count: 0, pkgs: [] };
      map[comp].count++;
      if (Number(s.pkg) > 0) map[comp].pkgs.push(Number(s.pkg));
    });
    return Object.entries(map)
      .map(([company, data]) => {
        const avg = data.pkgs.length
          ? (data.pkgs.reduce((a, b) => a + b, 0) / data.pkgs.length).toFixed(1)
          : null;
        const max = data.pkgs.length ? Math.max(...data.pkgs).toFixed(1) : null;
        return { company, count: data.count, avg, max };
      })
      .sort((a, b) => b.count - a.count);
  }, [placedStudents]);

  // Pagination
  const totalRecruiters = recruiters.length;
  const totalRecruiterPages = Math.max(1, Math.ceil(totalRecruiters / recruiterPageSize));
  const activePage = Math.min(recruiterPage, totalRecruiterPages);
  const recruiterStart = (activePage - 1) * recruiterPageSize;
  const recruiterEnd = Math.min(recruiterStart + recruiterPageSize, totalRecruiters);
  const paginatedRecruiters = recruiters.slice(recruiterStart, recruiterEnd);

  const pageButtons = Array.from({ length: totalRecruiterPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalRecruiterPages || Math.abs(p - activePage) <= 1);

  // Helpers
  const getRankDisplay = (idx) => `#${idx + 1}`;

  const getCtcTierBadge = (ctc) => {
    if (!ctc) return null;
    const n = parseFloat(ctc);
    if (n >= 15) return { label: 'Super Dream', color: '#be123c', bg: 'rgba(190,18,60,0.10)' };
    if (n >= 8)  return { label: 'Dream',       color: '#7c3aed', bg: 'rgba(124,58,237,0.10)' };
    if (n >= 4)  return { label: 'Prime',       color: '#873731', bg: 'rgba(135,55,49,0.10)' };
    return              { label: 'Standard',    color: '#047857', bg: 'rgba(4,120,87,0.10)' };
  };

  // Export
  const disciplineFields = [
    { label: 'Discipline', key: 'branch' },
    { label: 'Total Registered', key: 'total' },
    { label: 'Confirmed Placed', key: 'placed' },
    { label: 'Placement Rate (%)', key: 'rate' },
    { label: 'Avg CTC (LPA)', key: 'avgPkg' },
  ];
  const recruiterFields = [
    { label: 'Recruiter', key: 'company' },
    { label: 'Offers Made', key: 'count' },
    { label: 'Highest CTC (LPA)', key: 'max' },
    { label: 'Average CTC (LPA)', key: 'avg' },
  ];
  const disciplineExportData = branchBreakdown.map(b => ({
    branch: b.branch, total: b.total, placed: b.placed,
    rate: `${b.rate}%`, avgPkg: b.avgPkg ? `${b.avgPkg} LPA` : '—',
  }));
  const recruiterExportData = recruiters.map(r => ({
    company: r.company, count: r.count,
    max: r.max ? `${r.max} LPA` : '—',
    avg: r.avg ? `${r.avg} LPA` : '—',
  }));
  const activeExportData  = exportModal.type === 'discipline' ? disciplineExportData : recruiterExportData;
  const activeFields      = exportModal.type === 'discipline' ? disciplineFields : recruiterFields;
  const activePrefix      = exportModal.type === 'discipline' ? 'CUPGS_Discipline_Report' : 'CUPGS_Recruiter_Report';
  const activeSheet       = exportModal.type === 'discipline' ? 'Discipline Analytics' : 'Recruiter Intel';
  const activeSubtitle    = exportModal.type === 'discipline'
    ? 'Discipline-wise Placement Analytics'
    : 'Recruiter Intelligence Report';

  return (
    <div className="page active" id="page-reports">

      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 800 }}>
            Placement &amp; Corporate Intelligence Analytics
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Institutional metrics for BPUT executive governance
            {globalBatch ? ` • Batch ${globalBatch}` : ''}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-outline btn-sm" onClick={() => setExportModal({ open: true, type: 'discipline' })}>
            Export Discipline Summary
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setExportModal({ open: true, type: 'recruiter' })}>
            Export Recruiter Intelligence
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ marginBottom: '20px' }}>
        <StudentFilterBar
          filters={studentFilters}
          onChange={setStudentFilters}
          onFilterChange={setStudentFilters}
          totalCount={students.length}
          matchingCount={filteredStudents.length}
        />
      </div>

      {/* KPI Stat Cards */}
      <div className="grid-4" style={{ marginBottom: '24px' }}>

        {/* 1: Placement Rate */}
        <div className="stat-card" style={{ cursor: 'default' }}>
          <div className="stat-accent-bar" style={{ background: 'var(--emerald-gradient)' }} />
          <div className="stat-header">
            <div>
              <div className="stat-label">Placement Rate</div>
              <div className="stat-value" style={{ color: 'var(--emerald-dark)', fontSize: '30px' }}>
                {stats.rate}%
              </div>
            </div>
          </div>
          <div className="stat-footer">
            <strong style={{ color: 'var(--emerald-dark)' }}>{stats.placed}</strong> placed /{' '}
            <strong>{stats.total}</strong> registered
          </div>
        </div>

        {/* 2: Highest CTC */}
        <div className="stat-card" style={{ cursor: 'default' }}>
          <div className="stat-accent-bar" style={{ background: 'var(--rose-gradient)' }} />
          <div className="stat-header">
            <div>
              <div className="stat-label">Highest CTC Recorded</div>
              <div className="stat-value" style={{ color: 'var(--rose-dark)', fontSize: '30px' }}>
                {stats.max} <span style={{ fontSize: '14px', fontWeight: 600 }}>LPA</span>
              </div>
            </div>
          </div>
          <div className="stat-footer">Peak corporate offer this season</div>
        </div>

        {/* 3: Average CTC */}
        <div className="stat-card" style={{ cursor: 'default' }}>
          <div className="stat-accent-bar" style={{ background: 'var(--primary-gradient)' }} />
          <div className="stat-header">
            <div>
              <div className="stat-label">Average CTC</div>
              <div className="stat-value" style={{ color: 'var(--violet-dark)', fontSize: '30px' }}>
                {stats.avg} <span style={{ fontSize: '14px', fontWeight: 600 }}>LPA</span>
              </div>
            </div>
          </div>
          <div className="stat-footer">
            Mean compensation across <strong>{packages.length}</strong> offer records
          </div>
        </div>

        {/* 4: Active Recruiters + Median */}
        <div className="stat-card" style={{ cursor: 'default' }}>
          <div className="stat-accent-bar" style={{ background: 'var(--amber-gradient)' }} />
          <div className="stat-header">
            <div>
              <div className="stat-label">Active Recruiters</div>
              <div className="stat-value" style={{ color: 'var(--amber-dark)', fontSize: '30px' }}>
                {stats.companies}
              </div>
            </div>
          </div>
          <div className="stat-footer">
            Median CTC:{' '}
            <strong style={{ color: 'var(--amber-dark)' }}>{stats.median} LPA</strong>
            {' '}• 50th percentile
          </div>
        </div>
      </div>

      {/* Tier Stratification + Branch Rates */}
      <div className="grid-2" style={{ marginBottom: '24px' }}>

        {/* Compensation Tier Stratification */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <div className="card-title">Compensation Tier Stratification</div>
              <div className="card-subtitle">Distribution of {packages.length} package records by salary band</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            {tiers.map(t => {
              const pct = packages.length ? Math.round((t.count / packages.length) * 100) : 0;
              return (
                <div key={t.key} style={{
                  background: t.bg, border: `1.5px solid ${t.border}`,
                  borderRadius: 'var(--radius-md)', padding: '16px 18px', overflow: 'hidden',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 800, color: t.color, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>
                        {t.label}
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '8px' }}>{t.range}</div>
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: 800, color: t.color, lineHeight: 1 }}>{t.count}</div>
                  </div>
                  <div style={{ height: '5px', background: 'rgba(0,0,0,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: t.color, borderRadius: '999px', transition: 'width 0.5s ease' }} />
                  </div>
                  <div style={{ fontSize: '11px', color: t.color, fontWeight: 700, marginTop: '4px' }}>{pct}% of placed cohort</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Branch-wise Placement Rates */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <div className="card-title">Discipline Placement Rates</div>
              <div className="card-subtitle">Branch-wise offers vs. registered candidates</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {branchBreakdown.map(b => (
              <div key={b.branch}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`tag tag-${b.branch.toLowerCase()}`} style={{ fontSize: '10px' }}>{b.branch}</span>
                    <strong>{b.branch} Department</strong>
                  </div>
                  <span>
                    <strong style={{ color: 'var(--text-main)' }}>{b.placed}</strong>
                    <span style={{ color: 'var(--text-muted)' }}> / {b.total}</span>
                    <strong style={{
                      marginLeft: '6px',
                      color: b.rate >= 70 ? 'var(--emerald-dark)' : b.rate >= 40 ? 'var(--amber-dark)' : 'var(--rose-dark)',
                    }}>
                      {b.rate}%
                    </strong>
                    {b.avgPkg && (
                      <span style={{ marginLeft: '6px', color: 'var(--text-dim)', fontWeight: 600 }}>
                        • {b.avgPkg} LPA avg
                      </span>
                    )}
                  </span>
                </div>
                <div style={{ height: '8px', background: 'var(--surface-alt)', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--border-light)' }}>
                  <div style={{
                    height: '100%', width: `${b.rate}%`,
                    background: b.rate >= 70 ? 'var(--emerald-gradient)' : b.rate >= 40 ? 'var(--amber-gradient)' : 'var(--rose-gradient)',
                    borderRadius: '999px', transition: 'width 0.5s ease',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Hiring Partners Intelligence */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Top Hiring Partners Intelligence</div>
            <div className="card-subtitle">
              Aggregated recruitment engagement &amp; compensation stats &mdash; {totalRecruiters} recruiting organizations
            </div>
          </div>
          {totalRecruiters > 0 && (
            <span style={{
              fontSize: '11px', fontWeight: 800, color: 'var(--primary)',
              background: 'var(--primary-light)', borderRadius: 'var(--radius-full)',
              padding: '4px 12px', border: '1px solid var(--border-light)',
            }}>
              {stats.placed} total offers
            </span>
          )}
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '52px', textAlign: 'center' }}>Rank</th>
                <th>Recruiting Organization</th>
                <th style={{ textAlign: 'center' }}>Offers Made</th>
                <th style={{ textAlign: 'center' }}>Offer Share</th>
                <th style={{ textAlign: 'right' }}>Highest CTC</th>
                <th style={{ textAlign: 'right' }}>Average CTC</th>
                <th style={{ textAlign: 'center' }}>Tier</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRecruiters.length > 0 ? (
                paginatedRecruiters.map((r, localIdx) => {
                  const globalIdx = recruiterStart + localIdx;
                  const tierBadge = getCtcTierBadge(r.max);
                  const offerShare = stats.placed > 0
                    ? ((r.count / stats.placed) * 100).toFixed(1)
                    : '0.0';
                  return (
                    <tr key={globalIdx}>
                      {/* Rank */}
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)' }}>
                          {getRankDisplay(globalIdx)}
                        </span>
                      </td>

                      {/* Company */}
                      <td>
                        <div>
                          <strong style={{ fontSize: '13.5px' }}>{r.company}</strong>
                          {r.max && (
                            <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '2px' }}>
                              Best offer: ₹{r.max} LPA
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Offers Made */}
                      <td style={{ textAlign: 'center' }}>
                        <span className="tag tag-placed" style={{ fontWeight: 800, fontSize: '12px' }}>
                          {r.count} {r.count === 1 ? 'student' : 'students'}
                        </span>
                      </td>

                      {/* Offer Share */}
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700 }}>{offerShare}%</span>
                          <div style={{ width: '60px', height: '5px', background: 'var(--surface-alt)', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--border-light)' }}>
                            <div style={{ width: `${Math.min(offerShare, 100)}%`, height: '100%', background: 'var(--primary-gradient)', borderRadius: '999px' }} />
                          </div>
                        </div>
                      </td>

                      {/* Highest CTC */}
                      <td style={{ textAlign: 'right' }}>
                        {r.max
                          ? <span style={{ fontWeight: 800, color: 'var(--emerald-dark)', fontSize: '13px' }}>₹{r.max} LPA</span>
                          : <span style={{ color: 'var(--text-dim)' }}>—</span>}
                      </td>

                      {/* Average CTC */}
                      <td style={{ textAlign: 'right' }}>
                        {r.avg
                          ? <span style={{ fontWeight: 700, fontSize: '13px' }}>₹{r.avg} LPA</span>
                          : <span style={{ color: 'var(--text-dim)' }}>—</span>}
                      </td>

                      {/* Tier Badge */}
                      <td style={{ textAlign: 'center' }}>
                        {tierBadge
                          ? <span style={{ background: tierBadge.bg, color: tierBadge.color, borderRadius: 'var(--radius-full)', padding: '3px 10px', fontSize: '10.5px', fontWeight: 800, whiteSpace: 'nowrap', display: 'inline-block' }}>{tierBadge.label}</span>
                          : <span style={{ color: 'var(--text-dim)' }}>—</span>}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>No placement records found</div>
                    <div style={{ fontSize: '12px', marginTop: '4px' }}>Adjust your filters or check back later</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalRecruiters > 0 && (
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            flexWrap: 'wrap', gap: '12px', marginTop: '16px', paddingTop: '14px',
            borderTop: '1px solid var(--border-light)',
          }}>
            {/* Left: summary + page size */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>
                Showing rows{' '}
                <strong style={{ color: 'var(--text-main)' }}>{recruiterStart + 1}</strong>
                {' '}to{' '}
                <strong style={{ color: 'var(--text-main)' }}>{recruiterEnd}</strong>
                {' '}of{' '}
                <strong style={{ color: 'var(--text-main)' }}>{totalRecruiters}</strong>
                {' '}partners
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Rows per page:</span>
                <select
                  value={recruiterPageSize}
                  onChange={e => { setRecruiterPageSize(Number(e.target.value)); setRecruiterPage(1); }}
                  className="filter-select"
                  style={{ padding: '3px 8px', fontSize: '12px', height: '28px', minWidth: '60px' }}
                >
                  {PAGE_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Right: page buttons */}
            {totalRecruiterPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <button type="button" className="btn btn-outline btn-sm"
                  onClick={() => setRecruiterPage(1)} disabled={activePage === 1}
                  style={{ padding: '4px 8px', fontSize: '11.5px', opacity: activePage === 1 ? 0.5 : 1 }}>
                  « First
                </button>
                <button type="button" className="btn btn-outline btn-sm"
                  onClick={() => setRecruiterPage(p => Math.max(1, p - 1))} disabled={activePage === 1}
                  style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 700, opacity: activePage === 1 ? 0.5 : 1 }}>
                  ← Prev
                </button>

                <div style={{ display: 'flex', gap: '4px' }}>
                  {pageButtons.map((page, idx, arr) => {
                    const prev = arr[idx - 1];
                    const hasGap = prev && page - prev > 1;
                    return (
                      <span key={page} style={{ display: 'inline-flex', alignItems: 'center' }}>
                        {hasGap && <span style={{ padding: '0 4px', color: 'var(--text-muted)' }}>...</span>}
                        <button type="button" onClick={() => setRecruiterPage(page)} className="btn btn-sm"
                          style={{
                            minWidth: '30px', height: '28px', padding: '0 6px', fontSize: '12px',
                            fontWeight: activePage === page ? 800 : 600,
                            background: activePage === page ? 'var(--konark-red, #873731)' : 'var(--surface)',
                            color: activePage === page ? '#ffffff' : 'var(--text-main)',
                            border: `1.5px solid ${activePage === page ? 'var(--konark-red, #873731)' : 'var(--border-light)'}`,
                          }}>
                          {page}
                        </button>
                      </span>
                    );
                  })}
                </div>

                <button type="button" className="btn btn-outline btn-sm"
                  onClick={() => setRecruiterPage(p => Math.min(totalRecruiterPages, p + 1))}
                  disabled={activePage === totalRecruiterPages}
                  style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 700, opacity: activePage === totalRecruiterPages ? 0.5 : 1 }}>
                  Next →
                </button>
                <button type="button" className="btn btn-outline btn-sm"
                  onClick={() => setRecruiterPage(totalRecruiterPages)}
                  disabled={activePage === totalRecruiterPages}
                  style={{ padding: '4px 8px', fontSize: '11.5px', opacity: activePage === totalRecruiterPages ? 0.5 : 1 }}>
                  Last »
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Export Modal */}
      <ExportOptionsModal
        isOpen={exportModal.open}
        onClose={() => setExportModal({ open: false, type: null })}
        data={activeExportData}
        fieldDefinitions={activeFields}
        title="Centre for UG and PG Studies (CUPGS), BPUT Raurkela"
        subtitle={activeSubtitle}
        filenamePrefix={activePrefix}
        sheetName={activeSheet}
        onSuccess={(fmt, count) =>
          showToast(`Exported ${count} records as ${fmt.toUpperCase()}`, '', 'success')
        }
      />
    </div>
  );
}

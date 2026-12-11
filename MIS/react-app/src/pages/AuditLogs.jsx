import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';

export default function AuditLogs() {
  const { auditLogs } = useApp();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [operationFilter, setOperationFilter] = useState('');
  const [timeframeFilter, setTimeframeFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Category counts for quick filter pills
  const counts = useMemo(() => {
    const c = { total: auditLogs.length, student: 0, company: 0, broadcast: 0, drivesInterns: 0, subAdmin: 0 };
    auditLogs.forEach(l => {
      const act = (l.action || '').toUpperCase();
      if (act.includes('STUDENT')) c.student++;
      else if (act.includes('COMPANY')) c.company++;
      else if (act.includes('BROADCAST')) c.broadcast++;
      else if (act.includes('DRIVE') || act.includes('INTERNSHIP')) c.drivesInterns++;
      else if (act.includes('SUB_ADMIN')) c.subAdmin++;
    });
    return c;
  }, [auditLogs]);

  const isFiltered = Boolean(search || roleFilter || actionFilter || operationFilter || timeframeFilter || sortBy !== 'newest');

  const handleResetFilters = () => {
    setSearch('');
    setRoleFilter('');
    setActionFilter('');
    setOperationFilter('');
    setTimeframeFilter('');
    setSortBy('newest');
  };

  const filtered = useMemo(() => {
    let list = auditLogs.filter(log => {
      // 1. Role Filter
      if (roleFilter && (log.role || '').toLowerCase() !== roleFilter.toLowerCase()) return false;

      // 2. Action Module Filter
      if (actionFilter && !(log.action || '').toUpperCase().includes(actionFilter.toUpperCase())) return false;

      // 3. Operation Type Filter (CREATE, UPDATE, DELETE, APPROVE, REJECT, BROADCAST)
      if (operationFilter) {
        const actStr = `${log.action || ''} ${log.description || ''}`.toUpperCase();
        if (operationFilter === 'CREATE' && !actStr.includes('CREATE') && !actStr.includes('ADD') && !actStr.includes('REGISTER')) return false;
        if (operationFilter === 'UPDATE' && !actStr.includes('UPDATE') && !actStr.includes('EDIT') && !actStr.includes('MODIFY')) return false;
        if (operationFilter === 'DELETE' && !actStr.includes('DELETE') && !actStr.includes('REMOVE')) return false;
        if (operationFilter === 'APPROVE' && !actStr.includes('APPROVE') && !actStr.includes('AUTHORIZE')) return false;
        if (operationFilter === 'REJECT' && !actStr.includes('REJECT') && !actStr.includes('DEACTIVATE')) return false;
        if (operationFilter === 'BROADCAST' && !actStr.includes('BROADCAST') && !actStr.includes('DISPATCH') && !actStr.includes('TRANSMISSION')) return false;
      }

      // 4. Timeframe Filter
      if (timeframeFilter && log.createdAt) {
        const itemTime = new Date(log.createdAt).getTime();
        const now = Date.now();
        if (timeframeFilter === '24h' && now - itemTime > 24 * 60 * 60 * 1000) return false;
        if (timeframeFilter === '7d' && now - itemTime > 7 * 24 * 60 * 60 * 1000) return false;
        if (timeframeFilter === '30d' && now - itemTime > 30 * 24 * 60 * 60 * 1000) return false;
      }

      // 5. Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSearch =
          (log.userName || '').toLowerCase().includes(q) ||
          (log.description || '').toLowerCase().includes(q) ||
          (log.action || '').toLowerCase().includes(q) ||
          (log.targetType || '').toLowerCase().includes(q) ||
          (log.targetId && String(log.targetId).toLowerCase().includes(q)) ||
          (log.role || '').toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }

      return true;
    });

    // Sorting
    list = [...list].sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (sortBy === 'oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      if (sortBy === 'user_asc') return (a.userName || '').localeCompare(b.userName || '');
      if (sortBy === 'action_asc') return (a.action || '').localeCompare(b.action || '');
      return 0;
    });

    return list;
  }, [auditLogs, search, roleFilter, actionFilter, operationFilter, timeframeFilter, sortBy]);

  return (
    <div className="page active" id="page-audit-logs">
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Institutional Activity &amp; Audit Trail</div>
            <div className="card-subtitle">
              Comprehensive log of administrative actions, student profile modifications, company authorizations, and broadcast deliveries
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Showing: <strong>{filtered.length}</strong> of {auditLogs.length} events
            </span>
          </div>
        </div>

        {/* Quick Category Action Pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
          <button
            type="button"
            className={`btn btn-sm ${actionFilter === '' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActionFilter('')}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            All Audit Records ({counts.total})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${actionFilter === 'STUDENT' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActionFilter(actionFilter === 'STUDENT' ? '' : 'STUDENT')}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            Student Records ({counts.student})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${actionFilter === 'COMPANY' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActionFilter(actionFilter === 'COMPANY' ? '' : 'COMPANY')}
            style={{ borderRadius: 'var(--radius-full)', borderColor: 'var(--konark-gold)', color: actionFilter === 'COMPANY' ? undefined : 'var(--primary)' }}
          >
            Recruiter Authorizations ({counts.company})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${actionFilter === 'BROADCAST' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActionFilter(actionFilter === 'BROADCAST' ? '' : 'BROADCAST')}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            Broadcasts ({counts.broadcast})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${actionFilter === 'DRIVE' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActionFilter(actionFilter === 'DRIVE' ? '' : 'DRIVE')}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            Placement Drives ({counts.drivesInterns})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${actionFilter === 'SUB_ADMIN' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActionFilter(actionFilter === 'SUB_ADMIN' ? '' : 'SUB_ADMIN')}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            Sub Admin Staff ({counts.subAdmin})
          </button>
        </div>

        {/* Advanced Filters Toolbar */}
        <div
          style={{
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            marginBottom: '18px',
            background: 'var(--surface-alt, #f8fafc)',
            padding: '12px 14px',
            borderRadius: 'var(--radius-md, 8px)',
            border: '1px solid var(--border-light, #e2e8f0)',
            alignItems: 'center',
          }}
        >
          {/* Search Box with Search Icon & Clear Button */}
          <div className="search-box" style={{ position: 'relative', flex: '1 1 260px', minWidth: '220px' }}>
            <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              type="text"
              placeholder="Search descriptions, admin names, action types..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', paddingRight: search ? '30px' : '14px', margin: 0, fontSize: '13px' }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  fontSize: '14px',
                  lineHeight: 1,
                  padding: '4px',
                }}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* User Role Filter */}
          <select
            className="filter-select"
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
            style={{ flex: '1 1 150px', minWidth: '130px', margin: 0 }}
          >
            <option value="">All Roles</option>
            <option value="Main Admin">Main Admin</option>
            <option value="Sub Admin">Sub Admin (HOD)</option>
            <option value="Company / Recruiter">Company / Recruiter</option>
            <option value="System">System Automated</option>
          </select>

          {/* Module / Action Type */}
          <select
            className="filter-select"
            value={actionFilter}
            onChange={e => setActionFilter(e.target.value)}
            style={{ flex: '1 1 160px', minWidth: '140px', margin: 0 }}
          >
            <option value="">All Action Modules</option>
            <option value="STUDENT">Student Management</option>
            <option value="SUB_ADMIN">Sub Admin Operations</option>
            <option value="COMPANY">Company Authorizations</option>
            <option value="DRIVE">Placement Drives</option>
            <option value="INTERNSHIP">Internships</option>
            <option value="BROADCAST">Broadcasts</option>
            <option value="CIRCULAR">Circulars</option>
            <option value="CACHE">Cache &amp; System</option>
          </select>

          {/* Operation Type (CRUD) */}
          <select
            className="filter-select"
            value={operationFilter}
            onChange={e => setOperationFilter(e.target.value)}
            style={{ flex: '1 1 150px', minWidth: '130px', margin: 0 }}
          >
            <option value="">All Operations</option>
            <option value="CREATE">Create / Register</option>
            <option value="UPDATE">Update / Modify</option>
            <option value="DELETE">Delete / Purge</option>
            <option value="APPROVE">Approve / Authorize</option>
            <option value="REJECT">Reject / Deactivate</option>
            <option value="BROADCAST">Broadcast / Dispatch</option>
          </select>

          {/* Timeframe Window */}
          <select
            className="filter-select"
            value={timeframeFilter}
            onChange={e => setTimeframeFilter(e.target.value)}
            style={{ flex: '1 1 140px', minWidth: '120px', margin: 0 }}
          >
            <option value="">All Time</option>
            <option value="24h">Past 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          {/* Sort By */}
          <select
            className="filter-select"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{ flex: '1 1 150px', minWidth: '130px', margin: 0 }}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="user_asc">User Name (A – Z)</option>
            <option value="action_asc">Action Type (A – Z)</option>
          </select>

          {/* Result Counter & Reset Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
            <span className="tag" style={{ background: 'var(--surface)', border: '1px solid var(--border-light)', fontSize: '11px', fontWeight: 700 }}>
              Showing: {filtered.length} of {auditLogs.length}
            </span>
            {isFiltered && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleResetFilters}
                style={{ fontSize: '11px', padding: '4px 10px', height: 'auto', fontWeight: 700 }}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Audit Table */}
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '155px' }}>Timestamp</th>
                <th style={{ width: '160px' }}>User &amp; Role</th>
                <th style={{ width: '150px' }}>Action Type</th>
                <th style={{ width: '120px' }}>Target</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(log => (
                <tr key={log.id}>
                  <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {log.createdAt
                      ? new Date(log.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—'}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: '13px' }}>
                      {log.userName || 'System'}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--konark-red)', fontWeight: 600 }}>
                      {log.role || 'Main Admin'}
                    </div>
                  </td>
                  <td>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '11px',
                        fontWeight: 700,
                        background: 'rgba(135, 55, 49, 0.08)',
                        color: 'var(--konark-red)',
                        letterSpacing: '0.02em',
                      }}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {log.targetType || 'General'}
                      {log.targetId ? ` #${log.targetId}` : ''}
                    </span>
                  </td>
                  <td style={{ fontSize: '12.5px', color: 'var(--text)' }}>
                    {log.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '36px 14px', color: 'var(--text-muted)' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>
              No audit records matching your criteria
            </div>
            <div style={{ fontSize: '12.5px' }}>
              Administrative modifications will be tracked automatically.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

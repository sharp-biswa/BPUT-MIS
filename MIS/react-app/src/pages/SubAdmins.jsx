import { useState } from 'react';
import { useApp } from '../context/AppContext';

export default function SubAdmins() {
  const { subAdmins, updateSubAdminStatus, deleteSubAdmin, showToast } = useApp();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const filtered = subAdmins.filter(u => {
    const matchesStatus = !statusFilter || u.status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleStatusChange = async (id, newStatus) => {
    setActionLoadingId(id);
    try {
      await updateSubAdminStatus(id, newStatus);
    } catch (err) {
      showToast(err.message || 'Failed to update status', '!', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to remove Sub Admin record for "${name}"?`)) {
      setActionLoadingId(id);
      try {
        await deleteSubAdmin(id);
      } catch (err) {
        showToast(err.message || 'Failed to delete Sub Admin', '!', 'error');
      } finally {
        setActionLoadingId(null);
      }
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Approved':
        return 'tag-success';
      case 'Pending':
        return 'tag-warning';
      case 'Rejected':
        return 'tag-danger';
      case 'Deactivated':
        return 'tag-muted';
      default:
        return 'tag-muted';
    }
  };

  return (
    <div className="page active" id="page-subadmins">
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Sub Admin Authorization &amp; Management</div>
            <div className="card-subtitle">
              Review, authorize, and manage departmental student-management officers
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Total: <strong>{subAdmins.length}</strong> ({subAdmins.filter(s => s.status === 'Pending').length} Pending)
            </span>
          </div>
        </div>

        {/* Filter Controls */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '18px' }}>
          <div className="search-box" style={{ flex: '1 1 260px', minWidth: '220px' }}>
            <svg className="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              type="text"
              placeholder="Search by name, email, or department..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', fontSize: '13px' }}
            />
          </div>

          <select
            className="filter-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Deactivated">Deactivated</option>
          </select>
        </div>

        {/* Sub Admins Table */}
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Officer Name</th>
                <th>Official Email</th>
                <th>Department</th>
                <th>Registration Date</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--text)' }}>{u.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>ID #{u.id}</div>
                  </td>
                  <td>{u.email}</td>
                  <td>{u.department || 'Placement Cell'}</td>
                  <td>
                    {u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—'}
                  </td>
                  <td>
                    <span className={`tag ${getStatusBadgeClass(u.status)}`}>
                      {u.status || 'Pending'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                      {u.status === 'Pending' && (
                        <>
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => handleStatusChange(u.id, 'Approved')}
                            disabled={actionLoadingId === u.id}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-sm btn-outline"
                            style={{ color: 'var(--rose-dark)', borderColor: 'var(--rose-dark)' }}
                            onClick={() => handleStatusChange(u.id, 'Rejected')}
                            disabled={actionLoadingId === u.id}
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {u.status === 'Approved' && (
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => handleStatusChange(u.id, 'Deactivated')}
                          disabled={actionLoadingId === u.id}
                        >
                          Deactivate
                        </button>
                      )}

                      {(u.status === 'Rejected' || u.status === 'Deactivated') && (
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => handleStatusChange(u.id, 'Approved')}
                          disabled={actionLoadingId === u.id}
                        >
                          Re-Approve
                        </button>
                      )}

                      <button
                        className="btn btn-sm btn-outline"
                        style={{ color: 'var(--text-muted)' }}
                        onClick={() => handleDelete(u.id, u.name)}
                        disabled={actionLoadingId === u.id}
                        title="Delete record"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '36px 14px', color: 'var(--text-muted)' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>
              No Sub Admin records found
            </div>
            <div style={{ fontSize: '12.5px' }}>
              New Sub Admins who submit registrations on the login portal will appear here for authorization.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export default function Sidebar() {
  const {
    sidebarCollapsed,
    toggleSidebarCollapse,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    isMainAdmin,
    subAdmins,
    companies,
    trainingPrograms,
    messageLogs,
  } = useApp();

  const handleNavClick = () => {
    if (mobileSidebarOpen) {
      setMobileSidebarOpen(false);
    }
  };

  const pendingSubCount = subAdmins.filter(s => s.status === 'Pending').length;
  const pendingCompCount = companies.filter(c => c.status === 'Pending').length;
  const pendingBroadcastCount = messageLogs.filter(m => m.status === 'Pending').length;

  return (
    <aside
      className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${
        mobileSidebarOpen ? 'mobile-open' : ''
      }`}
      id="sidebar"
    >
      <div className="sidebar-header">
        <div className="sidebar-brand-wrap">
          <img
            src="/BPUT-logo.png"
            alt="BPUT Emblem"
            style={{
              width: '38px',
              height: '38px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
              flexShrink: 0,
            }}
          />
          <div className="sidebar-brand-text">
            <div
              style={{
                fontFamily: 'var(--font-heritage), Cinzel, serif',
                fontWeight: 800,
                fontSize: '15px',
                color: '#fff',
                letterSpacing: '0.02em',
              }}
            >
              BPUT CUPGS
            </div>
            <div style={{ fontSize: '10px', color: '#f7e6d2' }}>
              Training &amp; Placement Cell
            </div>
          </div>
        </div>
        <button
          className="sidebar-collapse-btn"
          onClick={toggleSidebarCollapse}
          title="Collapse / Expand Sidebar"
          aria-label="Toggle sidebar"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            {sidebarCollapsed ? (
              <polyline points="9 18 15 12 9 6" />
            ) : (
              <polyline points="15 18 9 12 15 6" />
            )}
          </svg>
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-heading">Portal Gateway</div>
        <NavLink
          to="/welcome"
          className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
          title="Official BPUT Welcome Portal"
          onClick={handleNavClick}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span className="nav-text-label">Welcome Portal</span>
        </NavLink>

        <div className="nav-heading">Overview</div>
        <NavLink
          to="/dashboard"
          className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
          title="Dashboard"
          onClick={handleNavClick}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <span className="nav-text-label">Dashboard</span>
        </NavLink>

        <div className="nav-heading">Student Management</div>
        <NavLink
          to="/students"
          className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
          title="Student Database"
          onClick={handleNavClick}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87" />
            <path d="M16 3.13a4 4 0 010 7.75" />
          </svg>
          <span className="nav-text-label">Student Database</span>
        </NavLink>

        <NavLink
          to="/import"
          className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
          title="Import / Export Data"
          onClick={handleNavClick}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span className="nav-text-label">Import / Export</span>
        </NavLink>

        <div className="nav-heading">Notices &amp; Announcements</div>
        <NavLink
          to="/notices"
          className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
          title="Manage Official Notices &amp; Gazette"
          onClick={handleNavClick}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          <span className="nav-text-label">Notices</span>
        </NavLink>

        <NavLink
          to="/communicate"
          className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
          title="Broadcast Communications & Requests"
          onClick={handleNavClick}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
          <span className="nav-text-label">Broadcast Hub</span>
          {isMainAdmin && pendingBroadcastCount > 0 && (
            <span className="nav-pill nav-pill-danger" title={`${pendingBroadcastCount} broadcast requests pending approval`}>
              {pendingBroadcastCount}
            </span>
          )}
        </NavLink>

        {/* Main Admin Only Sections */}
        {isMainAdmin && (
          <>
            <div className="nav-heading">Administration</div>

            <NavLink
              to="/subadmins"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="Sub Admin Authorizations"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <polyline points="16 11 18 13 22 9" />
              </svg>
              <span className="nav-text-label">Sub Admins</span>
              {pendingSubCount > 0 && (
                <span className="nav-pill nav-pill-warning" title={`${pendingSubCount} pending review`}>
                  {pendingSubCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/companies"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="Recruiter & Company Registrations"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
              </svg>
              <span className="nav-text-label">Companies</span>
              {pendingCompCount > 0 && (
                <span className="nav-pill nav-pill-warning" title={`${pendingCompCount} pending review`}>
                  {pendingCompCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/audit-logs"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="System Audit & Activity Trail"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <span className="nav-text-label">Audit Logs</span>
            </NavLink>

            <NavLink
              to="/miscellaneous"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="Cohort Lifecycle & Miscellaneous Operations"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span className="nav-text-label">Miscellaneous</span>
            </NavLink>

            <div className="nav-heading">Opportunities &amp; Drives</div>
            <NavLink
              to="/internship-drives"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="Campus Hosted Internship Drives & Dossier Clearance"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polygon points="12 8 8 12 12 16 16 12 12 8" />
              </svg>
              <span className="nav-text-label">Internship Drives</span>
            </NavLink>

            <NavLink
              to="/internships"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="Corporate Internship Tracker"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
              </svg>
              <span className="nav-text-label">Internship Tracker</span>
            </NavLink>

            <NavLink
              to="/drives"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="Placement Drives"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span className="nav-text-label">Placement Drives</span>
            </NavLink>

            <NavLink
              to="/training"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="Training Programs"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
              </svg>
              <span className="nav-text-label">Training Programs</span>
              {trainingPrograms.length > 0 && (
                <span className="nav-pill nav-pill-count" id="badge-training-count">
                  {trainingPrograms.length}
                </span>
              )}
            </NavLink>

            <div className="nav-heading">Reports &amp; Analytics</div>

            <NavLink
              to="/reports"
              className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}
              title="Analytics &amp; Intelligence Reports"
              onClick={handleNavClick}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 20V10M12 20V4M6 20v-6" />
              </svg>
              <span className="nav-text-label">Analytics &amp; Reports</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <span className="sidebar-footer-text">
          {isMainAdmin ? 'Main Administration' : 'Sub Admin Portal'}
        </span>
        <span style={{ color: '#fbbf24', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '5px' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#fbbf24' }}></span>
          <span className="sidebar-footer-text" style={{ color: '#fff' }}>Official</span>
        </span>
      </div>
    </aside>
  );
}

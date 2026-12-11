import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import CacheCleanerModal from '../Modals/CacheCleanerModal';

export default function Topbar({ onOpenProfile }) {
  const {
    theme,
    toggleTheme,
    currentUser,
    isMainAdmin,
    logout,
    globalBatch,
    setGlobalBatch,
    availableBatches,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    showToast,
  } = useApp();

  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [cacheModalOpen, setCacheModalOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Page title mapping
  const titles = {
    '/': 'Executive Placement Dashboard',
    '/welcome': 'Welcome Portal',
    '/dashboard': 'Executive Placement Dashboard',
    '/drilldown': 'Cohort Metric Intelligence',
    '/import': 'Data Import & Export Center',
    '/export': 'Data Export Center',
    '/students': 'Student Candidate Registry',
    '/subadmins': 'Sub Admin Authorizations',
    '/companies': 'Recruiter Registrations',
    '/audit-logs': 'Activity & Audit Trail Logs',
    '/internship-drives': 'Campus Internship Drives & Clearance',
    '/internships': 'Internship Tracker',
    '/drives': 'Placement Drives',
    '/training': 'Training Programs',
    '/circulars': 'Official Notices & Gazette',
    '/notices': 'Official Notices & Gazette',
    '/communicate': 'Broadcast Hub',
    '/reports': 'Placement Intelligence & Reports',
    '/miscellaneous': 'Cohort Lifecycle Operations',
  };

  const currentTitle = titles[location.pathname] || 'CUPGS Management Portal';

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/welcome');
  };

  const userInitials = (currentUser?.name || 'Administrator')
    .split(' ')
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="mobile-toggle"
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            title="Toggle Navigation Menu"
            aria-label="Toggle Navigation"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="page-title" id="current-page-title">
            {currentTitle}
          </div>
        </div>

        <div className="topbar-right">
          {/* Quick Welcome Portal Link */}
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/welcome')}
            title="Visit Public Welcome Portal"
            style={{
              border: '1.5px solid var(--konark-red)',
              color: 'var(--konark-red)',
              background: 'var(--surface)',
              fontWeight: 800,
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: 'var(--radius-full)',
              cursor: 'pointer',
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>Welcome Portal</span>
          </button>



          {/* Global Batch Cohort Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 800,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
              }}
            >
              Cohort:
            </span>
            <select
              className="filter-select"
              value={globalBatch}
              onChange={e => setGlobalBatch(e.target.value)}
              style={{ fontWeight: 700 }}
            >
              <option value="">All Batches</option>
              {availableBatches.map(b => (
                <option key={b} value={b}>
                  Batch {b}
                </option>
              ))}
            </select>
          </div>

          {/* User Profile Dropdown */}
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <div
              className="user-menu-btn"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
            >
              <div className="user-avatar" id="top-user-avatar">
                {userInitials}
              </div>
              <div className="user-info-text">
                <div className="user-name" id="top-user-name">
                  {currentUser?.name || 'Administrator'}
                </div>
                <span className="user-role-badge" id="top-user-role">
                  {currentUser?.role || 'Main Admin'}
                </span>
              </div>
              <span style={{ fontSize: '10px', color: 'var(--text-dim)', marginLeft: '2px' }}>
                ▼
              </span>
            </div>

            {userDropdownOpen && (
              <div
                className="dropdown-menu open"
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '8px',
                  display: 'block',
                  minWidth: '200px',
                }}
              >
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setUserDropdownOpen(false);
                    onOpenProfile();
                  }}
                >
                  Profile Details
                </button>

                {isMainAdmin && (
                  <button
                    className="dropdown-item"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      setCacheModalOpen(true);
                    }}
                  >
                    Clear Application Cache
                  </button>
                )}

                <div className="dropdown-divider"></div>
                <button
                  className="dropdown-item danger"
                  onClick={() => {
                    setUserDropdownOpen(false);
                    handleLogout();
                  }}
                >
                  Terminate Session
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Safe Cache Cleaner Dialog */}
      <CacheCleanerModal
        isOpen={cacheModalOpen}
        onClose={() => setCacheModalOpen(false)}
        onSuccess={(msg) => showToast(msg, '✓', 'success')}
      />
    </>
  );
}

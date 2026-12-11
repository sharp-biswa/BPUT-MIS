import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Toast from '../Toast/Toast';
import UserProfileModal from '../Modals/UserProfileModal';

export default function Layout() {
  const { sidebarCollapsed } = useApp();
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  return (
    <div className="app-shell" id="app-shell">
      <Sidebar />
      <div className={`main-wrapper ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Topbar onOpenProfile={() => setProfileModalOpen(true)} />
        <main className="page-container">
          <Outlet />
        </main>
      </div>

      <Toast />
      <UserProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  );
}

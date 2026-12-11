import { Routes, Route, Navigate } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Layout from './components/Layout/Layout';
import Welcome from './pages/Welcome';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Drilldown from './pages/Drilldown';
import ImportExport from './pages/ImportExport';
import Students from './pages/Students';
import Internships from './pages/Internships';
import InternshipDrives from './pages/InternshipDrives';
import Drives from './pages/Drives';
import Training from './pages/Training';
import Communication from './pages/Communication';
import Circulars from './pages/Circulars';
import Reports from './pages/Reports';
import SubAdmins from './pages/SubAdmins';
import Companies from './pages/Companies';
import AuditLogs from './pages/AuditLogs';
import Miscellaneous from './pages/Miscellaneous';

function ProtectedRoute({ children }) {
  const { currentUser } = useApp();
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function MainAdminRoute({ children }) {
  const { isMainAdmin } = useApp();
  if (!isMainAdmin) {
    return <Navigate to="/students" replace />;
  }
  return children;
}

export default function App() {
  const { currentUser } = useApp();

  return (
    <Routes>
      {/* Public Classical Konark Welcome Portal (Appears First) */}
      <Route path="/" element={<Welcome />} />
      <Route path="/welcome" element={<Welcome />} />

      <Route
        path="/login"
        element={currentUser ? <Navigate to="/dashboard" replace /> : <Login />}
      />

      {/* Protected Administrative Portal */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/drilldown" element={<Drilldown />} />
        <Route path="/import" element={<ImportExport />} />
        <Route path="/export" element={<ImportExport defaultTab="export" />} />
        <Route path="/students" element={<Students />} />
        <Route path="/circulars" element={<Circulars />} />
        <Route path="/notices" element={<Circulars />} />

        {/* Main Admin Only Features */}
        <Route
          path="/subadmins"
          element={
            <MainAdminRoute>
              <SubAdmins />
            </MainAdminRoute>
          }
        />
        <Route
          path="/companies"
          element={
            <MainAdminRoute>
              <Companies />
            </MainAdminRoute>
          }
        />
        <Route
          path="/audit-logs"
          element={
            <MainAdminRoute>
              <AuditLogs />
            </MainAdminRoute>
          }
        />
        <Route
          path="/miscellaneous"
          element={
            <MainAdminRoute>
              <Miscellaneous />
            </MainAdminRoute>
          }
        />
        <Route path="/internship-drives" element={<InternshipDrives />} />
        <Route
          path="/internships"
          element={<Internships />}
        />
        <Route
          path="/drives"
          element={
            <MainAdminRoute>
              <Drives />
            </MainAdminRoute>
          }
        />
        <Route
          path="/training"
          element={
            <MainAdminRoute>
              <Training />
            </MainAdminRoute>
          }
        />
        <Route path="/communicate" element={<Communication />} />
        <Route
          path="/reports"
          element={
            <MainAdminRoute>
              <Reports />
            </MainAdminRoute>
          }
        />
      </Route>

      <Route
        path="*"
        element={<Navigate to={currentUser ? '/dashboard' : '/welcome'} replace />}
      />
    </Routes>
  );
}

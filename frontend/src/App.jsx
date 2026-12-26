import React, { useContext } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom';
import { AuthContext } from './context/AuthContext';

// Public Pages
import LandingPage from './pages/LandingPage';
import OfficerLogin from './pages/officer/OfficerLogin';
import CitizenLogin from './pages/citizen/CitizenLogin';
import CitizenRegister from './pages/citizen/CitizenRegister';
import AdminLogin from './pages/admin/AdminLogin';

// Protected Pages
import CitizenDashboard from './pages/citizen/CitizenDashboard';
import OfficerPortal from './pages/officer/OfficerPortal';
import SetPassword from './pages/officer/SetPassword';
import OfficerProfile from './pages/officer/OfficerProfile';
import OfficerDashboard from './pages/officer/OfficerDashboard';

// Admin Layout + Admin Components
import AdminLayout from './pages/admin/AdminLayout';
import OfficerManagementPage from './components/admin/OfficerManagementPage';
import InfrastructurePage from './components/admin/InfrastructurePage';
import SystemAdminsPage from './components/admin/SystemAdminsPage';

const ProtectedRoute = ({ allowedRoles }) => {
  const { user } = useContext(AuthContext);

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

const App = () => {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/officer/login" element={<OfficerLogin />} />
          <Route path="/citizen/login" element={<CitizenLogin />} />
          <Route path="/citizen/register" element={<CitizenRegister />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/setup-password" element={<SetPassword />} />
          
          {/* Officer Protected Route */}
          <Route
            element={
              <ProtectedRoute
                allowedRoles={['officer', 'office_admin', 'super_admin']}
              />
            }
          >
            <Route path="/officer/profile" element={<OfficerProfile />} />
            <Route path="/officer/dashboard" element={<OfficerDashboard />} />
            <Route path="/portal" element={<OfficerPortal />} />
          </Route>

          {/* Citizen Protected Route */}
          <Route element={<ProtectedRoute allowedRoles={['citizen']} />}>
            <Route path="/dashboard" element={<CitizenDashboard />} />
          </Route>

          {/* Admin Protected Routes */}
          <Route
            element={
              <ProtectedRoute
                allowedRoles={['super_admin', 'office_admin']}
              />
            }
          >
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="officers" replace />} />
              <Route path="officers" element={<OfficerManagementPage />} />
              <Route path="offices" element={<InfrastructurePage />} />
              <Route path="admins" element={<SystemAdminsPage />} />
            </Route>
          </Route>

          {/* Fallback Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from './context/AuthContext';
import { PageLoader } from './components/ui/Feedback';
import { AuroraBackground } from './components/layout/Brand';
import { useToast } from './components/ui/Toast';

// Route-level code splitting: each portal only downloads what it needs
const LandingPage = lazy(() => import('./pages/LandingPage'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CitizenLogin = lazy(() => import('./pages/citizen/CitizenLogin'));
const CitizenRegister = lazy(() => import('./pages/citizen/CitizenRegister'));
const CitizenDashboard = lazy(() => import('./pages/citizen/CitizenDashboard'));
const OfficerLogin = lazy(() => import('./pages/officer/OfficerLogin'));
const SetPassword = lazy(() => import('./pages/officer/SetPassword'));
const OfficerLayout = lazy(() => import('./pages/officer/OfficerLayout'));
const OfficerDashboard = lazy(() => import('./pages/officer/OfficerDashboard'));
const OfficerHistory = lazy(() => import('./pages/officer/OfficerHistory'));
const OfficerProfile = lazy(() => import('./pages/officer/OfficerProfile'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const OfficersPage = lazy(() => import('./pages/admin/OfficersPage'));
const OfficesPage = lazy(() => import('./pages/admin/OfficesPage'));
const AttendancePage = lazy(() => import('./pages/admin/AttendancePage'));
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'));
const AdminsPage = lazy(() => import('./pages/admin/AdminsPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));

/** Only lets through users with one of the allowed roles. */
const ProtectedRoute = ({ roles }) => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const loginPath = roles.includes('citizen') ? '/citizen/login' : roles.includes('officer') ? '/officer/login' : '/admin/login';
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />;
  }
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
};

/** Login/signup pages bounce already-signed-in users to their dashboard. */
const GuestRoute = () => {
  const { user } = useAuth();
  return user ? <Navigate to={homeFor(user.role)} replace /> : <Outlet />;
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    // Block body: newer browsers return a Promise from scrollTo, which React
    // would otherwise treat as an (invalid) effect cleanup function
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

/** Surface "session expired" as a toast wherever the user is. */
const SessionWatcher = () => {
  const { expiredMessage, clearExpiredMessage } = useAuth();
  const toast = useToast();
  useEffect(() => {
    if (expiredMessage) {
      toast.info(expiredMessage);
      clearExpiredMessage();
    }
  }, [expiredMessage, clearExpiredMessage, toast]);
  return null;
};

const Fallback = () => (
  <>
    <AuroraBackground intensity="subtle" />
    <PageLoader />
  </>
);

const ADMIN_ROLES = ['super_admin', 'office_admin'];

const App = () => (
  <BrowserRouter>
    <ScrollToTop />
    <SessionWatcher />
    <Suspense fallback={<Fallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/setup-password" element={<SetPassword />} />

        <Route element={<GuestRoute />}>
          <Route path="/citizen/login" element={<CitizenLogin />} />
          <Route path="/citizen/register" element={<CitizenRegister />} />
          <Route path="/officer/login" element={<OfficerLogin />} />
          <Route path="/admin/login" element={<AdminLogin />} />
        </Route>

        <Route element={<ProtectedRoute roles={['citizen']} />}>
          <Route path="/dashboard" element={<CitizenDashboard />} />
        </Route>

        <Route element={<ProtectedRoute roles={['officer']} />}>
          <Route path="/officer" element={<OfficerLayout />}>
            <Route index element={<OfficerDashboard />} />
            <Route path="history" element={<OfficerHistory />} />
            <Route path="profile" element={<OfficerProfile />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={ADMIN_ROLES} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="officers" element={<OfficersPage />} />
            <Route path="offices" element={<OfficesPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="admins" element={<AdminsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Legacy URLs from the previous version */}
        <Route path="/portal" element={<Navigate to="/officer" replace />} />
        <Route path="/officer/dashboard" element={<Navigate to="/officer" replace />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </BrowserRouter>
);

export default App;

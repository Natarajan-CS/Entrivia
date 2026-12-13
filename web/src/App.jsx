
import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import SuperAdminLoginPage from './pages/SuperAdminLoginPage';
import RegisterOrganization from './pages/RegisterOrganization';
import OrganizationDashboard from './pages/OrganizationDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import ResidentLoginPage from './pages/ResidentLoginPage';
import ResidentDashboard from './pages/ResidentDashboard';
import SecurityGuardLoginPage from './pages/SecurityGuardLoginPage';
import SecurityGuardDashboard from './pages/SecurityGuardDashboard';
import NotFoundPage from './pages/NotFoundPage';

import SmoothScroll from './components/common/SmoothScroll';

export default function App() {
  return (
    <BrowserRouter>
      <SmoothScroll />

      <Routes>
        {/* Public Routes */}

        <Route
          path="/"
          element={<LandingPage />}
        />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/admin/login"
          element={<AdminLoginPage />}
        />

        <Route
          path="/super-admin/login"
          element={<SuperAdminLoginPage />}
        />

        <Route
          path="/register"
          element={<RegisterOrganization />}
        />

        {/* Organization Admin Dashboard */}

        <Route
          path="/dashboard"
          element={<OrganizationDashboard />}
        />

        {/* Super Admin Dashboard */}

        <Route
          path="/super-admin"
          element={<SuperAdminDashboard />}
        />

        {/* Employee Dashboard */}

        <Route
          path="/employee/dashboard"
          element={<EmployeeDashboard />}
        />

        {/* Resident Authentication & Dashboard */}

        <Route
          path="/resident/login"
          element={<ResidentLoginPage />}
        />

        <Route
          path="/resident/dashboard"
          element={<ResidentDashboard />}
        />

        {/* Security Guard Authentication & Dashboard */}

        <Route
          path="/guard/login"
          element={<SecurityGuardLoginPage />}
        />

        <Route
          path="/guard/dashboard"
          element={<SecurityGuardDashboard />}
        />

        {/* Not Found */}

        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Routes>
    </BrowserRouter>
  );
}

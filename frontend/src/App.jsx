import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { useAuth } from './hooks/useAuth.js';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import { PageLoader } from './components/common/UI.jsx';

import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';

import HRDashboard from './pages/hr/HRDashboard.jsx';
import Employees from './pages/hr/Employees.jsx';
import EmployeeDetail from './pages/hr/EmployeeDetail.jsx';
import Departments from './pages/hr/Departments.jsx';
import HRLeaves from './pages/hr/Leaves.jsx';
import HRAttendance from './pages/hr/Attendance.jsx';
import ResumeScreening from './pages/hr/ResumeScreening.jsx';
import ScreeningReport from './pages/hr/ScreeningReport.jsx';

import EmployeeDashboard from './pages/employee/EmployeeDashboard.jsx';
import MyProfile from './pages/employee/MyProfile.jsx';
import ApplyLeave from './pages/employee/ApplyLeave.jsx';
import MyLeaves from './pages/employee/MyLeaves.jsx';
import MyAttendance from './pages/employee/MyAttendance.jsx';

function HomeRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <PageLoader label="Loading HRFlow..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'hr' ? '/hr/dashboard' : '/employee/dashboard'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* HR / Admin Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['hr']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/hr/dashboard" element={<HRDashboard />} />
                <Route path="/hr/employees" element={<Employees />} />
                <Route path="/hr/employees/:id" element={<EmployeeDetail />} />
                <Route path="/hr/departments" element={<Departments />} />
                <Route path="/hr/leaves" element={<HRLeaves />} />
                <Route path="/hr/attendance" element={<HRAttendance />} />
                <Route path="/hr/resume-screening" element={<ResumeScreening />} />
                <Route path="/hr/resume-screening/:id" element={<ScreeningReport />} />
              </Route>
            </Route>

            {/* Employee Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
                <Route path="/employee/profile" element={<MyProfile />} />
                <Route path="/employee/apply-leave" element={<ApplyLeave />} />
                <Route path="/employee/leaves" element={<MyLeaves />} />
                <Route path="/employee/attendance" element={<MyAttendance />} />
              </Route>
            </Route>

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

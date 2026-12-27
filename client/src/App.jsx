import { Navigate, Route, Routes } from 'react-router-dom'
import { USER_ROLES } from './auth/roles'
import {
  PublicOnlyRoute,
  RequireAuth,
  RequireRole,
} from './routing/RouteGuards'
import LandingPage from './pages/LandingPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import EmployeeDashboard from './pages/EmployeeDashboard'
import EmployeeManagementPage from './pages/EmployeeManagementPage'
import EmployeeProfilePage from './pages/EmployeeProfilePage'
import EmployeeSchedulePage from './pages/EmployeeSchedulePage'
import AvailabilityPage from './pages/AvailabilityPage'
import RequestReplacementPage from './pages/RequestReplacementPage'
import IncomingRequestsPage from './pages/IncomingRequestsPage'
import MyReplacementRequestsPage from './pages/MyReplacementRequestsPage'
import NotificationsPage from './pages/NotificationsPage'
import LoginPage from './pages/LoginPage'
import ManagerDashboard from './pages/ManagerDashboard'
import ManagerSchedulePage from './pages/ManagerSchedulePage'
import ReplacementApprovalsPage from './pages/ReplacementApprovalsPage'
import WorkloadAnalyticsPage from './pages/WorkloadAnalyticsPage'
import ActivityHistoryPage from './pages/ActivityHistoryPage'
import ManagerProfilePage from './pages/ManagerProfilePage'
import { managerNavigation } from './navigation'

function App() {
  return (
    <Routes>
      <Route element={<Navigate replace to="/login" />} path="/" />
      <Route element={<LandingPage />} path="/status" />
      <Route
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
        path="/login"
      />
      <Route
        element={
          <RequireAuth>
            <ChangePasswordPage />
          </RequireAuth>
        }
        path="/change-password"
      />
      <Route
        element={
          <RequireAuth>
            <RequireRole role={USER_ROLES.MANAGER}>
              <ManagerDashboard />
            </RequireRole>
          </RequireAuth>
        }
        path="/manager"
      />
      <Route
        element={
          <RequireAuth>
            <RequireRole role={USER_ROLES.MANAGER}>
              <EmployeeManagementPage />
            </RequireRole>
          </RequireAuth>
        }
        path="/manager/employees"
      />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.MANAGER}><ManagerSchedulePage /></RequireRole></RequireAuth>} path="/manager/schedule" />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.MANAGER}><ReplacementApprovalsPage /></RequireRole></RequireAuth>} path="/manager/approvals" />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.MANAGER}><WorkloadAnalyticsPage /></RequireRole></RequireAuth>} path="/manager/analytics" />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.MANAGER}><ActivityHistoryPage /></RequireRole></RequireAuth>} path="/manager/activity" />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.MANAGER}><NotificationsPage navigation={managerNavigation} /></RequireRole></RequireAuth>} path="/manager/notifications" />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.MANAGER}><ManagerProfilePage /></RequireRole></RequireAuth>} path="/manager/profile" />
      <Route
        element={
          <RequireAuth>
            <RequireRole role={USER_ROLES.EMPLOYEE}>
              <EmployeeDashboard />
            </RequireRole>
          </RequireAuth>
        }
        path="/employee"
      />
      <Route
        element={
          <RequireAuth>
            <RequireRole role={USER_ROLES.EMPLOYEE}>
              <EmployeeProfilePage />
            </RequireRole>
          </RequireAuth>
        }
        path="/employee/profile"
      />
      <Route
        element={<RequireAuth><RequireRole role={USER_ROLES.EMPLOYEE}><EmployeeSchedulePage /></RequireRole></RequireAuth>}
        path="/employee/schedule"
      />
      <Route
        element={<RequireAuth><RequireRole role={USER_ROLES.EMPLOYEE}><AvailabilityPage /></RequireRole></RequireAuth>}
        path="/employee/availability"
      />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.EMPLOYEE}><RequestReplacementPage /></RequireRole></RequireAuth>} path="/employee/request-replacement" />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.EMPLOYEE}><IncomingRequestsPage /></RequireRole></RequireAuth>} path="/employee/incoming-requests" />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.EMPLOYEE}><MyReplacementRequestsPage /></RequireRole></RequireAuth>} path="/employee/my-requests" />
      <Route element={<RequireAuth><RequireRole role={USER_ROLES.EMPLOYEE}><NotificationsPage /></RequireRole></RequireAuth>} path="/employee/notifications" />
      <Route element={<Navigate replace to="/login" />} path="*" />
    </Routes>
  )
}

export default App

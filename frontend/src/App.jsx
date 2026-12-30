import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { UniversityProvider } from './context/UniversityContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import StudentDetailPage from './pages/StudentDetailPage';
import SupervisorsPage from './pages/SupervisorsPage';
import SupervisorDetailPage from './pages/SupervisorDetailPage';
import ProposalsPage from './pages/ProposalsPage';
import ProjectsPage from './pages/ProjectsPage';
import SupervisionPage from './pages/SupervisionPage';
import ThesisPage from './pages/ThesisPage';
import EvaluationsPage from './pages/EvaluationsPage';
import DefensesPage from './pages/DefensesPage';
import DocumentsPage from './pages/DocumentsPage';
import NotificationsPage from './pages/NotificationsPage';
import ReportsPage from './pages/ReportsPage';
import DepartmentsPage from './pages/DepartmentsPage';
import UsersPage from './pages/UsersPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <UniversityProvider>
      <AuthProvider>
        <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/proposals" element={<ProposalsPage />} />
              <Route path="/thesis" element={<ThesisPage />} />
              <Route path="/evaluations" element={<EvaluationsPage />} />
              <Route path="/defenses" element={<DefensesPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />

              <Route element={<ProtectedRoute allowedRoles={['admin', 'coordinator', 'supervisor']} />}>
                <Route path="/students" element={<StudentsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['admin', 'coordinator', 'supervisor', 'student']} />}>
                <Route path="/students/:id" element={<StudentDetailPage />} />
                <Route path="/supervisors" element={<SupervisorsPage />} />
                <Route path="/supervisors/:id" element={<SupervisorDetailPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/supervision" element={<SupervisionPage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['admin', 'coordinator']} />}>
                <Route path="/departments" element={<DepartmentsPage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="/users" element={<UsersPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </UniversityProvider>
  );
}

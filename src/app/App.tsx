import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { RequireAuth, RequireRole } from './guards'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
// Every feature page is code-split for fast startup.
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'))
const UsersPage = lazy(() => import('@/features/users/UsersPage'))
const SystemPage = lazy(() => import('@/features/system/SystemPage'))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'))
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage'))
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage'))
const ProjectsPage = lazy(() => import('@/features/projects/ProjectsPage'))
const TasksPage = lazy(() => import('@/features/tasks/TasksPage'))
const CrmPage = lazy(() => import('@/features/crm/CrmPage'))
const FinancePage = lazy(() => import('@/features/finance/FinancePage'))
const AiCenterPage = lazy(() => import('@/features/ai/AiCenterPage'))
const AnalyticsPage = lazy(() => import('@/features/analytics/AnalyticsPage'))
const MessagesPage = lazy(() => import('@/features/messages/MessagesPage'))
const CalendarPage = lazy(() => import('@/features/calendar/CalendarPage'))
const LogsPage = lazy(() => import('@/features/logs/LogsPage'))
const FilesPage = lazy(() => import('@/features/files/FilesPage'))

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route
          path="/users"
          element={
            <RequireRole roles={['ADMIN', 'MODERATOR', 'MANAGER']}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/crm" element={<CrmPage />} />
        <Route path="/crm/pipeline" element={<CrmPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route
          path="/finance"
          element={
            <RequireRole roles={['ADMIN', 'MANAGER']}>
              <FinancePage />
            </RequireRole>
          }
        />
        <Route path="/ai" element={<AiCenterPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route
          path="/logs"
          element={
            <RequireRole roles={['ADMIN', 'MODERATOR']}>
              <LogsPage />
            </RequireRole>
          }
        />
        <Route path="/files" element={<FilesPage />} />
        <Route path="/system" element={<SystemPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

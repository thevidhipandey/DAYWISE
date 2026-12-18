import { QueryClientProvider } from '@tanstack/react-query'
import { lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { ProfileProvider } from '@/features/account/ProfileProvider'
import { ForgotPasswordPage, ResetPasswordPage, SignInPage, SignUpPage } from '@/features/auth/AuthPages'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { GuestOnly, RequireAuth } from '@/features/auth/RequireAuth'
import { ToastProvider } from '@/components/ui/Toast'
import { HomePage } from '@/features/home/HomePage'
import { ThemeProvider } from '@/features/theme/ThemeProvider'
import { UpdatePrompt } from '@/features/pwa/UpdatePrompt'
import { queryClient } from '@/lib/query'

// Home loads with the app. Each other page loads the first time it is opened (the installed app keeps them all),
// and Wrapped brings the charting library, so it is kept out of the first load too.
const TasksPage = lazy(() => import('@/features/tasks/TasksPage').then((module) => ({ default: module.TasksPage })))
const PlannerPage = lazy(() => import('@/features/planner/PlannerPage').then((module) => ({ default: module.PlannerPage })))
const HabitsPage = lazy(() => import('@/features/habits/HabitsPage').then((module) => ({ default: module.HabitsPage })))
const NotesPage = lazy(() => import('@/features/notes/NotesPage').then((module) => ({ default: module.NotesPage })))
const AcademicsPage = lazy(() => import('@/features/academics/AcademicsPage').then((module) => ({ default: module.AcademicsPage })))
const WrappedPage = lazy(() => import('@/features/wrapped/WrappedPage').then((module) => ({ default: module.WrappedPage })))
const AccountPage = lazy(() => import('@/features/account/AccountPage').then((module) => ({ default: module.AccountPage })))

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ProfileProvider>
            <ToastProvider>
              <UpdatePrompt />
              <BrowserRouter>
                <Routes>
                  <Route element={<GuestOnly />}>
                    <Route path="/sign-in" element={<SignInPage />} />
                    <Route path="/sign-up" element={<SignUpPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  </Route>
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route element={<RequireAuth />}>
                    <Route element={<AppShell />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/tasks" element={<TasksPage />} />
                      <Route path="/planner" element={<PlannerPage />} />
                      <Route path="/habits" element={<HabitsPage />} />
                      <Route path="/notes" element={<NotesPage />} />
                      <Route path="/academics" element={<AcademicsPage />} />
                      <Route path="/wrapped" element={<WrappedPage />} />
                      <Route path="/account" element={<AccountPage />} />
                    </Route>
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </ToastProvider>
          </ProfileProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

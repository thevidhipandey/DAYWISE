import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { AccountPage } from '@/features/account/AccountPage'
import { ProfileProvider } from '@/features/account/ProfileProvider'
import { ForgotPasswordPage, ResetPasswordPage, SignInPage, SignUpPage } from '@/features/auth/AuthPages'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { GuestOnly, RequireAuth } from '@/features/auth/RequireAuth'
import { ToastProvider } from '@/components/ui/Toast'
import { HomePage } from '@/features/home/HomePage'
import { HabitsPage } from '@/features/habits/HabitsPage'
import { NotesPage } from '@/features/notes/NotesPage'
import { PlannerPage } from '@/features/planner/PlannerPage'
import { TasksPage } from '@/features/tasks/TasksPage'
import { AcademicsPage } from '@/features/academics/AcademicsPage'
import { ThemeProvider } from '@/features/theme/ThemeProvider'
import { UpdatePrompt } from '@/features/pwa/UpdatePrompt'
import { queryClient } from '@/lib/query'

// Wrapped brings the charting library, so it loads only when opened.
const WrappedPage = lazy(() => import('@/features/wrapped/WrappedPage').then((module) => ({ default: module.WrappedPage })))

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
                      <Route path="/wrapped" element={<Suspense fallback={<p role="status" className="text-muted italic">Loading</p>}><WrappedPage /></Suspense>} />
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

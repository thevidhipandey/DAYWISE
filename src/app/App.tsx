import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { AccountPage } from '@/features/account/AccountPage'
import { ProfileProvider } from '@/features/account/ProfileProvider'
import { ForgotPasswordPage, ResetPasswordPage, SignInPage, SignUpPage } from '@/features/auth/AuthPages'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { GuestOnly, RequireAuth } from '@/features/auth/RequireAuth'
import { ThemeProvider } from '@/features/theme/ThemeProvider'
import { SectionPage } from '@/pages/SectionPage'
import { sections } from './navigation'

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ProfileProvider>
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
                  {sections.map((section) => (
                    <Route key={section.path} path={section.path} element={<SectionPage section={section} />} />
                  ))}
                  <Route path="/account" element={<AccountPage />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ProfileProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

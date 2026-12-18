import { lazy, Suspense } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { PageLoader } from '@/components/ui/PageLoader'
import { AuthLayout } from './AuthLayout'
import { useAuth } from './AuthProvider'

// Only signed-out visitors need it, so it stays out of the app's own bundle.
const LandingPage = lazy(() => import('@/features/landing/LandingPage').then((module) => ({ default: module.LandingPage })))

/** Signed in: the app. Signed out: the landing page on `/`, and the sign-in screen everywhere else. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <PageLoader />
  if (status === 'signed-out') {
    if (location.pathname !== '/') return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
    return (
      <Suspense fallback={<PageLoader />}>
        <LandingPage />
      </Suspense>
    )
  }
  if (status === 'unconfigured') {
    return (
      <AuthLayout title="Almost ready." subtitle="daywise. is not connected to its database yet.">
        <p className="text-muted">
          Add the Supabase URL and publishable key listed in .env.example to .env, then restart the app.
        </p>
      </AuthLayout>
    )
  }
  return <Outlet />
}

/** Keeps signed-in people off the sign-in screens. */
export function GuestOnly() {
  const { status } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from
  if (status === 'loading') return <PageLoader />
  if (status === 'signed-in') return <Navigate to={from ?? '/'} replace />
  return <Outlet />
}

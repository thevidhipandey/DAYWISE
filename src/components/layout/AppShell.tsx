import { Outlet } from 'react-router'
import { useAuth } from '@/features/auth/AuthProvider'
import { MobileNav } from './MobileNav'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppShell() {
  const { status } = useAuth()
  return (
    <>
      <a
        href="#content"
        className="sr-only z-30 rounded-control bg-popover px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="px-[18px] pt-[35px] pb-[128px] lg:ml-[212px] lg:px-[43px] lg:pt-[29px] lg:pb-12">
        <div className="mx-auto max-w-[1320px]">
          <div className="min-h-[51px] lg:min-h-0">
            <Topbar />
          </div>
          <main id="content" tabIndex={-1} className="mt-[26px] outline-none lg:mt-[23px]">
            <Outlet />
          </main>
          {status === 'preview' && (
            <p className="mt-6 text-xs text-muted italic">
              Preview without an account: Supabase is not connected yet.
            </p>
          )}
        </div>
      </div>
      <MobileNav />
    </>
  )
}

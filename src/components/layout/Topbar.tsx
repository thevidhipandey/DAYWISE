import { Plus, Search, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { sections } from '@/app/navigation'
import { Wordmark } from '@/components/brand/Wordmark'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { useOpenSearch } from '@/features/search/SearchProvider'
import { ThemeToggle } from '@/features/theme/ThemeToggle'

const square = 'grid h-[39px] w-[43px] place-items-center rounded-control border border-edge'

export function Topbar() {
  const { pathname } = useLocation()
  const openSearch = useOpenSearch()
  const quickAdd = useQuickAdd()
  const label = sections.find((section) => section.path === pathname)?.label ?? 'Account'
  return (
    <>
      <div className="hidden h-[39px] items-center justify-between lg:flex">
        <nav aria-label="Breadcrumb" className="flex gap-2.5 text-[13px]">
          <span className="text-muted">Workspace</span>
          <span className="text-muted" aria-hidden="true">/</span>
          <span aria-current="page" className="font-medium">{label}</span>
        </nav>
        <div className="flex gap-2.5">
          <ThemeToggle />
          <button type="button" onClick={openSearch} className="flex h-[39px] w-[214px] items-center rounded-control border border-edge bg-control px-3.5 text-[13px]">
            <Search size={15} strokeWidth={1.5} aria-hidden="true" />
            <span className="ml-3.5">Search everything</span>
            <kbd className="ml-auto font-sans text-[10px] tracking-[0.06em] text-muted">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => quickAdd()} className="flex h-[39px] w-[113px] items-center justify-center gap-2.5 rounded-control border border-edge bg-cta text-[13px] font-medium text-cta-ink">
            <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
            Quick add
          </button>
        </div>
      </div>

      <div className="flex items-start justify-between lg:hidden">
        <Link to="/" aria-label="daywise. home" className="pt-[3px]">
          <Wordmark />
          {pathname === '/' && (
            <span className="mt-1 ml-[35px] block text-[11px] leading-none font-light text-muted italic">
              Your days, thoughtfully planned.
            </span>
          )}
        </Link>
        <div className="flex gap-[7px]">
          <Link to="/account" aria-label="Account and appearance" className={`${square} bg-control`}>
            <UserRound size={17} strokeWidth={1.5} />
          </Link>
          <button type="button" onClick={openSearch} aria-label="Search" className={`${square} bg-control`}>
            <Search size={17} strokeWidth={1.5} />
          </button>
          <button type="button" onClick={() => quickAdd()} aria-label="Quick add" className={`${square} bg-cta text-cta-ink`}>
            <Plus size={17} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </>
  )
}

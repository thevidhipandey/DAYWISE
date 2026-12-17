import { UserRound } from 'lucide-react'
import { NavLink } from 'react-router'
import { sections } from '@/app/navigation'
import { Wordmark } from '@/components/brand/Wordmark'
import { useProfile } from '@/features/account/ProfileProvider'
import { cn } from '@/lib/cn'

export function Sidebar() {
  const { profile } = useProfile()
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-[212px] flex-col overflow-y-auto border-r border-edge bg-sidebar px-[18px] pt-[38px] pb-[22px] backdrop-blur-2xl lg:flex">
      <div className="pl-2.5">
        <NavLink to="/" aria-label="daywise. home" className="inline-block">
          <Wordmark />
        </NavLink>
        <p className="mt-1 text-[11px] leading-none font-light whitespace-nowrap text-muted italic">
          Your days, thoughtfully planned.
        </p>
        <p className="eyebrow mt-[15px]">Workspace</p>
      </div>

      <nav aria-label="Main" className="mt-[15px] grid gap-0.5">
        {sections.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              cn(
                'flex h-[43px] items-center gap-3 rounded-control border px-3 text-[15px]',
                isActive
                  ? 'border-edge bg-nav-active font-medium text-nav-active-ink'
                  : 'border-transparent text-nav transition-colors hover:bg-control',
              )
            }
          >
            <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-hairline pt-[15px]">
        <NavLink to="/account" className="flex items-center gap-2.5 rounded-control" title="Account settings">
          <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-control">
            <UserRound size={16} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm leading-tight">{profile?.display_name || 'Account'}</span>
            <span className="block text-[10px] tracking-[0.06em] text-muted">Personal workspace</span>
          </span>
        </NavLink>
      </div>
    </aside>
  )
}

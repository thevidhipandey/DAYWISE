import { NavLink } from 'react-router'
import { sections } from '@/app/navigation'
import { cn } from '@/lib/cn'

export function MobileNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-edge bg-mobile-nav px-1.5 pt-[22px] pb-[max(28px,env(safe-area-inset-bottom))] backdrop-blur-2xl lg:hidden"
    >
      {sections.map(({ path, label, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          end={path === '/'}
          className={({ isActive }) =>
            cn(
              // Items grow from their own label width, so long labels get the same breathing room as short ones.
              'grid h-12 flex-auto content-center justify-items-center gap-1.5 rounded-control text-[10px] min-[380px]:text-[10.5px]',
              isActive ? 'bg-nav-active font-medium text-nav-active-ink' : 'text-nav',
            )
          }
        >
          <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
          <span className="leading-none">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

import { NavLink } from 'react-router'
import { sections } from '@/app/navigation'
import { cn } from '@/lib/cn'

export function MobileNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-7 gap-[3px] border-t border-edge bg-mobile-nav px-[7px] pt-[22px] pb-[max(28px,env(safe-area-inset-bottom))] backdrop-blur-2xl lg:hidden"
    >
      {sections.map(({ path, label, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          end={path === '/'}
          className={({ isActive }) =>
            cn(
              'grid h-12 min-w-0 content-center justify-items-center gap-1.5 rounded-control',
              // The longest label is set a touch smaller, as in Figma, and all shrink on narrow phones.
              label === 'Academics' ? 'text-[min(9.5px,2.43vw)]' : 'text-[min(10.5px,2.69vw)]',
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

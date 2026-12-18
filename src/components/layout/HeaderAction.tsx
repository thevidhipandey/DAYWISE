import { Plus, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** The page's main "New ..." button, under the title on mobile and across from it on desktop. */
type Props = { onClick: () => void; children: ReactNode; icon?: LucideIcon; disabled?: boolean }

export function HeaderAction({ onClick, children, icon: Icon = Plus, disabled }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-[34px] items-center gap-2 rounded-[10px] border border-edge bg-cta px-3 text-[12.5px] font-medium text-cta-ink transition-opacity hover:opacity-85 disabled:opacity-55"
    >
      <Icon size={14} strokeWidth={1.5} aria-hidden="true" />
      {children}
    </button>
  )
}

import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'

/** The page's main "New ..." button, under the title on mobile and across from it on desktop. */
export function HeaderAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[34px] items-center gap-2 rounded-[10px] border border-edge bg-cta px-3 text-[12.5px] font-medium text-cta-ink transition-opacity hover:opacity-85"
    >
      <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
      {children}
    </button>
  )
}

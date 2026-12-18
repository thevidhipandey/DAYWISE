import { createContext, use, useState, type ReactNode } from 'react'
import { QuickAddDialog, type QuickAddDefaults, type QuickAddKind } from './QuickAddDialog'

type Open = (kind?: QuickAddKind, defaults?: QuickAddDefaults) => void
const Context = createContext<Open | null>(null)

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<{ kind: QuickAddKind; defaults: QuickAddDefaults } | null>(null)
  return (
    <Context value={(kind = 'task', defaults = {}) => setOpen({ kind, defaults })}>
      {children}
      {open && <QuickAddDialog initialKind={open.kind} defaults={open.defaults} onClose={() => setOpen(null)} />}
    </Context>
  )
}

/** Opens the Quick add dialog, optionally on a given type with some fields filled in. */
export function useQuickAdd() {
  const value = use(Context)
  if (!value) throw new Error('useQuickAdd must be used inside QuickAddProvider')
  return value
}

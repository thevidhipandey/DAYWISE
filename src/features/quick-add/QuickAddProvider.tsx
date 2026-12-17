import { createContext, use, useState, type ReactNode } from 'react'
import { QuickAddDialog, type QuickAddKind } from './QuickAddDialog'

const Context = createContext<((kind?: QuickAddKind) => void) | null>(null)

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [kind, setKind] = useState<QuickAddKind | null>(null)
  return (
    <Context value={(next = 'task') => setKind(next)}>
      {children}
      {kind && <QuickAddDialog initialKind={kind} onClose={() => setKind(null)} />}
    </Context>
  )
}

/** Opens the Quick add dialog, optionally on a given type. */
export function useQuickAdd() {
  const value = use(Context)
  if (!value) throw new Error('useQuickAdd must be used inside QuickAddProvider')
  return value
}

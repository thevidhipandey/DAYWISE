import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { SearchDialog } from './SearchDialog'

const Context = createContext<(() => void) | null>(null)

export function SearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      // Stay out of the way while another dialog, such as a half-written Quick add, is open.
      setOpen((current) => !current && !document.querySelector('dialog[open]'))
    }
    addEventListener('keydown', onKeyDown)
    return () => removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <Context value={() => setOpen(true)}>
      {children}
      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </Context>
  )
}

export function useOpenSearch() {
  const value = use(Context)
  if (!value) throw new Error('useOpenSearch must be used inside SearchProvider')
  return value
}

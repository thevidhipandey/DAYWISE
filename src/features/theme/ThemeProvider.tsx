import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark'
const KEY = 'daywise-theme' // also read by the inline script in index.html
const media = matchMedia('(prefers-color-scheme: dark)')

const readSaved = (): Theme | null => {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

type ThemeContext = { theme: Theme; saved: Theme | null; setTheme: (theme: Theme) => void }
const Context = createContext<ThemeContext | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(readSaved)
  const [system, setSystem] = useState<Theme>(media.matches ? 'dark' : 'light')
  const theme = saved ?? system

  useEffect(() => {
    const onSystem = () => setSystem(media.matches ? 'dark' : 'light')
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY) setSaved(readSaved())
    }
    media.addEventListener('change', onSystem)
    addEventListener('storage', onStorage)
    return () => {
      media.removeEventListener('change', onSystem)
      removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#120E10' : '#F5F2F0')
  }, [theme])

  const setTheme = useCallback((next: Theme) => {
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Storage is blocked: the choice still holds for this visit.
    }
    setSaved(next)
  }, [])

  return <Context value={{ theme, saved, setTheme }}>{children}</Context>
}

export function useTheme() {
  const value = use(Context)
  if (!value) throw new Error('useTheme must be used inside ThemeProvider')
  return value
}

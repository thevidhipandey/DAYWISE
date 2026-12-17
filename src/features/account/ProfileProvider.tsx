import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/AuthProvider'
import { useTheme, type Theme } from '@/features/theme/ThemeProvider'
import { supabase } from '@/lib/supabase'

export type Profile = { display_name: string | null; theme_preference: Theme | null; timezone: string }
const COLUMNS = 'display_name, theme_preference, timezone'

type ProfileContext = {
  profile: Profile | null
  error: boolean
  /** Resolves true once saved. */
  updateProfile: (changes: Partial<Profile>) => Promise<boolean>
}
const Context = createContext<ProfileContext | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const { saved, setTheme } = useTheme()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState(false)
  const userId = session?.user.id

  // The effect below needs the latest choice without re-running on every toggle.
  const savedTheme = useRef(saved)
  useEffect(() => {
    savedTheme.current = saved
  }, [saved])

  const updateProfile = useCallback(
    async (changes: Partial<Profile>) => {
      if (!supabase || !userId) return false
      const { data, error } = await supabase
        .from('profiles').update(changes).eq('id', userId).select(COLUMNS).single<Profile>()
      if (error) return false
      setProfile(data)
      return true
    },
    [userId],
  )

  useEffect(() => {
    setProfile(null)
    setError(false)
    if (!supabase || !userId) return
    let active = true
    supabase
      .from('profiles').select(COLUMNS).eq('id', userId).single<Profile>()
      .then(({ data, error }) => {
        if (!active) return
        if (error) return setError(true)
        setProfile(data)
        // The account's theme wins on a new device. A choice made before signing in fills a blank account.
        if (data.theme_preference) setTheme(data.theme_preference)
        else if (savedTheme.current) void updateProfile({ theme_preference: savedTheme.current })
      })
    return () => {
      active = false
    }
  }, [userId, setTheme, updateProfile])

  return <Context value={{ profile, error, updateProfile }}>{children}</Context>
}

export function useProfile() {
  const value = use(Context)
  if (!value) throw new Error('useProfile must be used inside ProfileProvider')
  return value
}

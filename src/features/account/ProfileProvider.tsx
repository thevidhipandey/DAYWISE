import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/AuthProvider'
import { useTheme, type Theme } from '@/features/theme/ThemeProvider'
import { isReachable, subscribeConnection } from '@/lib/connection'
import { supabase } from '@/lib/supabase'

export type Profile = { display_name: string | null; theme_preference: Theme | null; timezone: string }
const COLUMNS = 'display_name, theme_preference, timezone'

type ProfileContext = {
  profile: Profile | null
  error: boolean
  /** Resolves true once saved. */
  updateProfile: (changes: Partial<Profile>) => Promise<boolean>
  /** Saves the theme to this device now and to the account as soon as it can. */
  saveTheme: (theme: Theme) => void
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
      if (!userId) return false
      const { data, error } = await supabase
        .from('profiles').update(changes).eq('id', userId).select(COLUMNS).single<Profile>()
      if (error) return false
      setProfile(data)
      return true
    },
    [userId],
  )

  // A theme chosen while offline, or whose save failed, waits here and goes out when the connection is back.
  const unsentTheme = useRef<Theme | null>(null)
  const saveTheme = useCallback(
    (theme: Theme) => {
      setTheme(theme)
      unsentTheme.current = theme
      void updateProfile({ theme_preference: theme }).then((ok) => {
        if (ok && unsentTheme.current === theme) unsentTheme.current = null
      })
    },
    [setTheme, updateProfile],
  )
  useEffect(() => {
    const retry = () => unsentTheme.current && saveTheme(unsentTheme.current)
    addEventListener('online', retry)
    const stop = subscribeConnection(() => isReachable() && retry())
    return () => {
      removeEventListener('online', retry)
      stop()
    }
  }, [saveTheme])

  // The same account changed on another device: follow it here, unless this device has a change still to send.
  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`profile:${userId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` }, ({ new: row }) => {
        const next = row as Profile
        setProfile((current) => (current ? { ...current, display_name: next.display_name, theme_preference: next.theme_preference, timezone: next.timezone } : current))
        if (next.theme_preference && !unsentTheme.current) setTheme(next.theme_preference)
      })
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [userId, setTheme])

  useEffect(() => {
    setProfile(null)
    setError(false)
    if (!userId) return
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

  return <Context value={{ profile, error, updateProfile, saveTheme }}>{children}</Context>
}

export function useProfile() {
  const value = use(Context)
  if (!value) throw new Error('useProfile must be used inside ProfileProvider')
  return value
}

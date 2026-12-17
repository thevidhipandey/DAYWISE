import type { Session } from '@supabase/supabase-js'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'

/** preview: no Supabase keys yet, in development only. The shell opens without an account. */
export type AuthStatus = 'loading' | 'signed-in' | 'signed-out' | 'preview' | 'unconfigured'
type AuthContext = { status: AuthStatus; session: Session | null }
const Context = createContext<AuthContext | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthContext>({
    session: null,
    status: supabase ? 'loading' : import.meta.env.DEV ? 'preview' : 'unconfigured',
  })

  useEffect(() => {
    if (!supabase) return
    // Fires INITIAL_SESSION on subscribe, then on every sign-in, refresh and sign-out.
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setState({ session, status: session ? 'signed-in' : 'signed-out' }),
    )
    return () => data.subscription.unsubscribe()
  }, [])

  return <Context value={state}>{children}</Context>
}

export function useAuth() {
  const value = use(Context)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

import type { Session } from '@supabase/supabase-js'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { queryClient } from '@/lib/query'
import { supabase, supabaseConfigured } from '@/lib/supabase'

export type AuthStatus = 'loading' | 'signed-in' | 'signed-out' | 'unconfigured'
type AuthContext = { status: AuthStatus; session: Session | null }
const Context = createContext<AuthContext | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthContext>({
    session: null,
    status: supabaseConfigured ? 'loading' : 'unconfigured',
  })

  useEffect(() => {
    if (!supabaseConfigured) return
    // Fires INITIAL_SESSION on subscribe, then on every sign-in, refresh and sign-out.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Nothing one person loaded may be shown to the next.
      if (!session) queryClient.clear()
      setState({ session, status: session ? 'signed-in' : 'signed-out' })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return <Context value={state}>{children}</Context>
}

export function useAuth() {
  const value = use(Context)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

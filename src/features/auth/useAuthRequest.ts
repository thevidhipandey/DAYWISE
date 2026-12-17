import { useState } from 'react'
import { supabase, supabaseConfigured } from '@/lib/supabase'

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email and password do not match. Try again, or reset your password.',
  email_not_confirmed: 'Confirm your email first. The link is in your inbox.',
  user_already_exists: 'There is already an account with this email. Sign in instead.',
  weak_password: 'Choose a longer or less common password.',
  same_password: 'Choose a password you have not used here before.',
  over_email_send_rate_limit: 'Too many emails were sent. Wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes and try again.',
}

type Result = { error: { code?: string; message: string } | null }

/** Runs one auth request with shared pending and error handling. Resolves true on success. */
export function useAuthRequest() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(request: (client: typeof supabase) => Promise<Result>) {
    if (!supabaseConfigured) {
      setError('Supabase is not connected yet. Add the keys from .env.example to .env, then restart.')
      return false
    }
    setPending(true)
    setError(null)
    try {
      const { error } = await request(supabase)
      if (error) setError(MESSAGES[error.code ?? ''] ?? error.message)
      return !error
    } catch {
      setError('daywise. could not be reached. Check your connection and try again.')
      return false
    } finally {
      setPending(false)
    }
  }
  return { pending, error, run }
}

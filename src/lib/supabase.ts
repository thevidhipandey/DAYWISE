import { createClient } from '@supabase/supabase-js'
import { trackedFetch } from './connection'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** False until .env holds a project URL and publishable key. The app then shows a setup note instead. */
export const supabaseConfigured = Boolean(url && key)
export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  global: { fetch: trackedFetch(url || 'http://localhost') },
})
export const googleAuthEnabled = import.meta.env.VITE_ENABLE_GOOGLE_AUTH === 'true'

import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from './supabase'

/** Which cached lists each table feeds. A change refetches only those, and only the ones on screen. */
const KEYS: Record<string, string[][]> = {
  tasks: [['tasks'], ['search']],
  events: [['events'], ['search']],
  habits: [['habits']],
  habit_logs: [['habit-logs']],
  notes: [['notes'], ['search']],
  subjects: [['subjects'], ['search']],
  syllabus_topics: [['topics'], ['search']],
  dashboard_preferences: [['dashboard-preferences']],
  weekly_recap_snapshots: [['recaps']],
}
export const LIVE_TABLES = Object.keys(KEYS)
const WAIT = 300 // ms: a burst of changes, such as a new repeating series, becomes one refetch

function refresh(client: QueryClient, tables: Iterable<string>) {
  const keys = new Map<string, string[]>()
  for (const table of tables) for (const key of KEYS[table] ?? []) keys.set(key.join('/'), key)
  for (const key of keys.values()) void client.invalidateQueries({ queryKey: key })
}

/**
 * Keeps every open tab and device in step. Changes arrive from Supabase Realtime (RLS still applies),
 * are gathered for a moment, and then refetch the affected queries. TanStack Query keeps the old data
 * object when nothing really changed, so the echo of this tab's own save does not re-render anything.
 */
export function useLiveSync(userId: string | undefined) {
  const client = useQueryClient()

  useEffect(() => {
    if (!userId) return
    const pending = new Set<string>()
    let timer: ReturnType<typeof setTimeout> | undefined
    let joinedBefore = false

    // While this tab is still saving, a refetch could briefly undo what it shows, so wait for the saves.
    // They refetch what they changed themselves when they finish.
    const flush = () => {
      if (client.isMutating() > 0) {
        timer = setTimeout(flush, WAIT)
        return
      }
      refresh(client, pending)
      pending.clear()
    }

    const channel = supabase.channel(`live:${userId}`)
    for (const table of LIVE_TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        pending.add(table)
        clearTimeout(timer)
        timer = setTimeout(flush, WAIT)
      })
    }
    channel.subscribe((status) => {
      if (status !== 'SUBSCRIBED') return
      // After a dropped connection, anything could have changed while no one was listening.
      if (joinedBefore) refresh(client, LIVE_TABLES)
      joinedBefore = true
    })

    return () => {
      clearTimeout(timer)
      void supabase.removeChannel(channel)
    }
  }, [client, userId])
}

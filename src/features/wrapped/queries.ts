import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { TASK_COLUMNS } from '@/features/tasks/series'
import { shiftDay } from '@/lib/dates'
import { fetchAll, unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { CalendarEvent, Task } from '@/lib/types'
import type { DoneTopic, WeekStats } from './stats'

export type Reflection = { win: string; moved: string; unfinished: string; intention: string }
export type Snapshot = { id: string; week_start_date: string; stats: Partial<WeekStats>; reflection: Partial<Reflection> }

/**
 * Every task that could count toward this week or the one before: finished, created or due in them.
 * Asks a day wider on each side, since the week is judged in the person's own time zone.
 */
export function useWeekTasks(monday: string) {
  const from = shiftDay(monday, -8)
  const to = shiftDay(monday, 8)
  return useQuery({
    queryKey: ['tasks', 'week', monday],
    queryFn: async () => {
      const page = (filter: (query: ReturnType<typeof base>) => ReturnType<typeof base>) =>
        fetchAll<Task>((start, end) => filter(base()).order('id').range(start, end))
      const base = () => supabase.from('tasks').select(TASK_COLUMNS)
      const groups = await Promise.all([
        page((query) => query.gte('completed_at', from).lt('completed_at', to)),
        page((query) => query.gte('created_at', from).lt('created_at', to)),
        page((query) => query.gte('due_date', shiftDay(monday, -7)).lte('due_date', shiftDay(monday, 6))),
      ])
      return [...new Map(groups.flat().map((task) => [task.id, task])).values()]
    },
  })
}

export function useWeekEvents(monday: string) {
  return useQuery({
    queryKey: ['events', 'week', monday],
    queryFn: () =>
      unwrap<CalendarEvent[]>(
        supabase.from('events').select('id, title, description, date, start_time, end_time, subject_id, linked_task_id')
          .gte('date', monday).lte('date', shiftDay(monday, 6)),
      ),
  })
}

/** Topics finished in the week. null if the database has no completed_at yet (migration 001 not run). */
export function useWeekTopics(monday: string) {
  return useQuery({
    queryKey: ['topics', 'week', monday],
    queryFn: async () => {
      const { data, error } = await supabase.from('syllabus_topics').select('id, title, subject_id, completed_at')
        .gte('completed_at', shiftDay(monday, -1)).lt('completed_at', shiftDay(monday, 8))
      if (error) {
        if (/completed_at/.test(error.message)) return null
        throw new Error(error.message)
      }
      return data as DoneTopic[]
    },
  })
}

export function useSnapshots() {
  return useQuery({
    queryKey: ['recaps'],
    queryFn: () =>
      unwrap<Snapshot[]>(
        supabase.from('weekly_recap_snapshots').select('id, week_start_date, stats, reflection')
          .order('week_start_date', { ascending: false }),
      ),
  })
}

/** Saves a week's stats, its reflection, or both. One row per week. */
export function useSaveSnapshot() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (row: { week_start_date: string; stats?: WeekStats; reflection?: Reflection }) =>
      unwrap<Snapshot>(
        supabase.from('weekly_recap_snapshots')
          .upsert(row, { onConflict: 'user_id,week_start_date' })
          .select('id, week_start_date, stats, reflection').single(),
      ),
    onSuccess: (saved) =>
      client.setQueryData<Snapshot[]>(['recaps'], (rows = []) =>
        [saved, ...rows.filter((row) => row.week_start_date !== saved.week_start_date)]
          .sort((a, b) => b.week_start_date.localeCompare(a.week_start_date)),
      ),
  })
}

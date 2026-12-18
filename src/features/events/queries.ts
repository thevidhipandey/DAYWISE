import { useQuery } from '@tanstack/react-query'
import { unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { CalendarEvent } from '@/lib/types'

const COLUMNS = 'id, title, description, date, start_time, end_time, subject_id, linked_task_id'

export function useEventsBetween(from: string, to: string) {
  return useQuery({
    queryKey: ['events', 'between', from, to],
    queryFn: () =>
      unwrap<CalendarEvent[]>(
        supabase.from('events').select(COLUMNS)
          .gte('date', from).lte('date', to).order('date').order('start_time', { nullsFirst: true }),
      ),
  })
}

/** One event by id. Holds an empty array if it no longer exists. */
export function useEvent(id: string) {
  return useQuery({
    queryKey: ['events', 'one', id],
    queryFn: () => unwrap<CalendarEvent[]>(supabase.from('events').select(COLUMNS).eq('id', id)),
    gcTime: 0,
  })
}

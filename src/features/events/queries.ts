import { useQuery } from '@tanstack/react-query'
import { unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { CalendarEvent } from '@/lib/types'

export function useEventsBetween(from: string, to: string) {
  return useQuery({
    queryKey: ['events', 'between', from, to],
    queryFn: () =>
      unwrap<CalendarEvent[]>(
        supabase.from('events').select('id, title, description, date, start_time, end_time, subject_id')
          .gte('date', from).lte('date', to).order('date').order('start_time', { nullsFirst: true }),
      ),
  })
}

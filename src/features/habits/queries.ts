import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { subYears } from 'date-fns'
import { useToast } from '@/components/ui/Toast'
import { toISODate } from '@/lib/dates'
import { fetchAll, unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Habit, HabitLog } from '@/lib/types'

export function useActiveHabits() {
  return useQuery({
    queryKey: ['habits', 'active'],
    queryFn: () =>
      unwrap<Habit[]>(
        supabase.from('habits').select('id, title, icon, color, frequency_days, scheduled_time, start_date')
          .eq('is_archived', false).eq('is_paused', false)
          .order('scheduled_time', { nullsFirst: false }).order('created_at'),
      ),
  })
}

/** Check-ins from the past year, enough for current streaks and recent weeks. */
export function useHabitLogs() {
  return useQuery({
    queryKey: ['habit-logs'],
    queryFn: () => {
      const since = toISODate(subYears(new Date(), 1))
      return fetchAll<HabitLog>((from, to) =>
        supabase.from('habit_logs').select('habit_id, completed_date').gte('completed_date', since)
          .order('completed_date').order('habit_id').range(from, to),
      )
    },
  })
}

export function useToggleHabit() {
  const client = useQueryClient()
  const toast = useToast()
  const key = ['habit-logs']
  return useMutation({
    mutationFn: async ({ habitId, date, done }: { habitId: string; date: string; done: boolean }) => {
      const logs = supabase.from('habit_logs')
      await unwrap(
        done
          ? logs.upsert(
              { habit_id: habitId, completed_date: date },
              { onConflict: 'habit_id,completed_date', ignoreDuplicates: true },
            )
          : logs.delete().eq('habit_id', habitId).eq('completed_date', date),
      )
    },
    onMutate: async ({ habitId, date, done }) => {
      await client.cancelQueries({ queryKey: key })
      const before = client.getQueryData<HabitLog[]>(key)
      client.setQueryData<HabitLog[]>(key, (logs = []) => {
        const others = logs.filter((log) => log.habit_id !== habitId || log.completed_date !== date)
        return done ? [...others, { habit_id: habitId, completed_date: date }] : others
      })
      return { before }
    },
    onError: (_error, _variables, context) => {
      client.setQueryData(key, context?.before)
      toast('That change did not save. Check your connection and try again.')
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  })
}

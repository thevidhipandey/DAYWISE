import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/ui/Toast'
import { fetchAll, unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Habit, HabitLog } from '@/lib/types'

const COLUMNS =
  'id, title, description, icon, color, frequency_days, scheduled_time, start_date, target_per_week, is_paused, is_archived'

/** Every habit, including paused and archived ones. */
export function useHabits(select?: (habits: Habit[]) => Habit[]) {
  return useQuery({
    select,
    queryKey: ['habits'],
    queryFn: () =>
      unwrap<Habit[]>(
        supabase.from('habits').select(COLUMNS).order('scheduled_time', { nullsFirst: false }).order('created_at'),
      ),
  })
}

export const isActive = (habit: Habit) => !habit.is_paused && !habit.is_archived
const onlyActive = (habits: Habit[]) => habits.filter(isActive)

export const useActiveHabits = () => useHabits(onlyActive)

/** Every check-in, so streaks, best runs and history are exact. */
export function useHabitLogs() {
  return useQuery({
    queryKey: ['habit-logs'],
    staleTime: 5 * 60_000,
    queryFn: () =>
      fetchAll<HabitLog>((from, to) =>
        supabase.from('habit_logs').select('habit_id, completed_date')
          .order('completed_date').order('habit_id').range(from, to),
      ),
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
      void client.invalidateQueries({ queryKey: key })
    },
  })
}

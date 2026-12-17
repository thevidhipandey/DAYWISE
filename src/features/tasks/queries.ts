import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addDays, parseISO } from 'date-fns'
import { useToast } from '@/components/ui/Toast'
import { toISODate, wallClock } from '@/lib/dates'
import { unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Task } from '@/lib/types'

const COLUMNS =
  'id, title, description, task_type, priority, status, due_date, due_time, subject_id, category, completed_at, created_at'

// Every query under ['tasks'] holds a Task[], so one optimistic update can reach all of them.

export function useTasksBetween(from: string, to: string) {
  return useQuery({
    queryKey: ['tasks', 'between', from, to],
    queryFn: () =>
      unwrap<Task[]>(
        supabase.from('tasks').select(COLUMNS).gte('due_date', from).lte('due_date', to)
          .order('due_date').order('due_time', { nullsFirst: false }).order('created_at'),
      ),
  })
}

/** Open assignments, exams and high-priority tasks up to a date, including any from earlier days. */
export function useImportantTasks(until: string) {
  return useQuery({
    queryKey: ['tasks', 'important', until],
    queryFn: () =>
      unwrap<Task[]>(
        supabase.from('tasks').select(COLUMNS).eq('status', 'todo').lte('due_date', until)
          .or('task_type.in.(assignment,exam),priority.eq.high')
          .order('due_date').order('due_time', { nullsFirst: false }).limit(20),
      ),
  })
}

/** Tasks completed between two calendar days, judged in the person's own time zone. */
export function useTasksCompletedBetween(from: string, to: string, timeZone: string) {
  return useQuery({
    queryKey: ['tasks', 'completed', from, to, timeZone],
    queryFn: async () => {
      // Ask for a day either side, then keep the rows whose local date falls inside the range.
      const rows = await unwrap<Task[]>(
        supabase.from('tasks').select(COLUMNS)
          .gte('completed_at', toISODate(addDays(parseISO(from), -1)))
          .lt('completed_at', toISODate(addDays(parseISO(to), 2))),
      )
      return rows.filter((task) => {
        const day = toISODate(wallClock(new Date(task.completed_at!), timeZone))
        return day >= from && day <= to
      })
    },
  })
}

export function useToggleTask() {
  const client = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      unwrap(supabase.from('tasks').update({ status: done ? 'done' : 'todo' }).eq('id', id).select('id').single()),
    onMutate: async ({ id, done }) => {
      await client.cancelQueries({ queryKey: ['tasks'] })
      const before = client.getQueriesData<Task[]>({ queryKey: ['tasks'] })
      client.setQueriesData<Task[]>({ queryKey: ['tasks'] }, (tasks) =>
        tasks?.map((task) => (task.id === id ? { ...task, status: done ? 'done' : 'todo' } : task)),
      )
      return { before }
    },
    onError: (_error, _variables, context) => {
      context?.before.forEach(([key, tasks]) => client.setQueryData(key, tasks))
      toast('That change did not save. Check your connection and try again.')
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

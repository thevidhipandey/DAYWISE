import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { addDays, parseISO } from 'date-fns'
import { useToast } from '@/components/ui/Toast'
import { useNow } from '@/features/account/useNow'
import { shiftDay, toISODate, wallClock } from '@/lib/dates'
import { containsFilter, fetchAll, unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Priority, Task, TaskType } from '@/lib/types'
import { DAYS_AHEAD, deleteTask, extendAllSeries, moveTask, saveTask, TASK_COLUMNS, type Scope, type TaskValues } from './series'

// Every query under ['tasks'] holds a Task[], so one optimistic update can reach all of them.

export function useTasksBetween(from: string, to: string) {
  return useQuery({
    queryKey: ['tasks', 'between', from, to],
    queryFn: () =>
      fetchAll<Task>((start, end) =>
        supabase.from('tasks').select(TASK_COLUMNS).gte('due_date', from).lte('due_date', to)
          .order('due_date').order('due_time', { nullsFirst: false }).order('created_at').order('id').range(start, end),
      ),
  })
}

export function useOpenTasks() {
  return useQuery({
    queryKey: ['tasks', 'open'],
    queryFn: () =>
      fetchAll<Task>((start, end) =>
        supabase.from('tasks').select(TASK_COLUMNS).eq('status', 'todo')
          .order('due_date', { nullsFirst: false }).order('due_time', { nullsFirst: false })
          .order('created_at').order('id').range(start, end),
      ),
  })
}

export type TaskFilters = { text: string; priority: Priority | ''; type: TaskType | ''; subject: string }

/** Finished tasks, newest first. Filtered by the database, because this list only grows. */
export function useCompletedTasks(filters: TaskFilters, limit: number, enabled = true) {
  return useQuery({
    queryKey: ['tasks', 'done', filters, limit],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => {
      let query = supabase.from('tasks').select(TASK_COLUMNS).eq('status', 'done')
      if (filters.text) query = query.or(containsFilter(['title', 'description', 'category'], filters.text))
      if (filters.priority) query = query.eq('priority', filters.priority)
      if (filters.type) query = query.eq('task_type', filters.type)
      if (filters.subject) query = query.eq('subject_id', filters.subject)
      return unwrap<Task[]>(query.order('completed_at', { ascending: false }).order('id').limit(limit))
    },
  })
}

/** Every assignment and exam, for Academics. */
export function useAcademicTasks() {
  return useQuery({
    queryKey: ['tasks', 'academic'],
    queryFn: () =>
      fetchAll<Task>((start, end) =>
        supabase.from('tasks').select(TASK_COLUMNS).in('task_type', ['assignment', 'exam'])
          .order('due_date', { nullsFirst: false }).order('due_time', { nullsFirst: false })
          .order('created_at').order('id').range(start, end),
      ),
  })
}

/** The first task of each live series, which is the one that knows how the series repeats. */
export function useSeriesRoots() {
  return useQuery({
    queryKey: ['tasks', 'series'],
    queryFn: () => unwrap<Task[]>(supabase.from('tasks').select(TASK_COLUMNS).not('recurrence_rule', 'is', null)),
  })
}

/** How a task repeats, or null if it does not. */
export function useRuleOf() {
  const { data: roots } = useSeriesRoots()
  return (task: Task) =>
    task.recurrence_rule ?? roots?.find((root) => root.id === task.recurrence_parent_id)?.recurrence_rule ?? null
}

function cachedTask(client: QueryClient, id: string) {
  const fresh = client.getQueryCache().findAll({ queryKey: ['tasks'], predicate: (query) => !query.state.isInvalidated })
  for (const query of fresh.sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)) {
    const task = (query.state.data as Task[] | undefined)?.find((row) => row.id === id)
    if (task) return [task]
  }
}

/** One task by id, shown at once if a list already has it. Holds an empty array if it no longer exists. */
export function useTask(id: string | null) {
  const client = useQueryClient()
  return useQuery({
    queryKey: ['tasks', 'one', id],
    queryFn: () => unwrap<Task[]>(supabase.from('tasks').select(TASK_COLUMNS).eq('id', id!)),
    enabled: id !== null,
    initialData: () => (id ? cachedTask(client, id) : undefined),
    gcTime: 0,
  })
}

/** Open assignments, exams and high-priority tasks up to a date, including any from earlier days. */
export function useImportantTasks(until: string) {
  return useQuery({
    queryKey: ['tasks', 'important', until],
    queryFn: () =>
      unwrap<Task[]>(
        supabase.from('tasks').select(TASK_COLUMNS).eq('status', 'todo').lte('due_date', until)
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
        supabase.from('tasks').select(TASK_COLUMNS)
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

/** Changes a task everywhere it is shown right away, and puts it back if saving fails. */
function useOptimisticTask<T extends { id: string }>(save: (change: T) => Promise<unknown>, preview: (change: T) => Partial<Task>) {
  const client = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: save,
    onMutate: async (change: T) => {
      await client.cancelQueries({ queryKey: ['tasks'] })
      const before = client.getQueriesData<Task[]>({ queryKey: ['tasks'] })
      client.setQueriesData<Task[]>({ queryKey: ['tasks'] }, (tasks) =>
        tasks?.map((task) => (task.id === change.id ? { ...task, ...preview(change) } : task)),
      )
      return { before }
    },
    onError: (_error, _change, context) => {
      context?.before.forEach(([key, tasks]) => client.setQueryData(key, tasks))
      toast('That change did not save. Check your connection and try again.')
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['tasks'] }),
  })
}

export function useToggleTask() {
  const status = (done: boolean) => (done ? 'done' : 'todo') as Task['status']
  return useOptimisticTask<{ id: string; done: boolean }>(
    ({ id, done }) => unwrap(supabase.from('tasks').update({ status: status(done) }).eq('id', id).select('id').single()),
    ({ done }) => ({ status: status(done) }),
  )
}

type Move = { id: string; task: Task; due_date: string | null; due_time: string | null }

export function useMoveTask() {
  return useOptimisticTask<Move>(
    ({ task, due_date, due_time }) => moveTask(task, { due_date, due_time }),
    ({ due_date, due_time }) => ({ due_date, due_time }),
  )
}

export function useSaveTask() {
  const { today } = useNow()
  const client = useQueryClient()
  return useMutation({
    mutationFn: (change: { task?: Task; values: TaskValues; scope: Scope }) => saveTask({ ...change, today }),
    onSettled: () => client.invalidateQueries(),
  })
}

export function useDeleteTask() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ task, scope }: { task: Task; scope: Scope }) => deleteTask(task, scope),
    // Not awaited, so an open editor can close before its task disappears.
    onSettled: () => void client.invalidateQueries(),
  })
}

/** Keeps repeating tasks written ahead, and further ahead when a page shows later dates (up to a year). */
export function useRepeatingTasks(until?: string) {
  const { today } = useNow()
  const client = useQueryClient()
  const usual = shiftDay(today, DAYS_AHEAD)
  const furthest = shiftDay(today, 366)
  const target = !until || until < usual ? usual : until > furthest ? furthest : until
  useQuery({
    queryKey: ['recurrence', today, target],
    staleTime: Infinity,
    queryFn: async () => {
      const added = await extendAllSeries(today, target)
      if (added > 0) void client.invalidateQueries({ queryKey: ['tasks'] })
      return added
    },
  })
}

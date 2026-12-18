import { useEventsBetween } from '@/features/events/queries'
import { useActiveHabits, useHabitLogs } from '@/features/habits/queries'
import { isScheduledOn } from '@/features/habits/streak'
import { useTasksBetween } from '@/features/tasks/queries'
import { daysBetween } from '@/lib/dates'
import type { Task } from '@/lib/types'

/** A task, habit or event as the Planner shows it. Nothing here is stored: it is read from the three tables. */
export type PlanItem = {
  key: string
  id: string
  kind: 'task' | 'habit' | 'event'
  title: string
  date: string
  /** 'HH:mm', or null for any time that day */
  start: string | null
  end: string | null
  done: boolean
  task?: Task
}

export const KIND_LABEL = { task: 'Task', habit: 'Habit', event: 'Time block' }
const clock = (time: string | null) => time?.slice(0, 5) ?? null

export function usePlan(from: string, to: string) {
  const tasks = useTasksBetween(from, to)
  const events = useEventsBetween(from, to)
  const habits = useActiveHabits()
  const logs = useHabitLogs()
  const queries = [tasks, events, habits, logs]

  const items: PlanItem[] = []
  for (const habit of habits.data ?? []) {
    for (const date of daysBetween(from, to)) {
      if (!isScheduledOn(habit, date)) continue
      const done = logs.data?.some((log) => log.habit_id === habit.id && log.completed_date === date) ?? false
      items.push({
        key: `${habit.id} ${date}`, id: habit.id, kind: 'habit', title: habit.title, date,
        start: clock(habit.scheduled_time), end: null, done,
      })
    }
  }
  for (const event of events.data ?? []) {
    items.push({
      key: event.id, id: event.id, kind: 'event', title: event.title, date: event.date,
      start: clock(event.start_time), end: clock(event.end_time), done: false,
    })
  }
  for (const task of tasks.data ?? []) {
    // A task just moved out of this range stays in the list until it refreshes.
    if (!task.due_date || task.due_date < from || task.due_date > to) continue
    items.push({
      key: task.id, id: task.id, kind: 'task', title: task.title, date: task.due_date,
      start: clock(task.due_time), end: null, done: task.status === 'done', task,
    })
  }
  items.sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''))

  return {
    items,
    isPending: queries.some((query) => query.isPending),
    isError: queries.some((query) => query.isError && !query.data),
    retry: () => queries.forEach((query) => void query.refetch()),
  }
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

export type Placed = { item: PlanItem; from: number; to: number; lane: number; lanes: number }

/** Puts timed items side by side where they overlap. Times are minutes from midnight. */
export function placeInLanes(items: PlanItem[], shortest: number): Placed[] {
  const placed: Placed[] = []
  let group: Placed[] = []
  let groupEnd = 0
  const close = () => {
    const lanes = Math.max(0, ...group.map(({ lane }) => lane + 1))
    group.forEach((entry) => (entry.lanes = lanes))
    group = []
  }
  for (const item of items) {
    if (!item.start) continue
    const from = minutes(item.start)
    const to = Math.max(item.end ? minutes(item.end) : 0, from + shortest)
    if (from >= groupEnd) close()
    const taken = new Set(group.filter((entry) => entry.to > from).map((entry) => entry.lane))
    let lane = 0
    while (taken.has(lane)) lane++
    const entry = { item, from, to, lane, lanes: 1 }
    group.push(entry)
    placed.push(entry)
    groupEnd = Math.max(groupEnd, to)
  }
  close()
  return placed
}

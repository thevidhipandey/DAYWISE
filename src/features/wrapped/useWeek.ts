import { format } from 'date-fns'
import { useEffect, useMemo, useRef } from 'react'
import { useNow } from '@/features/account/useNow'
import { useHabitLogs, useHabits } from '@/features/habits/queries'
import { useSubjects } from '@/features/subjects/queries'
import { shiftDay } from '@/lib/dates'
import { useSaveSnapshot, useSnapshots, useWeekEvents, useWeekTasks, useWeekTopics } from './queries'
import { buildWeek, type WeekStats } from './stats'

/**
 * One week's numbers. The current week is always live. Once a week is over its numbers are
 * saved with the recap, so later edits (a moved due date, a deleted habit) never rewrite history.
 */
export function useWeek(monday: string) {
  const { now, today, timeZone } = useNow()
  const tasks = useWeekTasks(monday)
  const events = useWeekEvents(monday)
  const topics = useWeekTopics(monday)
  const habits = useHabits()
  const logs = useHabitLogs()
  const subjects = useSubjects()
  const snapshots = useSnapshots()
  const save = useSaveSnapshot()

  const queries = [tasks, events, topics, habits, logs, subjects, snapshots]
  const loaded = queries.every((query) => query.data !== undefined)
  const snapshot = snapshots.data?.find((row) => row.week_start_date === monday)
  const kept = snapshot?.stats?.version === 1 && snapshot.stats.final ? (snapshot.stats as WeekStats) : null
  const clock = format(now, 'HH:mm:ss')
  const minute = clock.slice(0, 5)

  const live = useMemo(
    () =>
      loaded
        ? buildWeek({
            monday, today, clock: `${minute}:00`, timeZone,
            tasks: tasks.data!, habits: habits.data!, logs: logs.data!, events: events.data!,
            topics: topics.data!, subjects: subjects.data!,
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loaded, monday, today, minute, timeZone, tasks.data, habits.data, logs.data, events.data, topics.data, subjects.data],
  )

  // Keep a finished week once, and only if something happened in it.
  const keeping = useRef<string | null>(null)
  useEffect(() => {
    if (!live || !live.final || kept || keeping.current === monday) return
    if (live.tasksDone + live.checkIns + live.focusMinutes + live.tasksCreated === 0) return
    keeping.current = monday
    save.mutate({ week_start_date: monday, stats: live })
  }, [live, kept, monday, save])

  const stats = kept ?? live
  return {
    stats,
    snapshot,
    isError: !stats && queries.some((query) => query.isError),
    retry: () => queries.forEach((query) => query.isError && query.refetch()),
    topicsUnknown: topics.data === null,
    lastMonday: shiftDay(monday, -7),
  }
}

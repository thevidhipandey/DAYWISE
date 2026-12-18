import { isScheduledOn } from '@/features/habits/streak'
import { daysBetween, shiftDay, toISODate, wallClock } from '@/lib/dates'
import type { CalendarEvent, Habit, HabitLog, Task } from '@/lib/types'

export type DoneTopic = { id: string; title: string; subject_id: string; completed_at: string }

export type WeekInput = {
  monday: string
  today: string
  /** The current wall-clock time, 'HH:mm:ss', so blocks still to come today are not counted. */
  clock: string
  timeZone: string
  tasks: Task[]
  habits: Habit[]
  logs: HabitLog[]
  events: CalendarEvent[]
  /** null when the database cannot say when topics were finished yet. */
  topics: DoneTopic[] | null
  subjects: { id: string; name: string }[]
}

export type DayCount = { date: string; tasks: number; checkIns: number }
export type Milestone = { kind: 'tasks' | 'habits' | 'focus' | 'assignment' | 'exam' | 'topic' | 'day'; title: string; detail: string }

export type WeekStats = {
  version: 1
  monday: string
  /** Set once the week is over and the numbers are kept as they were. */
  final: boolean
  tasksDone: number
  tasksCreated: number
  /** Tasks due on days already reached this week. */
  tasksDue: number
  dueDone: number
  dueOnTime: number
  activeDays: number
  bestDay: string | null
  days: DayCount[]
  checkIns: number
  habitPlanned: number
  /** Planned habit days that were kept. */
  habitDone: number
  steadiest: { title: string; done: number; planned: number } | null
  habits: { title: string; done: number; planned: number }[]
  focusMinutes: number
  carried: { id: string; title: string }[]
  milestones: Milestone[]
  /** Actions the week before, for "The Comeback Kid". */
  lastWeekActions: number
  title: { name: string; reason: string } | null
}

export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null)
const localDay = (moment: string, timeZone: string) => toISODate(wallClock(new Date(moment), timeZone))
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
export const inWords = (count: number) => WORDS[count] ?? String(count)
const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

export function formatFocus(total: number) {
  if (total < 60) return `${total}m`
  const hours = Math.round((total / 60) * 10) / 10
  return `${hours}h`
}

/** One series is one task here, so a daily task left open does not count seven times. */
const seriesOf = (task: Task) => task.recurrence_parent_id ?? task.id

export function computeWeek(input: WeekInput): WeekStats {
  const { monday, today, clock, timeZone, tasks, habits, logs, events, topics, subjects } = input
  const sunday = shiftDay(monday, 6)
  const week = daysBetween(monday, sunday)
  const final = today > sunday
  const reached = week.filter((day) => day <= today)
  const inWeek = (day: string | null) => !!day && day >= monday && day <= sunday

  const doneOn = (task: Task) => (task.completed_at ? localDay(task.completed_at, timeZone) : null)
  const finished = tasks.filter((task) => task.status === 'done' && inWeek(doneOn(task)))
  // Repeats are added by the app, not by a person, so only the first of each series counts as created.
  const created = tasks.filter((task) => !task.recurrence_parent_id && inWeek(localDay(task.created_at, timeZone)))
  const due = tasks.filter((task) => task.due_date && reached.includes(task.due_date))
  const dueDone = due.filter((task) => task.status === 'done')
  const dueOnTime = dueDone.filter((task) => doneOn(task)! <= task.due_date!)

  const weekLogs = logs.filter((log) => inWeek(log.completed_date))
  const days = week.map((date) => ({
    date,
    tasks: finished.filter((task) => doneOn(task) === date).length,
    checkIns: weekLogs.filter((log) => log.completed_date === date).length,
  }))
  const active = days.filter((day) => day.tasks + day.checkIns > 0)
  const best = active.reduce<DayCount | null>((top, day) => (!top || day.tasks + day.checkIns > top.tasks + top.checkIns ? day : top), null)

  const habitRows = habits
    .filter((habit) => habit.start_date <= sunday)
    .map((habit) => {
      const done = weekLogs.filter((log) => log.habit_id === habit.id).length
      const scheduled = reached.filter((day) => isScheduledOn(habit, day)).length
      // Paused and archived habits keep their check-ins but plan nothing. A weekly target counts once the week is over.
      const planned = habit.is_paused || habit.is_archived
        ? 0
        : habit.target_per_week
          ? Math.min(habit.target_per_week, final ? habit.target_per_week : scheduled)
          : scheduled
      return { title: habit.title, done, planned, kept: Math.min(done, planned) }
    })
    .filter((row) => row.done > 0 || row.planned > 0)
  const steadiest = habitRows
    .filter((row) => row.done >= 2)
    .sort((a, b) => b.kept / Math.max(b.planned, 1) - a.kept / Math.max(a.planned, 1) || b.done - a.done)[0] ?? null

  const focusMinutes = events
    .filter((event) => inWeek(event.date) && event.start_time && event.end_time && event.end_time > event.start_time)
    .filter((event) => event.date < today || (event.date === today && event.end_time! <= clock))
    .reduce((sum, event) => sum + minutes(event.end_time!) - minutes(event.start_time!), 0)

  // Left open on a day already gone, or finished only after the week ended.
  const carriedSeen = new Set<string>()
  const carried = tasks
    .filter((task) => task.due_date && inWeek(task.due_date) && task.due_date < today)
    .filter((task) => task.status === 'todo' || doneOn(task)! > sunday)
    .filter((task) => !carriedSeen.has(seriesOf(task)) && carriedSeen.add(seriesOf(task)))
    .map(({ id, title }) => ({ id, title }))

  const subjectName = (id: string | null) => subjects.find((subject) => subject.id === id)?.name
  const milestones: Milestone[] = []
  if (finished.length) {
    milestones.push({
      kind: 'tasks',
      title: `Made it to ${inWords(finished.length)}`,
      detail: `Finished ${plural(finished.length, 'task')} in one week.`,
    })
  }
  if (weekLogs.length) milestones.push({ kind: 'habits', title: 'Kept the rhythm', detail: `Logged ${plural(weekLogs.length, 'habit check-in')}.` })
  if (focusMinutes) {
    const hours = Math.round((focusMinutes / 60) * 10) / 10
    milestones.push({ kind: 'focus', title: 'Time well spent', detail: `Set aside ${hours} ${hours === 1 ? 'hour' : 'hours'} for focus.` })
  }
  for (const task of finished.filter((row) => row.task_type !== 'general')) {
    const exam = task.task_type === 'exam'
    milestones.push({
      kind: exam ? 'exam' : 'assignment',
      title: task.title,
      detail: [exam ? 'Exam done' : 'Assignment handed in', subjectName(task.subject_id)].filter(Boolean).join(' · '),
    })
  }
  for (const topic of (topics ?? []).filter((row) => inWeek(localDay(row.completed_at, timeZone)))) {
    milestones.push({ kind: 'topic', title: `Covered ${topic.title}`, detail: subjectName(topic.subject_id) ?? 'Syllabus' })
  }

  const stats: WeekStats = {
    version: 1,
    monday,
    final,
    tasksDone: finished.length,
    tasksCreated: created.length,
    tasksDue: due.length,
    dueDone: dueDone.length,
    dueOnTime: dueOnTime.length,
    activeDays: active.length,
    bestDay: active.length > 1 ? best!.date : null,
    days,
    checkIns: weekLogs.length,
    habitPlanned: habitRows.reduce((sum, row) => sum + row.planned, 0),
    habitDone: habitRows.reduce((sum, row) => sum + row.kept, 0),
    steadiest,
    habits: habitRows.map(({ title, done, planned }) => ({ title, done, planned })),
    focusMinutes,
    carried,
    milestones,
    lastWeekActions: 0,
    title: null,
  }
  return stats
}

/** Actions in the week before, counted the same way. */
export function actionsBefore(input: WeekInput) {
  const previous = computeWeek({ ...input, monday: shiftDay(input.monday, -7), topics: [] })
  return previous.tasksDone + previous.checkIns
}

/**
 * A playful name for the week, only when there is enough to go on.
 * Every rule is gentle: none of them is about what was missed.
 */
export function titleFor(stats: WeekStats): WeekStats['title'] {
  const actions = stats.tasksDone + stats.checkIns
  if (actions < 5 || stats.activeDays < 2) return null
  const habitRate = percent(stats.habitDone, stats.habitPlanned)
  const academic = stats.milestones.filter((item) => item.kind === 'assignment' || item.kind === 'exam').length
  if (stats.lastWeekActions <= 2 && actions >= 8) {
    return { name: 'The Comeback Kid', reason: `A quiet week before, then ${actions} things done this one.` }
  }
  if (habitRate !== null && stats.habitPlanned >= 5 && habitRate >= 80) {
    return { name: 'The Consistency Keeper', reason: `You kept ${habitRate}% of your planned habit days.` }
  }
  if (academic >= 2) return { name: 'The Deadline Conqueror', reason: `${academic} assignments and exams wrapped up.` }
  if (stats.focusMinutes >= 300) return { name: 'The Deep Focus Planner', reason: `${formatFocus(stats.focusMinutes)} of planned focus time.` }
  if (stats.activeDays >= 4) return { name: 'The Little Steps Champion', reason: `Something moved forward on ${stats.activeDays} days.` }
  return null
}

export function buildWeek(input: WeekInput): WeekStats {
  const stats = computeWeek(input)
  stats.lastWeekActions = actionsBefore(input)
  stats.title = titleFor(stats)
  return stats
}

import { addDays, format, parseISO } from 'date-fns'
import { BookOpen, Calendar, ListTodo, SquareCheck, type LucideIcon } from 'lucide-react'
import { PriorityPill } from '@/components/ui/PriorityPill'
import { useNow } from '@/features/account/useNow'
import { useEventsBetween } from '@/features/events/queries'
import { useSubjects, useTaskContext } from '@/features/subjects/queries'
import { useImportantTasks } from '@/features/tasks/queries'
import { formatDay, formatTime, toISODate } from '@/lib/dates'
import type { Priority } from '@/lib/types'
import { Card, CardEmpty, CardError, CardLink, CardSkeleton, cardTitle } from './Card'

const DAYS_AHEAD = 14
const SHOWN = 4
const ICONS = { assignment: BookOpen, exam: SquareCheck, general: ListTodo }

type Item = {
  id: string
  icon: LucideIcon
  title: string
  context: string
  date: string
  time: string | null
  priority?: Priority
}
const sortKey = (item: Item) => `${item.date} ${item.time ?? '99'}`

export function DueSoon() {
  const { now, today } = useNow()
  const until = toISODate(addDays(parseISO(today), DAYS_AHEAD))
  const tasks = useImportantTasks(until)
  const events = useEventsBetween(today, until)
  const { data: subjects } = useSubjects()
  const contextOf = useTaskContext()
  const ready = tasks.data && events.data
  const clock = format(now, 'HH:mm:ss')

  const items: Item[] = []
  for (const task of tasks.data ?? []) {
    if (task.status === 'done') continue // just ticked, and about to leave the list
    items.push({
      id: task.id, icon: ICONS[task.task_type], title: task.title, context: contextOf(task),
      date: task.due_date!, time: task.due_time, priority: task.priority,
    })
  }
  for (const event of events.data ?? []) {
    const ends = event.end_time ?? event.start_time
    if (event.date === today && ends && ends < clock) continue
    items.push({
      id: event.id, icon: Calendar, title: event.title, date: event.date, time: event.start_time,
      context: subjects?.find((subject) => subject.id === event.subject_id)?.name ?? 'Event',
    })
  }
  items.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))

  function when({ date, time, priority }: Item) {
    if (date < today) return `from ${formatDay(date)}`
    const day = date === today ? 'today' : formatDay(date)
    return time && !priority ? `${day}, ${formatTime(time)}` : day
  }

  function retry() {
    void tasks.refetch()
    void events.refetch()
  }

  return (
    <Card label="Due soon">
      <div className="mb-[15px] flex items-center justify-between gap-3">
        <h2 className={cardTitle}>Due soon</h2>
        <CardLink to="/academics">Academics</CardLink>
      </div>
      {!ready && (tasks.isError || events.isError ? <CardError onRetry={retry} /> : <CardSkeleton rows={2} height="h-[51px]" />)}
      {ready && items.length === 0 && <CardEmpty>Nothing pressing in the next two weeks.</CardEmpty>}
      {ready && items.length > 0 && (
        <ul>
          {items.slice(0, SHOWN).map((item) => (
            <li key={item.id} className="flex h-[52px] items-center gap-2 border-t border-hairline">
              <item.icon size={17} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] leading-[1.35] font-medium lg:text-[13px]">{item.title}</span>
                <span className="block truncate text-[10.5px] leading-[1.4] text-muted italic lg:text-[11px]">
                  {[item.context, when(item)].filter(Boolean).join(' · ')}
                </span>
              </span>
              {item.priority && <PriorityPill priority={item.priority} />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

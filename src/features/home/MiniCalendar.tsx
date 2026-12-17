import {
  addMonths, eachDayOfInterval, endOfISOWeek, endOfMonth, format, isSameMonth, parseISO, startOfISOWeek, startOfMonth,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useNow } from '@/features/account/useNow'
import { useEventsBetween } from '@/features/events/queries'
import { useTasksBetween } from '@/features/tasks/queries'
import { cn } from '@/lib/cn'
import { formatDay, toISODate } from '@/lib/dates'
import { plural } from '@/lib/plural'
import { Card, CardLink, cardTitle } from './Card'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const STEPS = [
  { label: 'Previous month', step: -1, Icon: ChevronLeft },
  { label: 'Next month', step: 1, Icon: ChevronRight },
]

export function MiniCalendar() {
  const { today } = useNow()
  // null follows today, so the calendar moves on at midnight until a date is picked.
  const [picked, setPicked] = useState<string | null>(null)
  const [shownMonth, setShownMonth] = useState<Date | null>(null)
  const selected = picked ?? today
  const month = shownMonth ?? startOfMonth(parseISO(today))

  const days = eachDayOfInterval({ start: startOfISOWeek(month), end: endOfISOWeek(endOfMonth(month)) })
  const from = toISODate(days[0])
  const to = toISODate(days[days.length - 1])
  const tasks = useTasksBetween(from, to)
  const events = useEventsBetween(from, to)

  function plansOn(day: string) {
    const taskCount = tasks.data?.filter((task) => task.due_date === day).length ?? 0
    const eventCount = events.data?.filter((event) => event.date === day).length ?? 0
    const parts = [taskCount && plural(taskCount, 'task'), eventCount && plural(eventCount, 'event')]
    return { taskCount, eventCount, text: parts.filter(Boolean).join(', ') }
  }

  const showSummary = tasks.data && events.data && selected >= from && selected <= to

  function retry() {
    void tasks.refetch()
    void events.refetch()
  }

  return (
    <Card label="Calendar">
      <div className="flex items-center justify-between">
        <h2 className={cardTitle} aria-live="polite">{format(month, 'MMMM yyyy')}</h2>
        <div className="-my-2 -mr-2 flex">
          {STEPS.map(({ label, step, Icon }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={() => setShownMonth(addMonths(month, step))}
              className="grid size-8 place-items-center rounded-control hover:bg-control"
            >
              <Icon size={16} strokeWidth={1.5} />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-[17px] grid grid-cols-7 text-center">
        {WEEKDAYS.map((name) => (
          <abbr key={name} title={name} className="mb-[11px] text-[10px] leading-none text-muted no-underline">
            {name[0]}
          </abbr>
        ))}
        {days.map((date) => {
          const day = toISODate(date)
          const { taskCount, eventCount, text } = plansOn(day)
          const isSelected = day === selected
          const dot = (color: string) => cn('size-[3px] rounded-full', isSelected ? 'bg-selected-ink' : color)
          return (
            <button
              key={day}
              type="button"
              aria-pressed={isSelected}
              aria-current={day === today ? 'date' : undefined}
              aria-label={[format(date, 'EEEE, d MMMM'), text].filter(Boolean).join(', ')}
              onClick={() => {
                setPicked(day)
                setShownMonth(startOfMonth(date))
              }}
              className="group flex h-[34px] items-center justify-center"
            >
              <span
                className={cn(
                  'relative flex h-[26px] w-[calc(100%-3px)] items-center justify-center rounded-lg text-xs',
                  isSelected ? 'bg-selected font-bold text-selected-ink' : 'group-hover:bg-control',
                  !isSelected && day === today && 'ring-1 ring-check-edge',
                  !isSelected && !isSameMonth(date, month) && 'text-muted',
                )}
              >
                {format(date, 'd')}
                <span aria-hidden="true" className="absolute bottom-[2px] flex gap-[3px]">
                  {taskCount > 0 && <i className={dot('bg-dot-task')} />}
                  {eventCount > 0 && <i className={dot('bg-dot-event')} />}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-[5px] flex items-center justify-between gap-3 border-t border-hairline pt-2.5 pb-1">
        {tasks.isError || events.isError ? (
          <button type="button" onClick={retry} className="text-xs underline underline-offset-4">
            Plans did not load. Try again
          </button>
        ) : (
          <p role="status" className="min-w-0 truncate text-xs text-muted italic">
            {formatDay(selected)}
            {showSummary && ` · ${plansOn(selected).text || 'nothing planned'}`}
          </p>
        )}
        <CardLink to="/planner">Planner</CardLink>
      </div>
    </Card>
  )
}

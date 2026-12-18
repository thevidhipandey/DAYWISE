import { addMonths, format, parseISO } from 'date-fns'
import { useSearchParams } from 'react-router'
import { HeaderAction } from '@/components/layout/HeaderAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { Chips } from '@/components/ui/Chips'
import { RangeNav } from '@/components/ui/RangeNav'
import { useNow } from '@/features/account/useNow'
import { CardError, CardSkeleton } from '@/features/home/Card'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { useMoveTask, useOpenTasks, useRepeatingTasks } from '@/features/tasks/queries'
import { cn } from '@/lib/cn'
import { formatDay, formatRange, shiftDay, toISODate, weekOf } from '@/lib/dates'
import { DayView } from './DayView'
import { MoveContext, type MoveTask } from './dragging'
import { KIND_LABEL, usePlan } from './items'
import { monthGrid, MonthView } from './MonthView'
import { Unscheduled } from './Unscheduled'
import { WeekView } from './WeekView'

const VIEWS = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const
type View = (typeof VIEWS)[number]['value']
const KEY_COLOR = { task: 'bg-key-task', habit: 'bg-key-habit', event: 'bg-key-event' }
const isDate = (text: string | null): text is string =>
  text !== null && /^\d{4}-\d{2}-\d{2}$/.test(text) && !isNaN(parseISO(text).getTime())

export function PlannerPage() {
  const { today } = useNow()
  const quickAdd = useQuickAdd()
  const [params, setParams] = useSearchParams()

  // The frames open on the week on desktop and the day on mobile.
  const usualView: View = matchMedia('(min-width: 1024px)').matches ? 'week' : 'day'
  const view = VIEWS.find(({ value }) => value === params.get('view'))?.value ?? usualView
  const asked = params.get('date')
  const date = isDate(asked) ? asked : today

  function show(next: { view?: View; date?: string }) {
    setParams({ view, date, ...next }, { replace: true, preventScrollReset: true })
  }
  function step(by: 1 | -1) {
    show({ date: view === 'month' ? toISODate(addMonths(parseISO(date), by)) : shiftDay(date, view === 'week' ? 7 * by : by) })
  }

  const days = view === 'day' ? [date] : view === 'week' ? weekOf(date) : monthGrid(date)
  const from = days[0]
  const to = days[days.length - 1]
  useRepeatingTasks(to)
  const plan = usePlan(from, to)
  const openTasks = useOpenTasks()
  const unscheduled = openTasks.data?.filter((task) => !task.due_date && task.status === 'todo') ?? []

  const save = useMoveTask()
  const move: MoveTask = (id, toDate, time) => {
    const task = [...unscheduled, ...plan.items.flatMap((item) => item.task ?? [])].find((row) => row.id === id)
    if (!task) return
    const due_time = time === undefined ? task.due_time : time && `${time}:00`
    if (task.due_date !== toDate || task.due_time !== due_time) save.mutate({ id, task, due_date: toDate, due_time })
  }

  return (
    <MoveContext value={move}>
      <PageHeader
        eyebrow="Your time"
        title="Planner"
        subtitle="See tasks, habits, and time blocks together."
        action={<HeaderAction onClick={() => quickAdd('event', { event: { date } })}>Add event</HeaderAction>}
      />
      <section aria-label="Plan" className="glass p-4 lg:px-[23px] lg:pt-[23px]">
        <div className="mb-3 flex flex-col gap-3 lg:mb-2 lg:flex-row lg:items-center lg:justify-between">
          <RangeNav title={view === 'week' ? formatRange(from, to) : format(parseISO(date), 'MMMM yyyy')} unit={view} onStep={step}>
            {date !== today && (
              <button type="button" onClick={() => show({ date: today })} className="ml-2 shrink-0 py-1 text-[13px] font-medium underline underline-offset-4">
                Today
              </button>
            )}
          </RangeNav>
          <Chips label="View" framed options={VIEWS} value={view} onChange={(next) => show({ view: next })} />
        </div>

        {plan.isError && <CardError onRetry={plan.retry} />}
        {!plan.isError && plan.isPending && <CardSkeleton rows={7} height="h-16" />}
        {!plan.isError && !plan.isPending && view === 'day' && (
          <DayView date={date} items={plan.items} onPick={(day) => show({ date: day })} />
        )}
        {!plan.isError && !plan.isPending && view === 'week' && (
          <WeekView date={date} items={plan.items} onOpenDay={(day) => show({ view: 'day', date: day })} />
        )}
        {!plan.isError && !plan.isPending && view === 'month' && (
          <MonthView
            date={date}
            items={plan.items}
            onPick={(day) => show({ date: day })}
            onOpenDay={(day) => show({ view: 'day', date: day })}
          />
        )}

        <ul aria-label="Colour key" className="flex gap-5 border-t border-hairline pt-3 text-[11.5px] text-muted">
          {(['task', 'habit', 'event'] as const).map((kind) => (
            <li key={kind} className="flex items-center gap-1.5">
              <i className={cn('size-2 rounded-full', KEY_COLOR[kind])} />
              {KIND_LABEL[kind]}
            </li>
          ))}
        </ul>
      </section>

      {unscheduled.length > 0 && (
        <Unscheduled
          tasks={unscheduled}
          day={date === today ? 'today' : formatDay(date)}
          onPlan={(id) => move(id, date)}
        />
      )}
    </MoveContext>
  )
}

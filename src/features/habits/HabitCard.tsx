import { format, parseISO } from 'date-fns'
import { Checkbox } from '@/components/ui/Checkbox'
import { useNow } from '@/features/account/useNow'
import { cn } from '@/lib/cn'
import { weekdayOf, weekOf } from '@/lib/dates'
import { plural } from '@/lib/plural'
import { tintOf } from '@/lib/tints'
import type { Habit, HabitLog } from '@/lib/types'
import { describeDays, WEEKDAYS } from '@/lib/weekdays'
import { HABIT_ICONS } from './icons'
import { NotScheduled } from './NotScheduled'
import { useToggleHabit } from './queries'
import { datesDone, isScheduledOn, progressIn, streakOf } from './streak'

type Props = { habit: Habit; logs: HabitLog[]; days: string[]; view: 'week' | 'month'; onEdit: () => void }

export function HabitCard({ habit, logs, days, view, onEdit }: Props) {
  const { today } = useNow()
  const done = datesDone(logs, habit.id)
  const streak = streakOf(habit, done, today)
  const progress = progressIn(habit, done, days)
  const Icon = HABIT_ICONS[habit.icon] ?? HABIT_ICONS['refresh-cw']
  const tint = tintOf(habit.color)
  const schedule = habit.target_per_week ? `${habit.target_per_week} days a week` : describeDays(habit.frequency_days)

  const period = `${days.includes(today) ? 'this' : 'that'} ${view}`
  const thisWeekDone = habit.target_per_week && weekOf(today).filter((day) => done.has(day)).length >= habit.target_per_week
  const status = done.has(today)
    ? 'Checked in today'
    : thisWeekDone
      ? 'This week’s days are done'
      : isScheduledOn(habit, today)
        ? 'Not checked in today'
        : habit.start_date > today ? `Starts ${format(parseISO(habit.start_date), 'd MMM')}` : 'A day off today'

  return (
    <section aria-label={habit.title} className="glass grid grid-cols-[minmax(0,1fr)_auto] px-4 pt-[22px] lg:grid-cols-[minmax(0,1fr)_auto_104px] lg:px-[23px] lg:pt-6">
      <button type="button" onClick={onEdit} title="Edit habit" className="min-w-0 self-center text-left hover:opacity-75">
        <span className="block truncate text-[17px] leading-[1.3] tracking-[-0.015em] lg:text-2xl lg:leading-[1.3]">{habit.title}</span>
        <span className="mt-1 flex items-center gap-2 text-[13px] text-muted italic">
          <span className={cn('shrink-0 text-ink', tint && 'grid size-6 place-items-center rounded-lg')} style={{ background: tint }}>
            <Icon size={13} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <span className="truncate">{schedule}{habit.description && ` · ${habit.description}`}</span>
        </span>
      </button>

      <p className="ml-3 grid content-center justify-items-center lg:order-2 lg:ml-0">
        <span className="text-[27px] leading-none font-bold lg:text-[34px]">{streak.current}</span>
        <span className="mt-2 text-xs text-muted italic">{streak.unit} streak</span>
      </p>

      <div className="col-span-2 mt-3 lg:order-1 lg:col-span-1 lg:mt-0">
        {view === 'week' ? <Week habit={habit} done={done} days={days} /> : <Month habit={habit} done={done} days={days} />}
      </div>

      <div className="col-span-full mt-3 flex items-center justify-between gap-3 border-t border-hairline py-[15px] text-xs lg:order-3 lg:mt-[13px] lg:text-[13px] lg:py-[18px]">
        <p className="flex min-w-0 flex-wrap gap-x-3 text-muted italic">
          {streak.best > 0 && <span>Best: {plural(streak.best, streak.unit)}</span>}
          <span>{progress.planned > 0 ? `${progress.done} of ${progress.planned}` : 'Nothing planned'} {period}</span>
        </p>
        <p className="shrink-0 text-right">{status}</p>
      </div>
    </section>
  )
}

type GridProps = { habit: Habit; done: Set<string>; days: string[] }

function Week({ habit, done, days }: GridProps) {
  const { today } = useNow()
  return (
    <div className="grid grid-cols-7 justify-items-center lg:gap-[13px]">
      {days.map((day) => (
        <div
          key={day}
          className={cn('grid w-[39px] justify-items-center gap-[9px] rounded-[10px] pt-[7px] pb-2.5 lg:pt-3', day === today && 'bg-soft')}
        >
          <span aria-hidden="true" className="text-[10px] leading-none">{WEEKDAYS[weekdayOf(day) - 1][0]}</span>
          <DayBox habit={habit} day={day} done={done.has(day)} />
        </div>
      ))}
    </div>
  )
}

/** The month as a calendar, so gaps and runs are easy to see. */
function Month({ habit, done, days }: GridProps) {
  const { today } = useNow()
  return (
    <div className="grid grid-cols-7 justify-items-center gap-y-1 lg:w-[325px]">
      {WEEKDAYS.map((name) => <span key={name} aria-hidden="true" className="pb-1 text-[10px] leading-none">{name[0]}</span>)}
      {days.map((day, index) => (
        <div
          key={day}
          style={index === 0 ? { gridColumnStart: weekdayOf(day) } : undefined}
          className={cn('grid w-[39px] justify-items-center gap-1 rounded-[10px] py-1', day === today && 'bg-soft')}
        >
          <span aria-hidden="true" className="text-[9.5px] leading-none text-muted">{Number(day.slice(8))}</span>
          <DayBox habit={habit} day={day} done={done.has(day)} />
        </div>
      ))}
    </div>
  )
}

function DayBox({ habit, day, done }: { habit: Habit; day: string; done: boolean }) {
  const { today } = useNow()
  const toggle = useToggleHabit()
  const name = `${habit.title}, ${format(parseISO(day), 'EEEE, d MMMM')}`
  if (!done && !isScheduledOn(habit, day)) {
    return <span role="img" aria-label={`${name}, not scheduled`}><NotScheduled /></span>
  }
  return (
    // The padding widens the touch target beyond the 20px box.
    <label className="-m-2 cursor-pointer p-2 has-disabled:cursor-default">
      <Checkbox
        checked={done}
        disabled={day > today}
        aria-label={name}
        onChange={(event) => toggle.mutate({ habitId: habit.id, date: day, done: event.target.checked })}
        className={day > today ? 'pointer-events-none' : undefined}
      />
    </label>
  )
}

import { format, parseISO } from 'date-fns'
import { useNow } from '@/features/account/useNow'
import { daysBetween, shiftDay, weekOf } from '@/lib/dates'
import { plural } from '@/lib/plural'
import type { Habit, HabitLog } from '@/lib/types'
import { isScheduledOn } from './streak'

const WEEKS = 26

/** Six months of days, stronger the more of that day's habits were done. */
export function HabitHeatmap({ habits, logs }: { habits: Habit[]; logs: HabitLog[] }) {
  const { today } = useNow()
  const first = shiftDay(weekOf(today)[0], -7 * (WEEKS - 1))
  const shown = new Set(habits.map((habit) => habit.id))
  const checkIns = new Map<string, number>()
  for (const log of logs) {
    if (shown.has(log.habit_id) && log.completed_date >= first) {
      checkIns.set(log.completed_date, (checkIns.get(log.completed_date) ?? 0) + 1)
    }
  }
  const total = [...checkIns.values()].reduce((sum, count) => sum + count, 0)

  return (
    <section aria-label="The last six months" className="glass px-4 py-[18px] lg:px-[23px] lg:py-[22px]">
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] tracking-[-0.015em] lg:text-xl">The last six months</h2>
        <p className="shrink-0 text-xs text-muted italic">{plural(total, 'check-in')}</p>
      </div>
      <div
        role="img"
        aria-label={`${plural(total, 'check-in')} on ${plural(checkIns.size, 'day')} in the last six months`}
        className="grid grid-flow-col grid-rows-7 gap-[2px] lg:gap-1"
      >
        {daysBetween(first, today).map((day) => {
          const count = checkIns.get(day) ?? 0
          const planned = Math.max(count, habits.filter((habit) => isScheduledOn(habit, day)).length)
          return (
            <span key={day} title={`${format(parseISO(day), 'd MMM')}: ${plural(count, 'check-in')}`} className="h-[11px] rounded-[3px] bg-track lg:h-[15px] lg:rounded-[4px]">
              {count > 0 && (
                <span className="block size-full rounded-[inherit] bg-progress" style={{ opacity: 0.3 + 0.7 * (count / planned) }} />
              )}
            </span>
          )
        })}
      </div>
    </section>
  )
}

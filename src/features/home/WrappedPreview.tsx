import { addDays, parseISO, startOfISOWeek } from 'date-fns'
import { ArrowUpRight, ChartColumn } from 'lucide-react'
import { Link } from 'react-router'
import { useNow } from '@/features/account/useNow'
import { useHabitLogs } from '@/features/habits/queries'
import { useTasksCompletedBetween } from '@/features/tasks/queries'
import { toISODate } from '@/lib/dates'
import { plural } from '@/lib/plural'

/** Last Monday to Sunday, counted from real completions. */
export function WrappedPreview() {
  const { today, timeZone } = useNow()
  const monday = startOfISOWeek(parseISO(today))
  const from = toISODate(addDays(monday, -7))
  const to = toISODate(addDays(monday, -1))
  const tasks = useTasksCompletedBetween(from, to, timeZone)
  const logs = useHabitLogs()

  const ready = tasks.data && logs.data
  const finished = tasks.data?.filter((task) => task.status === 'done').length ?? 0
  const checkIns = logs.data?.filter((log) => log.completed_date >= from && log.completed_date <= to).length ?? 0
  const quiet = ready && finished === 0 && checkIns === 0

  let line = 'Looking back at last week.'
  if (quiet) line = 'Nothing was logged last week, so this one starts clean.'
  else if (ready) {
    const count = finished > 0 ? `${plural(finished, 'task')} finished` : plural(checkIns, 'habit check-in')
    line = `${count} last week. See what moved forward.`
  } else if (tasks.isError || logs.isError) line = 'Last week did not load. Refresh to try again.'

  return (
    <section
      aria-label="Weekly Wrapped"
      className="flex flex-col items-start gap-3 rounded-card border border-edge p-[15px] lg:flex-row lg:items-center lg:gap-[15px] lg:px-5 lg:py-[17px]"
      style={{ background: 'var(--wrapped-wash), var(--wrapped)', boxShadow: 'var(--glass-shadow)' }}
    >
      <div className="flex w-full items-center gap-3.5 rounded-[14px] border border-edge bg-wrapped-panel p-4 lg:h-[97px] lg:flex-1 lg:py-0">
        <ChartColumn size={24} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        <div className="min-w-0">
          <p className="eyebrow text-ink!">Weekly Wrapped</p>
          <h2 className="mt-1.5 text-[23px] leading-[1.2] tracking-[-0.01em] italic lg:text-[25px]">
            {quiet ? 'A fresh page.' : 'Small steps add up.'}
          </h2>
          <p className="mt-1 text-xs leading-[1.35] lg:text-[13px]">{line}</p>
        </div>
      </div>
      <Link
        to="/wrapped"
        className="flex h-[35px] shrink-0 items-center gap-3 rounded-control border border-edge bg-wrapped-button px-3 text-[13px] font-medium backdrop-blur-xl hover:opacity-85"
      >
        Open recap
        <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
      </Link>
    </section>
  )
}

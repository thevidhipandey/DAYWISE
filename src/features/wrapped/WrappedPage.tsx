import { format, getISOWeek, parseISO } from 'date-fns'
import { ChartColumn, Clock, Download, Play, RefreshCw, SquareCheck, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { HeaderAction } from '@/components/layout/HeaderAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { RangeNav } from '@/components/ui/RangeNav'
import { useToast } from '@/components/ui/Toast'
import { useNow } from '@/features/account/useNow'
import { useAuth } from '@/features/auth/AuthProvider'
import { CardError } from '@/features/home/Card'
import { useTheme } from '@/features/theme/ThemeProvider'
import { formatRange, shiftDay, toISODate, wallClock, weekOf } from '@/lib/dates'
import { plural } from '@/lib/plural'
import { Milestones } from './Milestones'
import { useSnapshots } from './queries'
import { Reflection } from './Reflection'
import { downloadRecapCard } from './shareCard'
import { formatFocus, percent, type WeekStats } from './stats'
import { Story } from './Story'
import { useWeek } from './useWeek'
import { HabitBars, WeekChart } from './WeekChart'

export function WrappedPage() {
  const { today, timeZone } = useNow()
  const { session } = useAuth()
  const [params, setParams] = useSearchParams()
  const thisMonday = weekOf(today)[0]
  const firstMonday = weekOf(session ? toISODate(wallClock(new Date(session.user.created_at), timeZone)) : today)[0]
  // Opens on last week, the one that is finished, as Home's preview does.
  const asked = params.get('week')
  const fallback = shiftDay(thisMonday, -7) < firstMonday ? thisMonday : shiftDay(thisMonday, -7)
  const monday = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? clamp(weekOf(asked)[0], firstMonday, thisMonday) : fallback
  const week = useWeek(monday)
  const snapshots = useSnapshots()
  const [playing, setPlaying] = useState(false)
  const { theme } = useTheme()
  const toast = useToast()

  const show = (next: string) => setParams({ week: next }, { replace: true, preventScrollReset: true })
  const stats = week.stats
  async function download() {
    if (!stats) return
    try {
      await downloadRecapCard(stats, theme)
    } catch {
      toast('The image could not be made. Try again in a moment.')
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="The week in review"
        title="Weekly Wrapped"
        subtitle="A quiet look at what you made time for."
      />
      <div className="mb-[22px] flex flex-wrap items-center justify-between gap-3 lg:mb-[26px]">
        <RangeNav
          title={formatRange(monday, shiftDay(monday, 6))}
          unit="week"
          onStep={(step) => {
            const next = shiftDay(monday, step * 7)
            if (next >= firstMonday && next <= thisMonday) show(next)
          }}
        />
        <div className="flex items-center gap-3">
          {monday === thisMonday && <span className="text-xs text-muted italic">This week so far</span>}
          <HeaderAction icon={Play} disabled={!stats} onClick={() => setPlaying(true)}>Play recap</HeaderAction>
        </div>
      </div>

      {!stats && (week.isError ? <section aria-label="Recap" className="glass px-4 pb-3 lg:px-[23px]"><CardError onRetry={week.retry} /></section> : <Loading />)}
      {stats && (
        <>
          <Hero stats={stats} current={monday === thisMonday} />
          <ul aria-label="The week in numbers" className="mt-3.5 grid grid-cols-4 gap-[7px] lg:mt-[22px] lg:gap-[15px]">
            <Stat icon={SquareCheck} value={stats.tasksDone} label="Tasks done" />
            <Stat icon={RefreshCw} value={stats.checkIns} label="Habit check-ins" />
            <Stat icon={Clock} value={formatFocus(stats.focusMinutes)} label="Focus time" />
            <Stat icon={ChartColumn} value={onTime(stats) ?? '–'} label={onTime(stats) ? 'On time' : 'Nothing due'} />
          </ul>
          <Milestones items={stats.milestones} />
          <Details stats={stats} topicsUnknown={week.topicsUnknown} onDownload={download} />
          {snapshots.data && <Reflection key={monday} monday={monday} saved={week.snapshot?.reflection} />}
          <Archive current={monday} rows={snapshots.data ?? []} onOpen={show} />
          {playing && <Story stats={stats} onDownload={download} onClose={() => setPlaying(false)} />}
        </>
      )}
    </>
  )
}

const clamp = (day: string, min: string, max: string) => (day < min ? min : day > max ? max : day)
const onTime = (stats: WeekStats) => {
  const value = percent(stats.dueOnTime, stats.tasksDue)
  return value === null ? null : `${value}%`
}

function Hero({ stats, current }: { stats: WeekStats; current: boolean }) {
  const quiet = stats.tasksDone + stats.checkIns + stats.focusMinutes === 0
  const rate = onTime(stats)
  let line = `You finished ${plural(stats.tasksDone, 'task')} and checked in ${stats.checkIns === 1 ? 'once' : `${stats.checkIns} times`}. Here’s what moved forward.`
  if (quiet) line = current ? 'Nothing logged yet. The week is still open.' : 'Nothing was logged that week, and that is all right.'
  else if (stats.title) line = `${stats.title.reason} ${line}`

  return (
    <section
      aria-label="Your recap"
      className="rounded-card border border-edge p-[14px] lg:p-[22px]"
      style={{ background: 'var(--wrapped-wash), var(--wrapped)', boxShadow: 'var(--glass-shadow)' }}
    >
      <div className="flex flex-col gap-4 rounded-[16px] border border-edge bg-wrapped-panel px-[15px] pt-[15px] pb-4 lg:min-h-[183px] lg:flex-row lg:items-center lg:gap-8 lg:px-6 lg:py-6">
        <div className="min-w-0 flex-1">
          <span className="grid size-[31px] place-items-center rounded-[9px] border border-edge bg-wrapped-button lg:size-[34px]">
            <ChartColumn size={16} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <p className="eyebrow mt-[13px] text-ink!">Week {getISOWeek(parseISO(stats.monday))} · {current ? 'So far' : 'Your recap'}</p>
          <h2 className="mt-1.5 text-[28px] leading-[1.15] tracking-[-0.02em] italic lg:text-[42px] lg:leading-[1.15]">
            {stats.title ? stats.title.name : quiet ? 'A fresh page.' : 'Small steps add up.'}
          </h2>
          <p className="mt-2 text-[13.5px] leading-[1.4] lg:mt-1.5 lg:text-base">{line}</p>
        </div>
        {rate && (
          <p className="hidden shrink-0 pr-[46px] lg:block">
            <span className="block text-[42px] leading-none font-bold">{rate}</span>
            <span className="mt-2 block text-[13px] text-muted italic">tasks done on time</span>
          </p>
        )}
      </div>
    </section>
  )
}

function Stat({ icon: Icon, value, label }: { icon: LucideIcon; value: ReactNode; label: string }) {
  return (
    <li className="glass flex min-h-[105px] flex-col px-[8px] pt-[17px] pb-3 min-[400px]:px-[13px] lg:min-h-[141px] lg:px-[23px] lg:pt-[29px] lg:pb-6">
      <Icon size={15} strokeWidth={1.5} aria-hidden="true" className="lg:size-[17px]" />
      <span className="mt-[15px] text-[19px] leading-none font-bold tracking-[-0.02em] min-[400px]:text-[21px] lg:mt-[17px] lg:text-[36px]">{value}</span>
      <span className="mt-[11px] text-[11px] leading-[1.3] break-words lg:mt-3 lg:text-sm">{label}</span>
    </li>
  )
}

function Details({ stats, topicsUnknown, onDownload }: { stats: WeekStats; topicsUnknown: boolean; onDownload: () => void }) {
  const completion = percent(stats.dueDone, stats.tasksDue)
  const kept = percent(stats.habitDone, stats.habitPlanned)
  const facts: [string, ReactNode][] = [
    ['Tasks added', stats.tasksCreated],
    ['Completion rate', completion === null ? 'Nothing was due' : `${completion}% of ${plural(stats.tasksDue, 'task')} due`],
    ['Active days', `${stats.activeDays} of 7`],
    ['Fullest day', stats.bestDay ? format(parseISO(stats.bestDay), 'EEEE') : '–'],
    ['Habit days kept', kept === null ? '–' : `${kept}% (${stats.habitDone} of ${stats.habitPlanned})`],
    ['Steadiest habit', stats.steadiest?.title ?? '–'],
  ]
  return (
    <section aria-label="The week in detail" className="glass mt-[26px] px-4 pt-[19px] pb-4 lg:mt-[29px] lg:px-[23px] lg:pt-[24px] lg:pb-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[20px] leading-[1.2] tracking-[-0.015em] lg:text-[26px]">Day by day</h2>
        <button type="button" onClick={onDownload} className="flex items-center gap-2 py-2 text-[13px] font-medium underline underline-offset-4">
          <Download size={14} strokeWidth={1.5} aria-hidden="true" /> Save as image
        </button>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10">
        <div>
          <WeekChart days={stats.days} />
          <p className="mt-2 flex gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-key-task" />Tasks done</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-key-habit" />Habit check-ins</span>
          </p>
        </div>
        <dl className="grid content-start">
          {facts.map(([term, value]) => (
            <div key={term} className="flex items-baseline justify-between gap-4 border-t border-hairline py-2.5 first:border-t-0 first:pt-0">
              <dt className="text-[13px] text-muted italic">{term}</dt>
              <dd className="text-right text-sm">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {stats.habits.length > 0 && (
        <div className="mt-6 border-t border-hairline pt-4">
          <h3 className="mb-3 text-[15px]">Habits</h3>
          <HabitBars habits={stats.habits} />
        </div>
      )}
      <div className="mt-6 border-t border-hairline pt-4">
        <h3 className="text-[15px]">Carried forward</h3>
        {stats.carried.length === 0 ? (
          <p className="mt-1 text-[13px] text-muted italic">Nothing left over from this week.</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-[7px]">
            {stats.carried.map((task) => (
              <li key={task.id}>
                <Link to={`/tasks?task=${task.id}`} className="flex h-[34px] max-w-full items-center rounded-[10px] border border-edge bg-control px-[11px] text-[12.5px] font-medium hover:opacity-85">
                  <span className="truncate">{task.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {topicsUnknown && (
        <p className="mt-4 text-xs text-muted italic">Finished syllabus topics show up here once the database update in supabase/migrations is applied.</p>
      )}
    </section>
  )
}

function Archive({ current, rows, onOpen }: { current: string; rows: { week_start_date: string; stats: Partial<WeekStats>; reflection: object }[]; onOpen: (monday: string) => void }) {
  const past = rows.filter((row) => row.week_start_date !== current)
  return (
    <section aria-label="Past recaps" className="mt-[26px] lg:mt-[29px]">
      <h2 className="mb-3 text-[20px] leading-[1.2] tracking-[-0.015em] lg:text-[26px]">Past recaps</h2>
      {past.length === 0 ? (
        <p className="glass px-4 py-5 text-muted italic lg:px-[23px]">Finished weeks are kept here, along with what you wrote about them.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3 lg:gap-[13px]">
          {past.map((row) => {
            const wrote = Object.values(row.reflection ?? {}).some(Boolean)
            const summary = row.stats.version
              ? `${plural(row.stats.tasksDone ?? 0, 'task')} · ${plural(row.stats.checkIns ?? 0, 'check-in')}`
              : 'Reflection only'
            return (
              <li key={row.week_start_date}>
                <button type="button" onClick={() => onOpen(row.week_start_date)} className="glass block w-full px-4 py-3.5 text-left hover:opacity-85 lg:px-[23px]">
                  <span className="block text-[15px]">{formatRange(row.week_start_date, shiftDay(row.week_start_date, 6))}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted italic">
                    {[row.stats.title?.name, summary, wrote && 'Reflection written'].filter(Boolean).join(' · ')}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function Loading() {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      <div className="h-[170px] animate-pulse rounded-card bg-hairline lg:h-[228px]" />
      <div className="mt-3.5 grid grid-cols-4 gap-[7px] lg:mt-[22px] lg:gap-[15px]">
        {[0, 1, 2, 3].map((key) => <div key={key} className="h-[105px] animate-pulse rounded-card bg-hairline lg:h-[141px]" />)}
      </div>
    </div>
  )
}

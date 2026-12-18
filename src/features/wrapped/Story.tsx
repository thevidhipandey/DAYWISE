import { format, parseISO } from 'date-fns'
import { ChartColumn, ChevronLeft, ChevronRight, Clock, Download, Flag, RefreshCw, SquareCheck, X, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { cn } from '@/lib/cn'
import { formatRange, shiftDay } from '@/lib/dates'
import { plural } from '@/lib/plural'
import { HabitBars, WeekChart } from './WeekChart'
import { MILESTONE_ICONS } from './Milestones'
import { formatFocus, percent, type WeekStats } from './stats'

type Slide = { key: string; icon: LucideIcon; eyebrow: string; body: ReactNode }

/** The week told one card at a time, like a story. Arrow keys, the buttons, or a tap on either side move it. */
export function Story({ stats, onDownload, onClose }: { stats: WeekStats; onDownload: () => void; onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState<1 | -1>(1)
  const slides = slidesFor(stats, onDownload)
  const slide = slides[index]
  const go = (step: 1 | -1) => {
    const next = index + step
    if (next < 0) return
    if (next >= slides.length) return onClose()
    setDirection(step)
    setIndex(next)
  }

  return (
    <Dialog label="Your week, story view" title={false} onClose={onClose} className="max-w-[440px] bg-transparent! border-0!">
      <div
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') go(1)
          if (event.key === 'ArrowLeft') go(-1)
        }}
        className="relative flex h-[min(720px,84dvh)] flex-col overflow-hidden rounded-card border border-edge p-[14px]"
        style={{ background: 'var(--wrapped-wash), var(--wrapped)' }}
      >
        <div className="flex items-center gap-1.5 px-1 pt-1" aria-hidden="true">
          {slides.map((item, at) => (
            <span key={item.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-wrapped-button">
              <span className={cn('block h-full bg-ink transition-[width] duration-300', at <= index ? 'w-full' : 'w-0')} />
            </span>
          ))}
        </div>
        <button type="button" onClick={onClose} aria-label="Close story" className="absolute top-6 right-5 z-10 grid size-10 place-items-center rounded-control hover:bg-wrapped-button">
          <X size={17} strokeWidth={1.5} />
        </button>

        <div className="relative mt-3 flex min-h-0 flex-1 flex-col rounded-[16px] border border-edge bg-wrapped-panel">
          {/* Taps on the left or right third move back or on, as in a story. */}
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => go(-1)} className="absolute inset-y-0 left-0 z-[2] w-1/4" />
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => go(1)} className="absolute inset-y-0 right-0 z-[2] w-1/4" />
          <section
            key={slide.key}
            aria-live="polite"
            aria-label={`${index + 1} of ${slides.length}: ${slide.eyebrow}`}
            className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto p-6 pt-12', direction === 1 ? 'motion-safe:animate-story-next' : 'motion-safe:animate-story-back')}
          >
            <span className="grid size-10 place-items-center rounded-[12px] border border-edge bg-wrapped-button">
              <slide.icon size={19} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <p className="eyebrow mt-4 text-ink!">{slide.eyebrow}</p>
            <div className="relative z-[1] mt-3 flex flex-1 flex-col">{slide.body}</div>
          </section>
        </div>

        <div className="flex items-center justify-between gap-3 px-1 pt-3">
          <button type="button" onClick={() => go(-1)} disabled={index === 0} className="flex h-10 items-center gap-2 rounded-control border border-edge bg-wrapped-button px-3.5 text-[13px] font-medium disabled:opacity-40">
            <ChevronLeft size={15} strokeWidth={1.5} aria-hidden="true" /> Back
          </button>
          <span className="text-xs italic">{index + 1} of {slides.length}</span>
          <button type="button" autoFocus onClick={() => go(1)} className="flex h-10 items-center gap-2 rounded-control border border-edge bg-wrapped-button px-3.5 text-[13px] font-medium">
            {index === slides.length - 1 ? 'Done' : 'Next'} <ChevronRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </Dialog>
  )
}

const Big = ({ children }: { children: ReactNode }) => <p className="text-[76px] leading-[0.95] font-bold tracking-[-0.03em]">{children}</p>
const Line = ({ children }: { children: ReactNode }) => <p className="mt-3 text-[17px] leading-[1.4]">{children}</p>
const Small = ({ children }: { children: ReactNode }) => <p className="mt-2 text-[13px] leading-[1.45] text-muted italic">{children}</p>

function slidesFor(stats: WeekStats, onDownload: () => void): Slide[] {
  const range = formatRange(stats.monday, shiftDay(stats.monday, 6))
  const rate = percent(stats.dueDone, stats.tasksDue)
  const habitRate = percent(stats.habitDone, stats.habitPlanned)
  const quiet = stats.tasksDone + stats.checkIns + stats.focusMinutes === 0
  const slides: Slide[] = [
    {
      key: 'intro', icon: ChartColumn, eyebrow: range,
      body: (
        <>
          <h2 className="text-[40px] leading-[1.08] tracking-[-0.02em] italic">{stats.title ? `${stats.title.name}.` : quiet ? 'A fresh page.' : 'Small steps add up.'}</h2>
          <Line>{stats.title ? stats.title.reason : quiet ? 'Nothing was logged this week. That is allowed, and next week starts clean.' : 'Here is what you made time for.'}</Line>
        </>
      ),
    },
  ]
  if (quiet) return [...slides, closing(stats, onDownload)]
  slides.push({
    key: 'tasks', icon: SquareCheck, eyebrow: 'Tasks',
    body: (
      <>
        <Big>{stats.tasksDone}</Big>
        <Line>{stats.tasksDone === 1 ? 'task finished.' : 'tasks finished.'}</Line>
        <Small>
          {[
            stats.tasksCreated && `${plural(stats.tasksCreated, 'new task')} added`,
            rate !== null && `${rate}% of what was due is done`,
          ].filter(Boolean).join(' · ') || 'Every one counts.'}
        </Small>
      </>
    ),
  })
  slides.push({
    key: 'days', icon: ChartColumn, eyebrow: 'Day by day',
    body: (
      <>
        <h2 className="text-[30px] leading-[1.15] tracking-[-0.015em]">
          {stats.bestDay ? `${format(parseISO(stats.bestDay), 'EEEE')} was your fullest day.` : `Active on ${plural(stats.activeDays, 'day')}.`}
        </h2>
        <Small>Something moved forward on {plural(stats.activeDays, 'day')} this week.</Small>
        <div className="mt-auto pt-6"><WeekChart days={stats.days} height={210} compact /></div>
      </>
    ),
  })
  if (stats.checkIns || stats.habitPlanned) {
    slides.push({
      key: 'habits', icon: RefreshCw, eyebrow: 'Habits',
      body: (
        <>
          <Big>{stats.checkIns}</Big>
          <Line>{stats.checkIns === 1 ? 'habit check-in.' : 'habit check-ins.'}</Line>
          <Small>
            {stats.steadiest ? `${stats.steadiest.title} was the steadiest.` : 'Each one is a small vote for the week you want.'}
            {habitRate !== null && ` ${habitRate}% of planned days kept.`}
          </Small>
          <div className="mt-auto pt-6"><HabitBars habits={stats.habits.slice(0, 4)} /></div>
        </>
      ),
    })
  }
  if (stats.focusMinutes) {
    slides.push({
      key: 'focus', icon: Clock, eyebrow: 'Focus time',
      body: (
        <>
          <Big>{formatFocus(stats.focusMinutes)}</Big>
          <Line>set aside in your planner.</Line>
          <Small>Time blocks you planned and reached this week.</Small>
        </>
      ),
    })
  }
  const highlights = stats.milestones.filter((item) => !['tasks', 'habits', 'focus'].includes(item.kind)).slice(0, 5)
  if (highlights.length) {
    slides.push({
      key: 'milestones', icon: Flag, eyebrow: 'Milestones',
      body: (
        <ul className="grid gap-3">
          {highlights.map((item) => {
            const Icon = MILESTONE_ICONS[item.kind]
            return (
              <li key={item.kind + item.title} className="flex items-center gap-3">
                <Icon size={17} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0">
                  <span className="block truncate text-[16px]">{item.title}</span>
                  <span className="block text-xs text-muted italic">{item.detail}</span>
                </span>
              </li>
            )
          })}
        </ul>
      ),
    })
  }
  return [...slides, closing(stats, onDownload)]
}

function closing(stats: WeekStats, onDownload: () => void): Slide {
  return {
    key: 'end', icon: Flag, eyebrow: 'Next week',
    body: (
      <>
        <h2 className="text-[32px] leading-[1.15] tracking-[-0.015em] italic">
          {stats.carried.length ? `${plural(stats.carried.length, 'thing')} to pick up again.` : 'Nothing left hanging.'}
        </h2>
        <Small>Write a few words about the week below the recap, whenever you like.</Small>
        <button
          type="button"
          onClick={onDownload}
          className="relative z-[3] mt-auto flex h-11 items-center justify-center gap-2.5 rounded-control border border-edge bg-wrapped-button text-[13px] font-medium hover:opacity-85"
        >
          <Download size={15} strokeWidth={1.5} aria-hidden="true" /> Save as image
        </button>
      </>
    ),
  }
}

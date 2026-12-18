import { ChartColumn, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { PriorityPill } from '@/components/ui/PriorityPill'
import { cn } from '@/lib/cn'

// Sample content for a drawing of the app. None of it is live, and nothing in it can be pressed.
const TASKS = [
  { title: 'Design History quiz', time: '9:00 AM', high: true },
  { title: 'Read chapter 4', time: '10:00 AM', done: true },
  { title: 'Outline research response', time: '2:00 PM' },
]
const HABITS = ['Morning pages', 'Read for 20 minutes']
// December 2026, from Monday 30 November to Sunday 3 January.
const DAYS = Array.from({ length: 35 }, (_, index) => {
  const day = index === 0 ? 30 : index > 31 ? index - 31 : index
  return { day, outside: index === 0 || index > 31 }
})

/** Cards stack on phones. From tablet up they overlap, placed as in the Figma frame. */
function PreviewCard({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-card border border-edge bg-popover px-4 pt-4 shadow-(--glass-shadow) md:absolute', className)}>
      {children}
    </div>
  )
}

function Tick({ done }: { done?: boolean }) {
  return (
    <span className={cn('grid size-4 shrink-0 place-items-center rounded-[4px] border border-check-edge', done && 'bg-check text-selected-ink')}>
      {done && <Check size={10} strokeWidth={1.5} />}
    </span>
  )
}

const title = 'text-[22px] leading-none tracking-[-0.02em] lg:text-[clamp(18px,1.53vw,22px)]'

export function DailyPreview() {
  return (
    <div className="mx-auto w-full max-w-[767px]">
      <div className="flex justify-between">
        <p className="eyebrow tracking-[0.12em]!">A look inside</p>
        <p className="eyebrow tracking-[0.12em]!">01 / The daily view</p>
      </div>
      <div
        role="img"
        aria-label="A preview of daywise.: today’s tasks, a month calendar, habits with a 6-day streak, and the Weekly Wrapped recap."
        className="relative mt-3.5 grid gap-3 rounded-[28px] border border-edge bg-glass/30 p-3 md:block md:h-[554px] md:p-0"
      >
        <PreviewCard className="pb-1.5 md:top-6 md:left-[2.9%] md:h-[300px] md:w-[52.5%] md:px-[21px] md:pt-[23px]">
          <p className="eyebrow tracking-[0.12em]!">Friday, 18 December</p>
          <p className="mt-[17px] text-[31px] leading-none tracking-[-0.035em] md:text-[38px] lg:text-[clamp(31px,2.64vw,38px)]">Good morning.</p>
          <div className="mt-[17px] flex items-baseline justify-between pb-2.5">
            <p className="text-[15px] leading-[1.35] font-medium">Today’s tasks</p>
            <p className="text-[11.5px] text-muted">1 of 3 done</p>
          </div>
          {TASKS.map((task) => (
            <div key={task.title} className="flex h-[51px] items-center gap-2 border-t border-hairline md:h-[53px]">
              <Tick done={task.done} />
              <div className="min-w-0 flex-1">
                <p className={cn('truncate text-[13.5px] leading-[1.35]', task.done && 'text-muted line-through')}>{task.title}</p>
                <p className="text-[10.5px] leading-[1.4] text-muted">{task.time}</p>
              </div>
              {task.high && <PriorityPill priority="high" />}
            </div>
          ))}
        </PreviewCard>

        <PreviewCard className="pb-4 md:top-[83px] md:left-[54.3%] md:h-[264px] md:w-[40.3%] md:pt-[19px]">
          <div className="flex items-center justify-between">
            <p className={title}>December 2026</p>
            <div className="flex gap-2">
              <ChevronLeft size={14} strokeWidth={1.5} />
              <ChevronRight size={14} strokeWidth={1.5} />
            </div>
          </div>
          <div className="mt-[15px] grid grid-cols-7 text-center text-[11.5px]">
            {[...'MTWTFSS'].map((letter, index) => (
              <span key={index} className="mb-2 text-[9px] leading-none">{letter}</span>
            ))}
            {DAYS.map(({ day, outside }, index) => (
              <span key={index} className="flex h-[30px] items-center justify-center">
                <span
                  className={cn(
                    'grid h-[23px] w-[calc(100%-2px)] place-items-center rounded-[7px]',
                    outside && 'text-muted',
                    index === 18 && 'bg-selected font-bold text-selected-ink',
                  )}
                >
                  {day}
                </span>
              </span>
            ))}
          </div>
          <p className="mt-1 border-t border-hairline pt-1.5 text-[10.5px] text-muted">Fri, 18 Dec</p>
        </PreviewCard>

        <PreviewCard className="pb-1.5 md:top-[344px] md:left-[5.6%] md:h-[134px] md:w-[42.9%]">
          <div className="flex items-center justify-between pb-3">
            <p className={title}>Habits</p>
            <span className="flex h-[23px] items-center rounded-full bg-[color-mix(in_srgb,var(--tint-mint)_55%,transparent)] px-2 text-[10.5px] font-medium">
              6-day streak
            </span>
          </div>
          {HABITS.map((habit) => (
            <div key={habit} className="flex h-[35px] items-center gap-2 border-t border-hairline text-[12.5px]">
              <Tick done />
              {habit}
            </div>
          ))}
        </PreviewCard>

        <PreviewCard className="bg-[image:var(--wrapped-wash),var(--wrapped)] pb-4 md:top-[398px] md:left-[47.6%] md:h-[109px] md:w-[47%]">
          <div className="flex items-center gap-2">
            <ChartColumn size={16} strokeWidth={1.5} />
            <p className="eyebrow tracking-[0.12em]! text-ink!">Weekly Wrapped</p>
          </div>
          <p className="mt-2.5 text-[25px] leading-[1.1] tracking-[-0.025em] italic">Small steps add up.</p>
          <p className="mt-2 text-[11.5px] leading-[1.4]">12 tasks finished last week.</p>
        </PreviewCard>
      </div>
    </div>
  )
}

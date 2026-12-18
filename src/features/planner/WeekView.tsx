import { format, parseISO } from 'date-fns'
import { useNow } from '@/features/account/useNow'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { cn } from '@/lib/cn'
import { formatTime, weekOf } from '@/lib/dates'
import { useDropTarget } from './dragging'
import type { PlanItem } from './items'
import { PlanBlock } from './PlanBlock'

const USUAL_TIMES = ['09:00', '11:00', '14:00', '16:00', '20:00', '10:00', '13:00']
const COLUMNS = 'grid grid-cols-[72px_repeat(7,minmax(0,1fr))] gap-x-1'

/** Rows are the times in use that week, as in the Figma frame, filled out with common ones in a quiet week. */
function rowTimes(items: PlanItem[]) {
  const times = new Set(items.flatMap((item) => item.start ?? []))
  for (const time of USUAL_TIMES) {
    if (times.size >= USUAL_TIMES.length) break
    times.add(time)
  }
  return [...times].sort()
}

type Props = { date: string; items: PlanItem[]; onOpenDay: (date: string) => void }

export function WeekView({ date, items, onOpenDay }: Props) {
  const { today } = useNow()
  const days = weekOf(date)
  return (
    <>
      <div className="hidden lg:block">
        <div className={cn(COLUMNS, 'items-center border-t border-hairline py-2')}>
          <span className="eyebrow">Time</span>
          {days.map((day) => {
            const isToday = day === today
            return (
              <button
                key={day}
                type="button"
                aria-current={isToday ? 'date' : undefined}
                aria-label={`Open ${format(parseISO(day), 'EEEE, d MMMM')}`}
                onClick={() => onOpenDay(day)}
                className={cn(
                  'grid h-12 content-center justify-items-center gap-1.5 rounded-[10px]',
                  isToday ? 'bg-selected font-bold text-selected-ink' : 'hover:bg-control',
                )}
              >
                <span className="text-[10px] leading-none font-normal tracking-[0.05em]">{format(parseISO(day), 'EEE')}</span>
                <span className="text-[17px] leading-none">{format(parseISO(day), 'd')}</span>
              </button>
            )
          })}
        </div>
        <Row label="Any time" time={null} days={days} items={items} />
        {rowTimes(items).map((time) => (
          <Row key={time} label={formatTime(time)} time={time} days={days} items={items} />
        ))}
      </div>

      <div className="lg:hidden">
        {days.map((day) => {
          const planned = items.filter((item) => item.date === day)
          return (
            <section key={day} aria-label={format(parseISO(day), 'EEEE, d MMMM')} className="border-t border-hairline py-3">
              <button type="button" onClick={() => onOpenDay(day)} className="flex min-h-9 items-center gap-2 text-[15px]">
                {format(parseISO(day), 'EEE, d MMM')}
                {day === today && <span className="rounded-full bg-selected px-2 text-[11px] font-medium text-selected-ink">Today</span>}
              </button>
              {planned.length > 0 ? (
                <div className="mt-1 grid gap-1.5">
                  {planned.map((item) => <PlanBlock key={item.key} item={item} showTime />)}
                </div>
              ) : (
                <p className="text-xs text-muted italic">Nothing planned.</p>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

function Row({ label, time, days, items }: { label: string; time: string | null; days: string[]; items: PlanItem[] }) {
  return (
    <div className={cn(COLUMNS, 'border-t border-hairline')}>
      <span className="self-center text-xs text-muted italic">{label}</span>
      {days.map((day) => (
        <Cell key={day} day={day} time={time} items={items.filter((item) => item.date === day && item.start === time)} />
      ))}
    </div>
  )
}

function Cell({ day, time, items }: { day: string; time: string | null; items: PlanItem[] }) {
  const quickAdd = useQuickAdd()
  const { over, target } = useDropTarget(day, time)
  const when = `${format(parseISO(day), 'EEEE, d MMMM')}${time ? ` at ${formatTime(time)}` : ''}`
  return (
    <div {...target} className={cn('flex min-h-16 flex-col justify-center gap-1 py-[11px]', over && 'bg-soft')}>
      {items.map((item) => <PlanBlock key={item.key} item={item} />)}
      {items.length === 0 && (
        <button
          type="button"
          aria-label={`Add an event on ${when}`}
          onClick={() => quickAdd('event', { event: { date: day, start_time: time } })}
          className="flex-1 rounded-lg hover:bg-soft"
        />
      )}
    </div>
  )
}

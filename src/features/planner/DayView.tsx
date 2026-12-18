import { format, parseISO } from 'date-fns'
import { useNow } from '@/features/account/useNow'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { cn } from '@/lib/cn'
import { formatTime, weekOf } from '@/lib/dates'
import { useDropTarget } from './dragging'
import { placeInLanes, type PlanItem } from './items'
import { PlanBlock } from './PlanBlock'

const HOUR = 64 // px
const BLOCK = 46 // px, the height of a block with no end time
const clock = (hour: number) => `${String(hour).padStart(2, '0')}:00`

type Props = { date: string; items: PlanItem[]; onPick: (date: string) => void }

export function DayView({ date, items, onPick }: Props) {
  const { now, today } = useNow()
  const placed = placeInLanes(items, (BLOCK / HOUR) * 60)
  const first = Math.min(8, ...placed.map(({ from }) => Math.floor(from / 60)))
  const last = Math.max(20, ...placed.map(({ to }) => Math.min(23, Math.ceil(to / 60) - 1)))
  const hours = Array.from({ length: last - first + 1 }, (_, index) => first + index)
  const top = (minutes: number) => ((minutes - first * 60) / 60) * HOUR
  const height = hours.length * HOUR
  const nowAt = top(now.getHours() * 60 + now.getMinutes())

  return (
    <>
      <div className="grid grid-cols-7 gap-1 border-t border-hairline pt-3">
        {weekOf(date).map((day) => (
          <DayTab key={day} day={day} selected={day === date} isToday={day === today} onPick={onPick} />
        ))}
      </div>
      <h3 className="mt-4 mb-3 text-[17px] tracking-[-0.01em] lg:text-xl">{format(parseISO(date), 'EEEE, d MMMM')}</h3>

      <Anytime date={date} items={items.filter((item) => !item.start)} />

      <div className="relative" style={{ height }}>
        {hours.map((hour) => (
          <HourRow key={hour} date={date} hour={hour} top={top(hour * 60)} />
        ))}
        <div className="pointer-events-none absolute inset-y-0 right-0 left-[69px] lg:left-[84px]">
          {placed.map(({ item, from, to, lane, lanes }) => (
            <div
              key={item.key}
              className="pointer-events-auto absolute p-px"
              style={{
                // A late block is kept inside the day.
                top: Math.min(top(from) + 1, height - BLOCK),
                height: Math.max(Math.min(top(to), height) - top(from) - 1, BLOCK),
                left: `${(lane / lanes) * 100}%`,
                width: `${100 / lanes}%`,
              }}
            >
              <PlanBlock item={item} showTime checkable className="h-full" />
            </div>
          ))}
          {date === today && nowAt >= 0 && nowAt <= height && (
            <div aria-hidden="true" className="absolute inset-x-0 h-px bg-dot-task" style={{ top: nowAt }} />
          )}
        </div>
      </div>
    </>
  )
}

type DayTabProps = { day: string; selected: boolean; isToday: boolean; onPick: (date: string) => void }

function DayTab({ day, selected, isToday, onPick }: DayTabProps) {
  const { over, target } = useDropTarget(day)
  const date = parseISO(day)
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-current={isToday ? 'date' : undefined}
      aria-label={format(date, 'EEEE, d MMMM')}
      onClick={() => onPick(day)}
      {...target}
      className={cn(
        'grid h-[43px] content-center justify-items-center gap-1 rounded-[10px] lg:h-12',
        selected ? 'bg-selected font-bold text-selected-ink' : 'hover:bg-control',
        !selected && isToday && 'ring-1 ring-check-edge',
        over && 'bg-soft-strong',
      )}
    >
      <span className="text-[10px] leading-none font-normal tracking-[0.05em]">{format(date, 'EEE')}</span>
      <span className="text-sm leading-none lg:text-[17px]">{format(date, 'd')}</span>
    </button>
  )
}

function Anytime({ date, items }: { date: string; items: PlanItem[] }) {
  const { over, target } = useDropTarget(date, null)
  return (
    <section aria-label="Any time" {...target} className={cn('flex border-t border-hairline py-3', over && 'bg-soft')}>
      <p className="w-[69px] shrink-0 pt-1.5 text-xs text-muted italic lg:w-[84px]">Any time</p>
      {items.length > 0 ? (
        <div className="grid min-w-0 flex-1 gap-1.5 lg:grid-cols-3">
          {items.map((item) => <PlanBlock key={item.key} item={item} checkable />)}
        </div>
      ) : (
        <p className="pt-1.5 text-xs text-muted italic">Nothing without a time.</p>
      )}
    </section>
  )
}

function HourRow({ date, hour, top }: { date: string; hour: number; top: number }) {
  const quickAdd = useQuickAdd()
  const { over, target } = useDropTarget(date, clock(hour))
  const label = formatTime(clock(hour))
  const block = { date, start_time: clock(hour), end_time: hour < 23 ? clock(hour + 1) : '23:59' }
  return (
    <div {...target} className="absolute inset-x-0 flex border-t border-hairline" style={{ top, height: HOUR }}>
      <span className="w-[69px] shrink-0 pt-1.5 text-xs text-muted italic lg:w-[84px]">{label}</span>
      <button
        type="button"
        aria-label={`Add a time block at ${label}`}
        onClick={() => quickAdd('event', { event: block })}
        className={cn('flex-1 hover:bg-soft', over && 'bg-soft')}
      />
    </div>
  )
}

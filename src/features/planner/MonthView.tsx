import { endOfMonth, format, isSameMonth, parseISO, startOfMonth } from 'date-fns'
import { useNow } from '@/features/account/useNow'
import { cn } from '@/lib/cn'
import { daysBetween, toISODate, weekOf } from '@/lib/dates'
import { plural } from '@/lib/plural'
import { WEEKDAYS } from '@/lib/weekdays'
import { useDropTarget } from './dragging'
import type { PlanItem } from './items'
import { KIND_FILL, PlanBlock } from './PlanBlock'

const SHOWN = 2
const DOT = { task: 'bg-dot-task', event: 'bg-dot-event', habit: '' }

/** Whole weeks covering a month */
export function monthGrid(date: string) {
  const first = weekOf(toISODate(startOfMonth(parseISO(date))))[0]
  const last = weekOf(toISODate(endOfMonth(parseISO(date))))[6]
  return daysBetween(first, last)
}

type Props = { date: string; items: PlanItem[]; onPick: (date: string) => void; onOpenDay: (date: string) => void }

export function MonthView({ date, items, onPick, onOpenDay }: Props) {
  const planned = items.filter((item) => item.date === date)
  return (
    <>
      <div className="grid grid-cols-7 border-t border-hairline pt-3">
        {WEEKDAYS.map((name) => (
          <abbr key={name} title={name} className="pb-2 text-center text-[10px] tracking-[0.05em] text-muted no-underline">
            {name.slice(0, 3)}
          </abbr>
        ))}
        {monthGrid(date).map((day) => (
          <DayCell
            key={day}
            day={day}
            inMonth={isSameMonth(parseISO(day), parseISO(date))}
            selected={day === date}
            // Habits fill every day, so the grid leaves them to the selected day below.
            items={items.filter((item) => item.date === day && item.kind !== 'habit')}
            onPick={onPick}
          />
        ))}
      </div>
      <section aria-label="Selected day" className="border-t border-hairline pt-4 pb-3">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h3 className="text-[17px] tracking-[-0.01em] lg:text-xl">{format(parseISO(date), 'EEEE, d MMMM')}</h3>
          <button type="button" onClick={() => onOpenDay(date)} className="shrink-0 py-1 text-[13px] font-medium underline underline-offset-4">
            Open day
          </button>
        </div>
        {planned.length > 0 ? (
          <div className="grid gap-1.5 lg:grid-cols-3">
            {planned.map((item) => <PlanBlock key={item.key} item={item} showTime checkable />)}
          </div>
        ) : (
          <p className="text-muted italic">Nothing planned.</p>
        )}
      </section>
    </>
  )
}

type DayCellProps = { day: string; inMonth: boolean; selected: boolean; items: PlanItem[]; onPick: (date: string) => void }

function DayCell({ day, inMonth, selected, items, onPick }: DayCellProps) {
  const { today } = useNow()
  const { over, target } = useDropTarget(day)
  const tasks = items.filter((item) => item.kind === 'task').length
  const events = items.length - tasks
  const label = [format(parseISO(day), 'EEEE, d MMMM'), tasks && plural(tasks, 'task'), events && plural(events, 'event')]
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-current={day === today ? 'date' : undefined}
      aria-label={label.filter(Boolean).join(', ')}
      onClick={() => onPick(day)}
      {...target}
      className={cn(
        'flex h-12 min-w-0 flex-col items-center gap-1 border-t border-hairline p-1 lg:h-[92px] lg:items-stretch',
        selected || over ? 'bg-soft' : 'hover:bg-control',
      )}
    >
      <span
        className={cn(
          'grid h-6 min-w-6 place-items-center rounded-lg text-xs lg:self-start',
          day === today ? 'bg-selected font-bold text-selected-ink' : !inMonth && 'text-muted',
        )}
      >
        {Number(day.slice(8))}
      </span>
      <span className="flex gap-[3px] lg:hidden">
        {items.slice(0, 3).map((item) => <i key={item.key} className={cn('size-1 rounded-full', DOT[item.kind])} />)}
      </span>
      <span className="hidden min-w-0 gap-[3px] text-left lg:grid">
        {items.slice(0, SHOWN).map((item) => (
          <span
            key={item.key}
            className={cn('truncate rounded-[5px] px-1.5 text-[10.5px] leading-[17px]', KIND_FILL[item.kind], item.done && 'line-through')}
          >
            {item.title}
          </span>
        ))}
        {items.length > SHOWN && <span className="px-1.5 text-[10px] leading-none text-muted italic">{items.length - SHOWN} more</span>}
      </span>
    </button>
  )
}

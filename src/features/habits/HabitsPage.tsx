import { addMonths, endOfMonth, format, parseISO, startOfMonth } from 'date-fns'
import { useState, type ReactNode } from 'react'
import { HeaderAction } from '@/components/layout/HeaderAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { Checkbox } from '@/components/ui/Checkbox'
import { Chips } from '@/components/ui/Chips'
import { RangeNav } from '@/components/ui/RangeNav'
import { useToast } from '@/components/ui/Toast'
import { useNow } from '@/features/account/useNow'
import { useOpenItem } from '@/features/editor/useOpenItem'
import { CardEmpty, CardError, CardSkeleton } from '@/features/home/Card'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { daysBetween, formatRange, shiftDay, toISODate, weekOf } from '@/lib/dates'
import { useSaveRow } from '@/lib/rows'
import type { Habit } from '@/lib/types'
import { HabitCard } from './HabitCard'
import { HabitEditor } from './HabitEditor'
import { HabitHeatmap } from './HabitHeatmap'
import { NotScheduled } from './NotScheduled'
import { isActive, useHabitLogs, useHabits } from './queries'

const VIEWS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const

export function HabitsPage() {
  const { today } = useNow()
  const quickAdd = useQuickAdd()
  const habits = useHabits()
  const logs = useHabitLogs()
  const editor = useOpenItem('habit')
  const [view, setView] = useState<'week' | 'month'>('week')
  // null follows today, so the page moves on by itself at midnight.
  const [picked, setPicked] = useState<string | null>(null)
  const date = picked ?? today

  const month = parseISO(date)
  const days = view === 'week' ? weekOf(date) : daysBetween(toISODate(startOfMonth(month)), toISODate(endOfMonth(month)))
  const title = view === 'week' ? formatRange(days[0], days[6]) : format(month, 'MMMM yyyy')
  const step = (by: 1 | -1) => setPicked(view === 'week' ? shiftDay(date, 7 * by) : toISODate(addMonths(month, by)))

  const ready = habits.data && logs.data
  const active = habits.data?.filter(isActive) ?? []
  const resting = habits.data?.filter((habit) => !isActive(habit)) ?? []

  function retry() {
    void habits.refetch()
    void logs.refetch()
  }

  return (
    <>
      <PageHeader
        eyebrow="The daily rhythm"
        title="Habits"
        subtitle="Keep a rhythm that feels sustainable."
        action={<HeaderAction onClick={() => quickAdd('habit')}>New habit</HeaderAction>}
      />

      <div className="mb-[18px] flex flex-col gap-3 lg:mb-[22px] lg:flex-row lg:items-center lg:justify-between">
        <RangeNav title={title} unit={view} onStep={step}>
          {!days.includes(today) && (
            <button type="button" onClick={() => setPicked(null)} className="ml-2 shrink-0 py-1 text-[13px] font-medium underline underline-offset-4">
              Today
            </button>
          )}
        </RangeNav>
        <Chips label="View" options={VIEWS} value={view} onChange={setView} />
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:gap-4">
        {!ready && (
          <section aria-label="Habits" className="glass px-4 lg:px-[23px]">
            {habits.isError || logs.isError ? <CardError onRetry={retry} /> : <CardSkeleton rows={4} height="h-[84px]" />}
          </section>
        )}
        {ready && active.length === 0 && (
          <section aria-label="Habits" className="glass px-4 pb-3 lg:px-[23px]">
            <CardEmpty action="Add a habit" onAction={() => quickAdd('habit')}>
              {resting.length > 0 ? 'Every habit is resting. Bring one back when it suits you.' : 'Start with one small thing you want to keep doing.'}
            </CardEmpty>
          </section>
        )}
        {ready && active.map((habit) => (
          <HabitCard key={habit.id} habit={habit} logs={logs.data} days={days} view={view} onEdit={() => editor.open(habit.id)} />
        ))}

        {ready && active.length > 0 && <Legend />}
        {ready && active.length > 0 && <HabitHeatmap habits={active} logs={logs.data} />}
        {resting.length > 0 && <Resting habits={resting} onEdit={editor.open} />}
      </div>

      {editor.id && <HabitEditor key={editor.id} id={editor.id} query={habits} onClose={editor.close} />}
    </>
  )
}

function Legend() {
  const entry = (box: ReactNode, label: string) => (
    <li className="flex items-center gap-2">{box}{label}</li>
  )
  return (
    <ul aria-label="Key" className="glass flex flex-wrap gap-x-3 gap-y-2 px-4 py-[15px] text-xs text-muted lg:px-[23px] lg:py-[22px]">
      {entry(<Checkbox checked readOnly tabIndex={-1} aria-hidden="true" className="pointer-events-none" />, 'Done')}
      {entry(<Checkbox checked={false} readOnly tabIndex={-1} aria-hidden="true" className="pointer-events-none" />, 'Open')}
      {entry(<NotScheduled />, 'Not scheduled')}
    </ul>
  )
}

/** Paused and archived habits keep their history and wait here. */
function Resting({ habits, onEdit }: { habits: Habit[]; onEdit: (id: string) => void }) {
  const save = useSaveRow('habits')
  const toast = useToast()
  return (
    <details className="glass px-4 lg:px-[23px]">
      <summary className="cursor-pointer py-4 text-[15px]">Paused and archived ({habits.length})</summary>
      <ul className="pb-2">
        {habits.map((habit) => (
          <li key={habit.id} className="flex min-h-[52px] items-center gap-3 border-t border-hairline">
            <button type="button" onClick={() => onEdit(habit.id)} className="min-w-0 flex-1 py-2 text-left hover:opacity-75">
              <span className="block truncate text-sm">{habit.title}</span>
              <span className="block text-[11px] text-muted italic">{habit.is_archived ? 'Archived' : 'Paused'}</span>
            </button>
            <button
              type="button"
              aria-label={`Bring back ${habit.title}`}
              onClick={() =>
                save.mutate(
                  { id: habit.id, values: { is_paused: false, is_archived: false } },
                  { onError: () => toast('That change did not save. Check your connection and try again.') },
                )
              }
              className="h-[34px] shrink-0 rounded-[10px] border border-edge bg-control px-3 text-xs font-medium hover:opacity-85"
            >
              Bring back
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}

import { Checkbox } from '@/components/ui/Checkbox'
import { useNow } from '@/features/account/useNow'
import { useActiveHabits, useHabitLogs, useToggleHabit } from '@/features/habits/queries'
import { currentStreak, isScheduledOn } from '@/features/habits/streak'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { Card, CardEmpty, CardError, CardLink, CardSkeleton, cardTitle } from './Card'

export function HabitOverview() {
  const { today } = useNow()
  const habits = useActiveHabits()
  const logs = useHabitLogs()
  const toggle = useToggleHabit()
  const quickAdd = useQuickAdd()

  const ready = habits.data && logs.data
  const rows = ready
    ? habits.data.filter((habit) => isScheduledOn(habit, today)).map((habit) => {
        const done = new Set(logs.data.filter((log) => log.habit_id === habit.id).map((log) => log.completed_date))
        return { habit, checked: done.has(today), streak: currentStreak(habit, done, today) }
      })
    : []
  const checkedCount = rows.filter((row) => row.checked).length

  function retry() {
    void habits.refetch()
    void logs.refetch()
  }

  return (
    <Card label="Habits">
      <div className="mb-[15px] flex items-center justify-between gap-3">
        <h2 className={cardTitle}>
          Habits
          {rows.length > 0 && (
            <span className="ml-2.5 align-middle text-xs tracking-normal text-muted italic">
              {checkedCount} of {rows.length} today
            </span>
          )}
        </h2>
        <CardLink to="/habits">View habits</CardLink>
      </div>

      {!ready && (habits.isError || logs.isError ? <CardError onRetry={retry} /> : <CardSkeleton rows={3} height="h-[35px]" />)}
      {ready && rows.length === 0 &&
        (habits.data.length === 0 ? (
          <CardEmpty action="Add a habit" onAction={() => quickAdd('habit')}>
            Start with one small thing you want to keep doing.
          </CardEmpty>
        ) : (
          <CardEmpty>No habits planned for today. Rest counts too.</CardEmpty>
        ))}
      {rows.length > 0 && (
        <ul>
          {rows.map(({ habit, checked, streak }) => (
            <li key={habit.id} className="border-t border-hairline">
              <label className="flex h-[34px] cursor-pointer items-center gap-2">
                <Checkbox
                  checked={checked}
                  onChange={(event) => toggle.mutate({ habitId: habit.id, date: today, done: event.target.checked })}
                  aria-label={habit.title}
                />
                <span className="min-w-0 flex-1 truncate text-[13px] lg:text-sm">{habit.title}</span>
                <span className="shrink-0 text-[11px] text-muted italic">
                  {streak > 0 ? `${streak}-day streak` : 'Ready when you are'}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

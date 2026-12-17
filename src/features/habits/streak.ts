import { addDays, getISODay, parseISO } from 'date-fns'
import { toISODate } from '@/lib/dates'
import type { Habit } from '@/lib/types'

export const isScheduledOn = (habit: Habit, date: string) =>
  habit.start_date <= date && habit.frequency_days.includes(getISODay(parseISO(date)))

/**
 * Scheduled days completed in a row, up to today. Days off are skipped, and a habit
 * still open today keeps yesterday's streak rather than dropping to zero.
 */
export function currentStreak(habit: Habit, done: Set<string>, today: string) {
  if (done.size === 0) return 0
  const earliest = [...done].reduce((a, b) => (a < b ? a : b))
  let streak = 0
  for (let day = today; day >= earliest; day = toISODate(addDays(parseISO(day), -1))) {
    if (done.has(day)) streak++
    else if (day !== today && habit.frequency_days.includes(getISODay(parseISO(day)))) break
  }
  return streak
}

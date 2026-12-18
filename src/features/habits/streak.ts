import { shiftDay, weekdayOf, weekOf } from '@/lib/dates'
import type { Habit, HabitLog } from '@/lib/types'

export const isScheduledOn = (habit: Habit, date: string) =>
  habit.start_date <= date && habit.frequency_days.includes(weekdayOf(date))

export const datesDone = (logs: HabitLog[], habitId: string) =>
  new Set(logs.filter((log) => log.habit_id === habitId).map((log) => log.completed_date))

export type Streak = { current: number; best: number; unit: 'day' | 'week' }

/**
 * Days: scheduled days completed in a row, with days off skipped.
 * Weeks, for "so many times a week" habits: weeks in a row that reached the target.
 * Today, or this week, never breaks a streak while it is still open.
 */
export function streakOf(habit: Habit, done: Set<string>, today: string): Streak {
  const target = habit.target_per_week
  const unit = target ? 'week' : 'day'
  if (done.size === 0) return { current: 0, best: 0, unit }
  const earliest = [...done].reduce((a, b) => (a < b ? a : b))
  let run = 0
  let best = 0
  if (target) {
    const thisMonday = weekOf(today)[0]
    for (let monday = weekOf(earliest)[0]; monday <= thisMonday; monday = shiftDay(monday, 7)) {
      if (weekOf(monday).filter((day) => done.has(day)).length >= target) run++
      else if (monday !== thisMonday) run = 0
      best = Math.max(best, run)
    }
  } else {
    for (let day = earliest; day <= today; day = shiftDay(day, 1)) {
      if (done.has(day)) run++
      else if (day !== today && habit.frequency_days.includes(weekdayOf(day))) run = 0
      best = Math.max(best, run)
    }
  }
  return { current: run, best, unit }
}

/** Check-ins out of the days a habit was planned for. For weekly targets, use the target as the plan. */
export function progressIn(habit: Habit, done: Set<string>, days: string[]) {
  const planned = days.filter((day) => isScheduledOn(habit, day)).length
  return {
    done: days.filter((day) => done.has(day)).length,
    planned: habit.target_per_week && days.length === 7 ? Math.min(habit.target_per_week, planned) : planned,
  }
}

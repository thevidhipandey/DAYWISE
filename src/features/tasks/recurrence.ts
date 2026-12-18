import { addMonths, parseISO } from 'date-fns'
import { shiftDay, toISODate, weekdayOf } from '@/lib/dates'
import { describeDays } from '@/lib/weekdays'

export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY'
const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

export function parseRule(rule: string): { frequency: Frequency; days: number[] } {
  const [frequency, byDay] = rule.split(';').map((part) => part.split('=')[1])
  return {
    frequency: frequency as Frequency,
    days: byDay ? byDay.split(',').map((code) => CODES.indexOf(code) + 1) : [],
  }
}

export function buildRule(frequency: Frequency, days: number[]) {
  if (frequency !== 'WEEKLY' || days.length === 0) return `FREQ=${frequency}`
  return `FREQ=WEEKLY;BYDAY=${[...days].sort().map((day) => CODES[day - 1]).join(',')}`
}

export function describeRule(rule: string) {
  const { frequency, days } = parseRule(rule)
  if (frequency === 'DAILY') return 'Every day'
  if (frequency === 'MONTHLY') return 'Every month'
  return days.length ? describeDays(days) : 'Every week'
}

/** The series' dates after `after`, in order and without end. Monthly dates count from the anchor, so the 31st stays the 31st. */
function* datesAfter(rule: string, anchor: string, after: string) {
  const { frequency, days } = parseRule(rule)
  if (frequency === 'MONTHLY') {
    for (let month = 1; ; month++) {
      const date = toISODate(addMonths(parseISO(anchor), month))
      if (date > after) yield date
    }
  }
  const weekdays = days.length ? days : [weekdayOf(anchor)]
  for (let date = shiftDay(after > anchor ? after : anchor, 1); ; date = shiftDay(date, 1)) {
    if (frequency === 'DAILY' || weekdays.includes(weekdayOf(date))) yield date
  }
}

export function datesUntil(rule: string, anchor: string, after: string, until: string) {
  const dates: string[] = []
  for (const date of datesAfter(rule, anchor, after)) {
    if (date > until) return dates
    dates.push(date)
  }
  return dates
}

export function nextDates(rule: string, anchor: string, after: string, count: number) {
  const dates: string[] = []
  if (count <= 0) return dates
  for (const date of datesAfter(rule, anchor, after)) {
    dates.push(date)
    if (dates.length === count) break
  }
  return dates
}

/** A weekly series starts on the first chosen weekday, on or after the date picked. */
export function firstDate(rule: string, date: string) {
  const { days } = parseRule(rule)
  return days.length ? nextDates(rule, shiftDay(date, -1), shiftDay(date, -1), 1)[0] : date
}

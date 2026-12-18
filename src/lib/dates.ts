import { addDays, eachDayOfInterval, format, getISODay, parse, parseISO, startOfISOWeek } from 'date-fns'

export const toISODate = (date: Date) => format(date, 'yyyy-MM-dd')

/** '09:00:00' -> '9:00 AM' */
export const formatTime = (time: string) => format(parse(time.slice(0, 5), 'HH:mm', new Date()), 'h:mm a')

/** '2026-12-18' -> 'Fri, 18 Dec' */
export const formatDay = (date: string) => format(parseISO(date), 'EEE, d MMM')

export const shiftDay = (date: string, days: number) => toISODate(addDays(parseISO(date), days))
export const weekdayOf = (date: string) => getISODay(parseISO(date))

export function daysBetween(from: string, to: string) {
  return from > to ? [] : eachDayOfInterval({ start: parseISO(from), end: parseISO(to) }).map(toISODate)
}

export function weekOf(date: string) {
  const monday = toISODate(startOfISOWeek(parseISO(date)))
  return daysBetween(monday, shiftDay(monday, 6))
}

/** '14–20 December 2026', or '28 December – 3 January 2027' across months */
export function formatRange(from: string, to: string) {
  const [start, end] = [parseISO(from), parseISO(to)]
  if (from.slice(0, 7) === to.slice(0, 7)) return `${format(start, 'd')}–${format(end, 'd MMMM yyyy')}`
  return `${format(start, 'd MMM')} – ${format(end, 'd MMM yyyy')}`
}

/** A moment as it reads on a clock in `timeZone`, held in a plain local Date for date-fns. */
export function wallClock(moment: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(moment)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  return new Date(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
}

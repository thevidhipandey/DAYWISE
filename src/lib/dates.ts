import { format, parse, parseISO } from 'date-fns'

export const toISODate = (date: Date) => format(date, 'yyyy-MM-dd')

/** '09:00:00' -> '9:00 AM' */
export const formatTime = (time: string) => format(parse(time.slice(0, 5), 'HH:mm', new Date()), 'h:mm a')

/** '2026-12-18' -> 'Fri, 18 Dec' */
export const formatDay = (date: string) => format(parseISO(date), 'EEE, d MMM')

/** A moment as it reads on a clock in `timeZone`, held in a plain local Date for date-fns. */
export function wallClock(moment: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(moment)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  return new Date(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
}

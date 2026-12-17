import { useEffect, useState } from 'react'
import { toISODate, wallClock } from '@/lib/dates'
import { useProfile } from './ProfileProvider'

/** The current time in the account's time zone, refreshed each minute so the day rolls over by itself. */
export function useNow() {
  const { profile } = useProfile()
  const timeZone = profile?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const [moment, setMoment] = useState(() => new Date())

  useEffect(() => {
    const tick = () => setMoment(new Date())
    const timer = setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  const now = wallClock(moment, timeZone)
  return { now, today: toISODate(now), timeZone }
}

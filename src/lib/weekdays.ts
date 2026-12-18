export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/** [1, 3, 5] -> 'Mon, Wed, Fri' */
export function describeDays(days: number[]) {
  const key = [...days].sort().join('')
  if (key === '1234567') return 'Every day'
  if (key === '12345') return 'Mon–Fri'
  if (key === '67') return 'Weekends'
  return [...days].sort().map((day) => WEEKDAYS[day - 1].slice(0, 3)).join(', ')
}

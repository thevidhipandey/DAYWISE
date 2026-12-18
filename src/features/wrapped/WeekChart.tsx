import { format, parseISO } from 'date-fns'
import { useMemo, useSyncExternalStore } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DayCount } from './stats'

/** The theme the page is drawn in right now, which changes just after the theme setting does. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}
const drawnTheme = () => document.documentElement.dataset.theme ?? 'light'

/** Recharts draws into SVG attributes, which cannot read CSS variables, so read them for each theme. */
export function useChartColors() {
  const theme = useSyncExternalStore(subscribe, drawnTheme)
  return useMemo(() => {
    const style = getComputedStyle(document.documentElement)
    const read = (name: string) => style.getPropertyValue(name).trim()
    return { task: read('--key-task'), habit: read('--key-habit'), ink: read('--ink'), muted: read('--ink-muted'), line: read('--track'), panel: read('--popover') }
    // The theme is what changes the variables.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme])
}

type Props = { days: DayCount[]; height?: number; compact?: boolean }

/** Tasks finished and habit check-ins for each day of the week. */
export function WeekChart({ days, height = 190, compact }: Props) {
  const colors = useChartColors()
  const data = days.map((day) => ({ ...day, label: format(parseISO(day.date), compact ? 'EEEEE' : 'EEE') }))
  const tick = { fill: colors.muted, fontSize: 11, fontFamily: 'inherit' }
  const total = days.reduce((sum, day) => sum + day.tasks + day.checkIns, 0)
  const summary = days.map((day) => `${format(parseISO(day.date), 'EEEE')}: ${day.tasks} tasks, ${day.checkIns} check-ins`).join('. ')

  return (
    <figure role="img" aria-label={total ? summary : 'Nothing logged this week'} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -24 }} barCategoryGap="28%" accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke={colors.line} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={tick} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={tick} width={48} />
          {!compact && (
            <Tooltip
              cursor={{ fill: colors.line }}
              contentStyle={{ background: colors.panel, border: `1px solid ${colors.line}`, borderRadius: 12, color: colors.ink, fontSize: 12 }}
              labelStyle={{ color: colors.ink }}
              itemStyle={{ color: colors.ink }}
            />
          )}
          <Bar dataKey="tasks" name="Tasks done" stackId="day" fill={colors.task} isAnimationActive={!compact} />
          <Bar dataKey="checkIns" name="Habit check-ins" stackId="day" fill={colors.habit} radius={[6, 6, 0, 0]} isAnimationActive={!compact} />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  )
}

/** Days kept out of days planned, for each habit. */
export function HabitBars({ habits }: { habits: { title: string; done: number; planned: number }[] }) {
  return (
    <ul className="grid gap-3">
      {habits.map((habit) => {
        const width = Math.min(100, (habit.done / Math.max(habit.planned, habit.done, 1)) * 100)
        return (
          <li key={habit.title} className="grid gap-1.5">
            <span className="flex justify-between gap-3 text-[13px]">
              <span className="truncate">{habit.title}</span>
              <span className="shrink-0 text-muted italic">{habit.planned ? `${habit.done} of ${habit.planned}` : `${habit.done} check-ins`}</span>
            </span>
            <span aria-hidden="true" className="h-[5px] overflow-hidden rounded-full bg-track">
              <span className="block h-full rounded-full bg-progress" style={{ width: `${width}%` }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}

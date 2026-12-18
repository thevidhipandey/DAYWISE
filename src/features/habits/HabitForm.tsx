import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, SelectField } from '@/components/ui/Field'
import { FormProblem } from '@/components/ui/FormProblem'
import { TintPicker } from '@/components/ui/TintPicker'
import { WeekdayPicker } from '@/components/ui/WeekdayPicker'
import { useNow } from '@/features/account/useNow'
import { formReader, SAVE_FAILED } from '@/lib/forms'
import { useSaveRow } from '@/lib/rows'
import type { Habit } from '@/lib/types'
import { HABIT_ICONS } from './icons'

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7]
const WEEKDAYS_ONLY = [1, 2, 3, 4, 5]
type Schedule = 'daily' | 'weekdays' | 'chosen' | 'target'

function scheduleOf(habit?: Habit): Schedule {
  if (!habit) return 'daily'
  if (habit.target_per_week) return 'target'
  const days = habit.frequency_days.join()
  return days === EVERY_DAY.join() ? 'daily' : days === WEEKDAYS_ONLY.join() ? 'weekdays' : 'chosen'
}

type Props = {
  habit?: Habit
  defaults?: Partial<Habit>
  onTitleChange?: (title: string) => void
  onDone: () => void
}

export function HabitForm({ habit, defaults, onTitleChange, onDone }: Props) {
  const { today } = useNow()
  const [schedule, setSchedule] = useState(() => scheduleOf(habit))
  const [days, setDays] = useState(habit?.frequency_days ?? EVERY_DAY)
  const [problem, setProblem] = useState<string | null>(null)
  const save = useSaveRow('habits')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = formReader(event.currentTarget)
    if (schedule === 'chosen' && days.length === 0) return setProblem('Choose at least one day.')
    setProblem(null)
    save.mutate(
      {
        id: habit?.id,
        values: {
          title: text('title'),
          description: text('description'),
          icon: text('icon'),
          color: text('color'),
          frequency_days: schedule === 'chosen' ? days : schedule === 'weekdays' ? WEEKDAYS_ONLY : EVERY_DAY,
          target_per_week: schedule === 'target' ? Number(text('target_per_week')) : null,
          scheduled_time: text('scheduled_time'),
          start_date: text('start_date'),
        },
      },
      { onSuccess: onDone, onError: () => setProblem(SAVE_FAILED) },
    )
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field
        label="Title"
        name="title"
        defaultValue={habit?.title ?? defaults?.title}
        onChange={(event) => onTitleChange?.(event.target.value)}
        maxLength={120}
        autoComplete="off"
        autoFocus={!habit}
        required
        pattern=".*\S.*"
      />
      <div className="grid gap-3 min-[360px]:grid-cols-2">
        <SelectField label="How often" value={schedule} onChange={(event) => setSchedule(event.target.value as Schedule)}>
          <option value="daily">Every day</option>
          <option value="weekdays">Monday to Friday</option>
          <option value="chosen">On chosen days</option>
          <option value="target">Some days a week</option>
        </SelectField>
        <Field label="Time (optional)" name="scheduled_time" type="time" defaultValue={habit?.scheduled_time?.slice(0, 5)} />
      </div>
      {schedule === 'chosen' && <WeekdayPicker value={days} onChange={setDays} />}
      {schedule === 'target' && (
        <SelectField
          label="Days a week"
          name="target_per_week"
          defaultValue={habit?.target_per_week ?? 3}
          hint="Any days count. Pick them as the week goes."
        >
          {EVERY_DAY.map((count) => <option key={count} value={count}>{count}</option>)}
        </SelectField>
      )}
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium">Icon</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {Object.entries(HABIT_ICONS).map(([name, Icon]) => (
            <label
              key={name}
              className="relative grid h-10 cursor-pointer place-items-center rounded-control border border-hairline bg-control has-checked:bg-selected has-checked:text-selected-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
            >
              <input
                type="radio"
                name="icon"
                value={name}
                aria-label={name.replace(/-/g, ' ')}
                defaultChecked={name === (habit?.icon ?? 'refresh-cw')}
                className="sr-only"
              />
              <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
            </label>
          ))}
        </div>
      </fieldset>
      <TintPicker defaultValue={habit?.color} />
      <Field label="Starts on" name="start_date" type="date" defaultValue={habit?.start_date ?? today} required />
      <Field label="A note to yourself (optional)" name="description" defaultValue={habit?.description ?? ''} maxLength={300} autoComplete="off" />
      {problem && <FormProblem>{problem}</FormProblem>}
      <Button type="submit" disabled={save.isPending} className="h-11! w-full">
        {save.isPending ? 'Saving' : habit ? 'Save changes' : 'Add habit'}
      </Button>
    </form>
  )
}

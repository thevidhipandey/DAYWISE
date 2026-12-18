import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, SelectField, TextareaField } from '@/components/ui/Field'
import { FormProblem } from '@/components/ui/FormProblem'
import { useNow } from '@/features/account/useNow'
import { SubjectSelect } from '@/features/subjects/SubjectSelect'
import { useOpenTasks, useTask } from '@/features/tasks/queries'
import { formatDay } from '@/lib/dates'
import { formReader, SAVE_FAILED } from '@/lib/forms'
import { useSaveRow } from '@/lib/rows'
import type { CalendarEvent } from '@/lib/types'

type Props = {
  event?: CalendarEvent
  defaults?: Partial<CalendarEvent>
  onTitleChange?: (title: string) => void
  onDone: () => void
}

export function EventForm({ event, defaults, onTitleChange, onDone }: Props) {
  const { today } = useNow()
  const start = { ...defaults, ...event }
  const [problem, setProblem] = useState<string | null>(null)
  const save = useSaveRow('events')

  function submit(submitted: FormEvent<HTMLFormElement>) {
    submitted.preventDefault()
    const text = formReader(submitted.currentTarget)
    const [starts, ends] = [text('start_time'), text('end_time')]
    if (ends && !starts) return setProblem('Choose a start time to go with the end time.')
    if (starts && ends && ends <= starts) return setProblem('Choose an end time later than the start time.')
    setProblem(null)
    save.mutate(
      {
        id: event?.id,
        values: {
          title: text('title'),
          description: text('description'),
          date: text('date'),
          start_time: starts,
          end_time: ends,
          subject_id: text('subject_id'),
          linked_task_id: text('linked_task_id'),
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
        defaultValue={start.title}
        onChange={(change) => onTitleChange?.(change.target.value)}
        maxLength={300}
        autoComplete="off"
        autoFocus={!event}
        required
        pattern=".*\S.*"
      />
      <Field label="Date" name="date" type="date" defaultValue={start.date ?? today} required />
      <div>
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <Field label="Starts" name="start_time" type="time" defaultValue={start.start_time?.slice(0, 5)} />
          <Field label="Ends" name="end_time" type="time" defaultValue={start.end_time?.slice(0, 5)} />
        </div>
        <p className="mt-1.5 text-xs text-muted italic">Leave both times empty for an all-day event.</p>
      </div>
      <SubjectSelect defaultValue={start.subject_id} />
      <LinkedTaskSelect defaultValue={start.linked_task_id ?? null} />
      <TextareaField label="Details (optional)" name="description" rows={2} defaultValue={start.description ?? ''} />
      {problem && <FormProblem>{problem}</FormProblem>}
      <Button type="submit" disabled={save.isPending} className="h-11! w-full">
        {save.isPending ? 'Saving' : event ? 'Save changes' : 'Add event'}
      </Button>
    </form>
  )
}

/** Lets a time block point at the task it is for. A linked task stays in the list after it is finished. */
function LinkedTaskSelect({ defaultValue }: { defaultValue: string | null }) {
  const { data: open } = useOpenTasks()
  const { data: found, isFetched } = useTask(defaultValue)
  const linked = found?.[0]
  if (!open || (defaultValue && !linked && !isFetched)) {
    return defaultValue ? <input type="hidden" name="linked_task_id" value={defaultValue} /> : null
  }
  const options = linked && !open.some((task) => task.id === linked.id) ? [linked, ...open] : open
  if (options.length === 0) return null
  return (
    <SelectField label="For a task (optional)" name="linked_task_id" defaultValue={defaultValue ?? ''}>
      <option value="">None</option>
      {options.map((task) => (
        <option key={task.id} value={task.id}>
          {task.title}{task.due_date && ` (${formatDay(task.due_date)})`}
        </option>
      ))}
    </SelectField>
  )
}

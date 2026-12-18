import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, SelectField, TextareaField } from '@/components/ui/Field'
import { FormProblem } from '@/components/ui/FormProblem'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { WeekdayPicker } from '@/components/ui/WeekdayPicker'
import { SubjectSelect } from '@/features/subjects/SubjectSelect'
import { weekdayOf } from '@/lib/dates'
import { formReader, SAVE_FAILED } from '@/lib/forms'
import type { Priority, Task, TaskType } from '@/lib/types'
import { useSaveTask } from './queries'
import { buildRule, parseRule, type Frequency } from './recurrence'
import type { Scope } from './series'

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
] as const
const SCOPES = [
  { value: 'one', label: 'Only this one' },
  { value: 'future', label: 'This and later' },
] as const

type Props = {
  /** Leave out to add a new task. */
  task?: Task
  /** How the task repeats now, if it does. */
  rule?: string | null
  defaults?: Partial<Task>
  onTitleChange?: (title: string) => void
  onDone: () => void
}

export function TaskForm({ task, rule = null, defaults, onTitleChange, onDone }: Props) {
  const start = { ...defaults, ...task }
  const parsed = rule ? parseRule(rule) : null
  const [priority, setPriority] = useState<Priority>(start.priority ?? 'medium')
  const [dueDate, setDueDate] = useState(start.due_date ?? '')
  const [frequency, setFrequency] = useState<Frequency | ''>(parsed?.frequency ?? '')
  const [days, setDays] = useState(parsed?.days ?? [])
  const [scope, setScope] = useState<Scope>('one')
  const [problem, setProblem] = useState<string | null>(null)
  const save = useSaveTask()

  const nextRule = frequency ? buildRule(frequency, days) : null
  const ruleChanged = nextRule !== rule
  // A new pattern can only apply from here on.
  const effectiveScope = ruleChanged ? 'future' : scope

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = formReader(event.currentTarget)
    if (text('due_time') && !dueDate) return setProblem('Choose a date to go with the time.')
    if (frequency && !dueDate && effectiveScope === 'future') return setProblem('Choose a date for the first one.')
    setProblem(null)
    save.mutate(
      {
        task,
        scope: effectiveScope,
        values: {
          title: text('title')!,
          description: text('description'),
          task_type: text('task_type') as TaskType,
          priority,
          due_date: dueDate || null,
          due_time: text('due_time'),
          subject_id: text('subject_id'),
          category: text('category'),
          recurrence_rule: nextRule,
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
        onChange={(event) => onTitleChange?.(event.target.value)}
        maxLength={300}
        autoComplete="off"
        autoFocus={!task}
        required
        pattern=".*\S.*"
      />
      <div className="grid gap-3 min-[360px]:grid-cols-2">
        <Field label="Due date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        <Field label="Time (optional)" name="due_time" type="time" defaultValue={start.due_time?.slice(0, 5)} />
      </div>
      <SegmentedControl label="Priority" options={PRIORITIES} value={priority} onChange={setPriority} />
      <div className="grid gap-3 min-[360px]:grid-cols-2">
        <SelectField label="Type" name="task_type" defaultValue={start.task_type}>
          <option value="general">General</option>
          <option value="assignment">Assignment</option>
          <option value="exam">Exam</option>
        </SelectField>
        <SelectField
          label="Repeats"
          value={frequency}
          onChange={(event) => {
            const next = event.target.value as Frequency | ''
            setFrequency(next)
            if (next === 'WEEKLY' && days.length === 0 && dueDate) setDays([weekdayOf(dueDate)])
          }}
        >
          <option value="">Never</option>
          <option value="DAILY">Every day</option>
          <option value="WEEKLY">Every week</option>
          <option value="MONTHLY">Every month</option>
        </SelectField>
        <SubjectSelect defaultValue={start.subject_id} />
        <Field label="Category (optional)" name="category" defaultValue={start.category ?? ''} maxLength={60} autoComplete="off" />
      </div>
      {frequency === 'WEEKLY' && <WeekdayPicker value={days} onChange={setDays} />}
      <TextareaField label="Details (optional)" name="description" rows={task ? 3 : 2} defaultValue={start.description ?? ''} />
      {task && rule && (
        <div>
          <SegmentedControl label="Save changes to" options={SCOPES} value={effectiveScope} onChange={setScope} />
          {ruleChanged && <p className="mt-1.5 text-xs text-muted italic">A new pattern starts from this task.</p>}
        </div>
      )}
      {problem && <FormProblem>{problem}</FormProblem>}
      <Button type="submit" disabled={save.isPending} className="h-11! w-full">
        {save.isPending ? 'Saving' : task ? 'Save changes' : 'Add task'}
      </Button>
    </form>
  )
}

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, TextareaField } from '@/components/ui/Field'
import { FormProblem } from '@/components/ui/FormProblem'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useToast } from '@/components/ui/Toast'
import { useNow } from '@/features/account/useNow'
import { EventForm } from '@/features/events/EventForm'
import { HabitForm } from '@/features/habits/HabitForm'
import { TaskForm } from '@/features/tasks/TaskForm'
import { formReader, parseTags, SAVE_FAILED } from '@/lib/forms'
import { useSaveRow } from '@/lib/rows'
import type { CalendarEvent, Task } from '@/lib/types'

export type QuickAddKind = 'task' | 'note' | 'event' | 'habit'
export type QuickAddDefaults = { task?: Partial<Task>; event?: Partial<CalendarEvent> }

const KINDS = [
  { value: 'task', label: 'Task' },
  { value: 'note', label: 'Note' },
  { value: 'event', label: 'Event' },
  { value: 'habit', label: 'Habit' },
] as const
const DONE = { task: 'Task added.', note: 'Note saved.', event: 'Event added.', habit: 'Habit added.' }

type Props = { initialKind: QuickAddKind; defaults: QuickAddDefaults; onClose: () => void }

export function QuickAddDialog({ initialKind, defaults, onClose }: Props) {
  const { today } = useNow()
  const toast = useToast()
  const [kind, setKind] = useState(initialKind)
  const [title, setTitle] = useState('') // kept when switching type

  const shared = {
    onTitleChange: setTitle,
    onDone: () => {
      toast(DONE[kind])
      onClose()
    },
  }
  return (
    <Dialog label="Quick add" onClose={onClose}>
      <div className="grid gap-4 px-5 pt-3 pb-5">
        <SegmentedControl label="What to add" hideLabel options={KINDS} value={kind} onChange={setKind} />
        {kind === 'task' && <TaskForm {...shared} defaults={{ due_date: today, ...defaults.task, title }} />}
        {kind === 'event' && <EventForm {...shared} defaults={{ ...defaults.event, title }} />}
        {kind === 'habit' && <HabitForm {...shared} defaults={{ title }} />}
        {kind === 'note' && <NoteCapture {...shared} title={title} />}
      </div>
    </Dialog>
  )
}

type CaptureProps = { title: string; onTitleChange: (title: string) => void; onDone: () => void }

/** The short way to write something down. The Notes page has the full editor. */
function NoteCapture({ title, onTitleChange, onDone }: CaptureProps) {
  const [problem, setProblem] = useState<string | null>(null)
  const save = useSaveRow('notes')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = formReader(event.currentTarget)
    if (!text('title') && !text('content')) return setProblem('Write a title or a few words first.')
    setProblem(null)
    save.mutate(
      { values: { title: text('title') ?? '', content: text('content') ?? '', tags: parseTags(text('tags')) } },
      { onSuccess: onDone, onError: () => setProblem(SAVE_FAILED) },
    )
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field
        label="Title"
        name="title"
        value={title}
        onChange={(event) => onTitleChange(event.target.value)}
        maxLength={300}
        autoComplete="off"
        autoFocus
      />
      <TextareaField label="Note" name="content" rows={6} />
      <Field label="Tags (optional)" name="tags" hint="Separate tags with commas." autoComplete="off" />
      {problem && <FormProblem>{problem}</FormProblem>}
      <Button type="submit" disabled={save.isPending} className="h-11! w-full">
        {save.isPending ? 'Saving' : 'Add note'}
      </Button>
    </form>
  )
}

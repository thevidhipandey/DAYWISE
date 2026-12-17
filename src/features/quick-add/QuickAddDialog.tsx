import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, SelectField, TextareaField } from '@/components/ui/Field'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useToast } from '@/components/ui/Toast'
import { useNow } from '@/features/account/useNow'
import { useSubjects } from '@/features/subjects/queries'
import { cn } from '@/lib/cn'
import { unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Priority, TaskType } from '@/lib/types'

export type QuickAddKind = 'task' | 'note' | 'event' | 'habit'

const KINDS = [
  { value: 'task', label: 'Task' },
  { value: 'note', label: 'Note' },
  { value: 'event', label: 'Event' },
  { value: 'habit', label: 'Habit' },
] as const
const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
] as const
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const TARGET = {
  task: { table: 'tasks', done: 'Task added.' },
  note: { table: 'notes', done: 'Note saved.' },
  event: { table: 'events', done: 'Event added.' },
  habit: { table: 'habits', done: 'Habit added.' },
} as const

export function QuickAddDialog({ initialKind, onClose }: { initialKind: QuickAddKind; onClose: () => void }) {
  const { today } = useNow()
  const { data: subjects } = useSubjects()
  const client = useQueryClient()
  const toast = useToast()

  const [kind, setKind] = useState(initialKind)
  const [title, setTitle] = useState('') // kept when switching type
  const [priority, setPriority] = useState<Priority>('medium')
  const [days, setDays] = useState([1, 2, 3, 4, 5, 6, 7])
  const [problem, setProblem] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: (row: Record<string, unknown>) => unwrap(supabase.from(TARGET[kind].table).insert(row)),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [TARGET[kind].table] })
      void client.invalidateQueries({ queryKey: ['search'] })
      toast(TARGET[kind].done)
      onClose()
    },
    onError: () => setProblem('That did not save. Your text is still here, so try again.'),
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '').trim() || null
    setProblem(null)

    if (kind === 'task') {
      if (text('due_time') && !text('due_date')) return setProblem('Choose a date to go with the time.')
      return save.mutate({
        title: title.trim(),
        task_type: text('task_type') as TaskType,
        priority,
        due_date: text('due_date'),
        due_time: text('due_time'),
        subject_id: text('subject_id'),
        description: text('description'),
      })
    }
    if (kind === 'note') {
      const tags = (text('tags') ?? '').split(',').map((tag) => tag.trim()).filter(Boolean)
      return save.mutate({ title: title.trim(), content: text('content') ?? '', tags: [...new Set(tags)] })
    }
    if (kind === 'event') {
      const [start, end] = [text('start_time'), text('end_time')]
      if (end && !start) return setProblem('Choose a start time to go with the end time.')
      if (start && end && end <= start) return setProblem('Choose an end time later than the start time.')
      return save.mutate({
        title: title.trim(),
        date: text('date'),
        start_time: start,
        end_time: end,
        subject_id: text('subject_id'),
      })
    }
    if (days.length === 0) return setProblem('Choose at least one day.')
    save.mutate({
      title: title.trim(),
      frequency_days: days,
      scheduled_time: text('scheduled_time'),
      start_date: today,
    })
  }

  const activeSubjects = subjects?.filter((subject) => !subject.is_archived) ?? []
  const subjectField = activeSubjects.length > 0 && (
    <SelectField label="Subject" name="subject_id">
      <option value="">None</option>
      {activeSubjects.map((subject) => (
        <option key={subject.id} value={subject.id}>{subject.name}</option>
      ))}
    </SelectField>
  )

  return (
    <Dialog label="Quick add" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 px-5 pt-3 pb-5">
        <SegmentedControl
          label="What to add"
          hideLabel
          options={KINDS}
          value={kind}
          onChange={(next) => {
            setKind(next)
            setProblem(null)
          }}
        />
        <Field
          label="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={kind === 'habit' ? 120 : 300}
          autoComplete="off"
          autoFocus
          required
          pattern=".*\S.*"
        />

        {kind === 'task' && (
          <>
            <div className="grid gap-3 min-[360px]:grid-cols-2">
              <Field label="Due date" name="due_date" type="date" defaultValue={today} />
              <Field label="Time (optional)" name="due_time" type="time" />
            </div>
            <SegmentedControl label="Priority" options={PRIORITIES} value={priority} onChange={setPriority} />
            <div className={cn('grid gap-3', subjectField && 'min-[360px]:grid-cols-2')}>
              <SelectField label="Type" name="task_type">
                <option value="general">General</option>
                <option value="assignment">Assignment</option>
                <option value="exam">Exam</option>
              </SelectField>
              {subjectField}
            </div>
            <TextareaField label="Details (optional)" name="description" rows={2} />
          </>
        )}

        {kind === 'note' && (
          <>
            <TextareaField label="Note" name="content" rows={6} />
            <Field label="Tags (optional)" name="tags" hint="Separate tags with commas." autoComplete="off" />
          </>
        )}

        {kind === 'event' && (
          <>
            <Field label="Date" name="date" type="date" defaultValue={today} required />
            <div className="grid gap-3 min-[360px]:grid-cols-2">
              <Field label="Starts" name="start_time" type="time" />
              <Field label="Ends" name="end_time" type="time" />
            </div>
            <p className="-mt-2 text-xs text-muted italic">Leave both times empty for an all-day event.</p>
            {subjectField}
          </>
        )}

        {kind === 'habit' && (
          <>
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium">Days</legend>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAYS.map((name, index) => {
                  const day = index + 1
                  const on = days.includes(day)
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={on}
                      aria-label={name}
                      onClick={() => setDays(on ? days.filter((d) => d !== day) : [...days, day].sort())}
                      className={cn(
                        'h-10 rounded-control border border-hairline text-[13px] font-medium',
                        on ? 'bg-selected text-selected-ink' : 'bg-control',
                      )}
                    >
                      {name[0]}
                    </button>
                  )
                })}
              </div>
            </fieldset>
            <Field label="Time (optional)" name="scheduled_time" type="time" />
          </>
        )}

        {problem && (
          <p role="alert" className="rounded-control bg-high px-3.5 py-2.5 text-[13px] text-high-ink">{problem}</p>
        )}
        <Button type="submit" disabled={save.isPending} className="h-11! w-full">
          {save.isPending ? 'Saving' : `Add ${kind}`}
        </Button>
      </form>
    </Dialog>
  )
}

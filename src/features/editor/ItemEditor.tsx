import { useState } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { EventForm } from '@/features/events/EventForm'
import { useEvent } from '@/features/events/queries'
import { useDeleteTask, useRuleOf, useSeriesRoots, useTask, useToggleTask } from '@/features/tasks/queries'
import { describeRule } from '@/features/tasks/recurrence'
import { TaskForm } from '@/features/tasks/TaskForm'
import { useDeleteRow } from '@/lib/rows'
import { EditorAction, ItemNotice } from './ItemNotice'
import { useOpenItem } from './useOpenItem'

/** Edits the task or event named in the address, on whichever page it was opened from. */
export function ItemEditor() {
  const task = useOpenItem('task')
  const event = useOpenItem('event')
  if (task.id) return <TaskEditor key={task.id} id={task.id} onClose={task.close} />
  if (event.id) return <EventEditor key={event.id} id={event.id} onClose={event.close} />
  return null
}

type Props = { id: string; onClose: () => void }

function TaskEditor({ id, onClose }: Props) {
  const query = useTask(id)
  const roots = useSeriesRoots()
  const ruleOf = useRuleOf()
  const toggle = useToggleTask()
  const remove = useDeleteTask()
  const toast = useToast()
  const [confirming, setConfirming] = useState(false)
  const task = query.data?.[0]
  // Editing needs to know whether the task repeats, so wait for that too.
  if (!task || !roots.data) return <ItemNotice label="Edit task" query={task ? roots : query} onClose={onClose} />

  const rule = ruleOf(task)
  const done = task.status === 'done'
  const deleteAs = (scope: 'one' | 'future') => async () => {
    await remove.mutateAsync({ task, scope })
    toast('Task deleted.')
    onClose()
  }
  return (
    <Dialog label="Edit task" onClose={onClose}>
      <div className="px-5 pt-1 pb-5">
        <div className="mb-2 flex flex-wrap items-center gap-x-5 text-xs text-muted">
          <EditorAction
            onClick={() => {
              toggle.mutate({ id, done: !done })
              onClose()
            }}
          >
            {done ? 'Reopen' : 'Mark complete'}
          </EditorAction>
          <EditorAction onClick={() => setConfirming(true)}>Delete</EditorAction>
          {rule && <span className="italic">Repeats: {describeRule(rule)}</span>}
        </div>
        <TaskForm
          task={task}
          rule={rule}
          onDone={() => {
            toast('Task saved.')
            onClose()
          }}
        />
      </div>
      {confirming && (
        <ConfirmDialog
          title="Delete this task?"
          body={
            rule
              ? `“${task.title}” repeats. Delete only this one, or this and every later one? Finished tasks stay. This cannot be undone.`
              : `“${task.title}” will be deleted. This cannot be undone.`
          }
          actions={
            rule
              ? [{ label: 'Only this one', run: deleteAs('one') }, { label: 'This and later', run: deleteAs('future') }]
              : [{ label: 'Delete task', run: deleteAs('one') }]
          }
          onClose={() => setConfirming(false)}
        />
      )}
    </Dialog>
  )
}

function EventEditor({ id, onClose }: Props) {
  const query = useEvent(id)
  const remove = useDeleteRow('events')
  const toast = useToast()
  const [confirming, setConfirming] = useState(false)
  const event = query.data?.[0]
  if (!event) return <ItemNotice label="Edit event" query={query} onClose={onClose} />
  return (
    <Dialog label="Edit event" onClose={onClose}>
      <div className="px-5 pt-1 pb-5">
        <div className="mb-2">
          <EditorAction onClick={() => setConfirming(true)}>Delete</EditorAction>
        </div>
        <EventForm
          event={event}
          onDone={() => {
            toast('Event saved.')
            onClose()
          }}
        />
      </div>
      {confirming && (
        <ConfirmDialog
          title="Delete this event?"
          body={`“${event.title}” will be deleted. This cannot be undone.`}
          actions={[{
            label: 'Delete event',
            run: async () => {
              await remove.mutateAsync(id)
              toast('Event deleted.')
              onClose()
            },
          }]}
          onClose={() => setConfirming(false)}
        />
      )}
    </Dialog>
  )
}

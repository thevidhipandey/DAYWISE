import { useState } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { EditorAction, ItemNotice } from '@/features/editor/ItemNotice'
import { useDeleteRow, useSaveRow } from '@/lib/rows'
import type { Habit } from '@/lib/types'
import { HabitForm } from './HabitForm'
import { isActive, type useHabits } from './queries'

type Props = { id: string; query: ReturnType<typeof useHabits>; onClose: () => void }

export function HabitEditor({ id, query, onClose }: Props) {
  const save = useSaveRow('habits')
  const remove = useDeleteRow('habits')
  const toast = useToast()
  const [confirming, setConfirming] = useState(false)
  const habit = query.data?.find((row) => row.id === id)
  if (!habit) return <ItemNotice label="Edit habit" query={query} onClose={onClose} />

  function set(values: Partial<Habit>, message: string) {
    save.mutate({ id, values }, { onError: () => toast('That change did not save. Check your connection and try again.') })
    toast(message)
    onClose()
  }

  return (
    <Dialog label="Edit habit" onClose={onClose}>
      <div className="px-5 pt-1 pb-5">
        <div className="mb-2 flex flex-wrap gap-x-5">
          {isActive(habit) ? (
            <EditorAction onClick={() => set({ is_paused: true }, 'Habit paused. It will be here when you want it.')}>Pause</EditorAction>
          ) : (
            <EditorAction onClick={() => set({ is_paused: false, is_archived: false }, 'Habit is back.')}>Bring back</EditorAction>
          )}
          {!habit.is_archived && (
            <EditorAction onClick={() => set({ is_archived: true }, 'Habit archived. Its history is kept.')}>Archive</EditorAction>
          )}
          <EditorAction onClick={() => setConfirming(true)}>Delete</EditorAction>
        </div>
        <HabitForm
          habit={habit}
          onDone={() => {
            toast('Habit saved.')
            onClose()
          }}
        />
      </div>
      {confirming && (
        <ConfirmDialog
          title="Delete this habit?"
          body={`“${habit.title}” and every check-in will be deleted. This cannot be undone. Archive it instead to keep the history.`}
          actions={[{
            label: 'Delete habit',
            run: async () => {
              await remove.mutateAsync(id)
              toast('Habit deleted.')
              onClose()
            },
          }]}
          onClose={() => setConfirming(false)}
        />
      )}
    </Dialog>
  )
}

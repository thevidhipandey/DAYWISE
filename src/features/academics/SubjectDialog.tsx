import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { Field } from '@/components/ui/Field'
import { FormProblem } from '@/components/ui/FormProblem'
import { TintPicker } from '@/components/ui/TintPicker'
import { useToast } from '@/components/ui/Toast'
import { EditorAction } from '@/features/editor/ItemNotice'
import { formReader, SAVE_FAILED } from '@/lib/forms'
import { useDeleteRow, useSaveRow } from '@/lib/rows'
import type { Subject } from '@/lib/types'

type Props = { subject?: Subject; onSaved?: (id: string) => void; onClose: () => void }

export function SubjectDialog({ subject, onSaved, onClose }: Props) {
  const save = useSaveRow('subjects')
  const remove = useDeleteRow('subjects')
  const toast = useToast()
  const [problem, setProblem] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = formReader(event.currentTarget)
    setProblem(null)
    save.mutate(
      {
        id: subject?.id,
        values: { name: text('name'), code: text('code'), color: text('color'), description: text('description') },
      },
      {
        onSuccess: ({ id }) => {
          toast(subject ? 'Subject saved.' : 'Subject added.')
          onSaved?.(id)
          onClose()
        },
        onError: () => setProblem(SAVE_FAILED),
      },
    )
  }

  function archive(is_archived: boolean) {
    save.mutate(
      { id: subject!.id, values: { is_archived } },
      {
        onSuccess: () => {
          toast(is_archived ? 'Subject archived. Its work is kept.' : 'Subject restored.')
          onClose()
        },
        onError: () => setProblem(SAVE_FAILED),
      },
    )
  }

  return (
    <Dialog label={subject ? 'Edit subject' : 'New subject'} onClose={onClose} className="max-w-[460px]">
      <form onSubmit={submit} className="grid gap-4 px-5 pt-1 pb-5">
        {subject && (
          <div className="-mb-2 flex gap-5">
            <EditorAction onClick={() => archive(!subject.is_archived)}>{subject.is_archived ? 'Restore' : 'Archive'}</EditorAction>
            <EditorAction onClick={() => setConfirming(true)}>Delete</EditorAction>
          </div>
        )}
        <Field label="Name" name="name" defaultValue={subject?.name} maxLength={120} autoComplete="off" autoFocus={!subject} required pattern=".*\S.*" />
        <Field label="Code (optional)" name="code" defaultValue={subject?.code ?? ''} maxLength={30} autoComplete="off" />
        <TintPicker defaultValue={subject?.color} />
        <Field label="Description (optional)" name="description" defaultValue={subject?.description ?? ''} maxLength={300} autoComplete="off" />
        {problem && <FormProblem>{problem}</FormProblem>}
        <Button type="submit" disabled={save.isPending} className="h-11! w-full">
          {save.isPending ? 'Saving' : subject ? 'Save changes' : 'Add subject'}
        </Button>
      </form>
      {confirming && subject && (
        <ConfirmDialog
          title="Delete this subject?"
          body={`“${subject.name}” and its syllabus will be deleted. Its assignments and exams stay in Tasks, without a subject. This cannot be undone.`}
          actions={[{
            label: 'Delete subject',
            run: async () => {
              await remove.mutateAsync(subject.id)
              toast('Subject deleted.')
              onClose()
            },
          }]}
          onClose={() => setConfirming(false)}
        />
      )}
    </Dialog>
  )
}

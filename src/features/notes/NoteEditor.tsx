import { lazy, Suspense, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { Field, TextareaField } from '@/components/ui/Field'
import { FormProblem } from '@/components/ui/FormProblem'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useToast } from '@/components/ui/Toast'
import { EditorAction } from '@/features/editor/ItemNotice'
import { parseTags, SAVE_FAILED } from '@/lib/forms'
import { useDeleteRow, useSaveRow } from '@/lib/rows'
import type { Note } from '@/lib/types'
import { FormatBar } from './FormatBar'
import { useConvertNote } from './queries'

const Markdown = lazy(() => import('./Markdown')) // only loaded to read a note
const MODES = [
  { value: 'read', label: 'Read' },
  { value: 'write', label: 'Write' },
] as const

/** Opens a note to read, or a blank one to write. */
export function NoteEditor({ note, onClose }: { note?: Note; onClose: () => void }) {
  const saved = {
    title: note?.title ?? '',
    content: note?.content ?? '',
    tags: note?.tags.join(', ') ?? '',
    category: note?.category ?? '',
  }
  const [draft, setDraft] = useState(saved)
  const [mode, setMode] = useState<'read' | 'write'>(note?.content ? 'read' : 'write')
  const [problem, setProblem] = useState<string | null>(null)
  const [asking, setAsking] = useState<'delete' | 'unsaved' | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const save = useSaveRow('notes')
  const remove = useDeleteRow('notes')
  const convert = useConvertNote()
  const toast = useToast()
  const navigate = useNavigate()

  const changed = JSON.stringify(draft) !== JSON.stringify(saved)
  const change = (next: Partial<typeof draft>) => setDraft({ ...draft, ...next })
  const values = {
    title: draft.title.trim(),
    content: draft.content,
    tags: parseTags(draft.tags),
    category: draft.category.trim() || null,
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    if (!values.title && !values.content.trim()) return setProblem('Write a title or a few words first.')
    setProblem(null)
    try {
      await save.mutateAsync({ id: note?.id, values })
      toast('Note saved.')
      onClose()
    } catch {
      setProblem(SAVE_FAILED)
    }
  }

  function set(next: Partial<Note>, message: string) {
    if (!note) return
    save.mutate(
      { id: note.id, values: { ...values, ...next } },
      {
        onSuccess: () => {
          toast(message)
          onClose()
        },
        onError: () => setProblem(SAVE_FAILED),
      },
    )
  }

  function toTask() {
    if (!note) return
    convert.mutate(
      { id: note.id, ...values },
      {
        onSuccess: (taskId) => {
          onClose()
          toast('Added to Tasks. The note is in Archived.', { label: 'Open task', onClick: () => navigate(`/tasks?task=${taskId}`) })
        },
        onError: () => setProblem(SAVE_FAILED),
      },
    )
  }

  return (
    <Dialog label={note ? 'Note' : 'New note'} onClose={() => (changed ? setAsking('unsaved') : onClose())} className="max-w-[720px]">
      <form onSubmit={submit} className="grid gap-4 px-5 pt-1 pb-5">
        {note && (
          <div className="-mb-2 flex flex-wrap gap-x-5">
            <EditorAction onClick={toTask}>Convert to task</EditorAction>
            <EditorAction
              onClick={() =>
                note.is_archived
                  ? set({ is_archived: false }, 'Note restored.')
                  : set({ is_archived: true, is_pinned: false }, 'Note archived.')
              }
            >
              {note.is_archived ? 'Restore' : 'Archive'}
            </EditorAction>
            <EditorAction onClick={() => setAsking('delete')}>Delete</EditorAction>
          </div>
        )}
        <Field
          label="Title"
          value={draft.title}
          onChange={(event) => change({ title: event.target.value })}
          maxLength={300}
          autoComplete="off"
          autoFocus={!note}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="w-[170px]">
            <SegmentedControl label="Mode" hideLabel options={MODES} value={mode} onChange={setMode} />
          </div>
          {mode === 'write' && <FormatBar field={area} onChange={(content) => change({ content })} />}
        </div>
        {mode === 'write' ? (
          <TextareaField
            ref={area}
            label="Note"
            rows={12}
            value={draft.content}
            onChange={(event) => change({ content: event.target.value })}
            hint="Markdown works here, and web addresses become links."
          />
        ) : (
          <div className="min-h-[200px] rounded-control border border-hairline px-4 py-3 text-[15px]">
            {draft.content.trim() ? (
              <Suspense fallback={<p role="status" className="text-muted italic">Loading</p>}>
                <Markdown>{draft.content}</Markdown>
              </Suspense>
            ) : (
              <p className="text-muted italic">Nothing written yet.</p>
            )}
          </div>
        )}
        <div className="grid gap-3 min-[480px]:grid-cols-2">
          <Field
            label="Tags (optional)"
            value={draft.tags}
            onChange={(event) => change({ tags: event.target.value })}
            hint="Separate tags with commas."
            autoComplete="off"
          />
          <Field
            label="Category (optional)"
            value={draft.category}
            onChange={(event) => change({ category: event.target.value })}
            maxLength={60}
            autoComplete="off"
          />
        </div>
        {problem && <FormProblem>{problem}</FormProblem>}
        <Button type="submit" disabled={save.isPending || convert.isPending || (Boolean(note) && !changed)} className="h-11! w-full">
          {save.isPending ? 'Saving' : 'Save note'}
        </Button>
      </form>
      {asking === 'unsaved' && (
        <ConfirmDialog
          title="Save your changes?"
          body="This note has changes that are not saved yet."
          cancel="Keep writing"
          actions={[{ label: 'Discard', run: onClose }, { label: 'Save note', run: () => submit() }]}
          onClose={() => setAsking(null)}
        />
      )}
      {asking === 'delete' && note && (
        <ConfirmDialog
          title="Delete this note?"
          body={`“${note.title || 'Untitled'}” will be deleted. This cannot be undone.`}
          actions={[{
            label: 'Delete note',
            run: async () => {
              await remove.mutateAsync(note.id)
              toast('Note deleted.')
              onClose()
            },
          }]}
          onClose={() => setAsking(null)}
        />
      )}
    </Dialog>
  )
}

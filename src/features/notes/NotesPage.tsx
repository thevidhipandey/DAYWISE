import { format } from 'date-fns'
import { Archive, ListTodo, Pin } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { HeaderAction } from '@/components/layout/HeaderAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { Chips } from '@/components/ui/Chips'
import { useToast } from '@/components/ui/Toast'
import { useNow } from '@/features/account/useNow'
import { ItemNotice } from '@/features/editor/ItemNotice'
import { useOpenItem } from '@/features/editor/useOpenItem'
import { CardEmpty, CardError, CardSkeleton } from '@/features/home/Card'
import { cn } from '@/lib/cn'
import { wallClock } from '@/lib/dates'
import { useSaveRow } from '@/lib/rows'
import type { Note } from '@/lib/types'
import { NoteEditor } from './NoteEditor'
import { useConvertNote, useNotes } from './queries'
import { toPlainText } from './text'

const VIEWS = [
  { value: 'all', label: 'All notes' },
  { value: 'pinned', label: 'Pinned' },
  { value: 'archived', label: 'Archived', icon: Archive },
] as const
type View = (typeof VIEWS)[number]['value']
const EMPTY: Record<View, string> = {
  all: 'Nothing here yet. Write the first thing on your mind.',
  pinned: 'Pin a note to keep it close.',
  archived: 'Archived notes rest here.',
}
const NEW = 'new'
const control = 'h-[34px] min-w-0 rounded-[10px] border border-edge bg-control px-3 text-base lg:text-[13px]'

export function NotesPage() {
  const notes = useNotes()
  const editor = useOpenItem('note')
  const [view, setView] = useState<View>('all')
  const [text, setText] = useState('')
  const [label, setLabel] = useState('') // '#tag' or a category

  const all = notes.data ?? []
  const tags = [...new Set(all.flatMap((note) => note.tags))].sort()
  const categories = [...new Set(all.flatMap((note) => note.category ?? []))].sort()
  const query = text.trim().toLowerCase()
  const shown = all.filter(
    (note) =>
      (view === 'archived' ? note.is_archived : !note.is_archived) &&
      (view !== 'pinned' || note.is_pinned) &&
      (!label || note.category === label || note.tags.some((tag) => `#${tag}` === label)) &&
      (!query || [note.title, note.content, note.category, ...note.tags].join('\n').toLowerCase().includes(query)),
  )
  const open = all.find((note) => note.id === editor.id)

  return (
    <>
      <PageHeader
        eyebrow="The notebook"
        title="Notes"
        subtitle="A place to put a thought before it slips away."
        action={<HeaderAction onClick={() => editor.open(NEW)}>New note</HeaderAction>}
      />
      <div className="mb-[22px] flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Chips label="Show" options={VIEWS} value={view} onChange={setView} />
        {all.length > 0 && (
          <div className="flex gap-[7px]">
            <input
              type="search"
              aria-label="Search notes"
              placeholder="Search notes"
              value={text}
              onChange={(event) => setText(event.target.value)}
              className={cn(control, 'flex-1 placeholder:text-muted lg:w-[200px]')}
            />
            {tags.length + categories.length > 0 && (
              <select
                aria-label="Tag or category"
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                className={cn(control, 'max-w-[45%] [&_*]:bg-popover')}
              >
                <option value="">All topics</option>
                {categories.length > 0 && (
                  <optgroup label="Categories">
                    {categories.map((name) => <option key={name} value={name}>{name}</option>)}
                  </optgroup>
                )}
                {tags.length > 0 && (
                  <optgroup label="Tags">
                    {tags.map((tag) => <option key={tag} value={`#${tag}`}>#{tag}</option>)}
                  </optgroup>
                )}
              </select>
            )}
          </div>
        )}
      </div>

      {!notes.data && (
        <section aria-label="Notes" className="glass px-4 lg:px-[23px]">
          {notes.isError ? <CardError onRetry={notes.refetch} /> : <CardSkeleton rows={4} height="h-[68px]" />}
        </section>
      )}
      {notes.data && shown.length === 0 && (
        <section aria-label="Notes" className="glass px-4 pb-3 lg:px-[23px]">
          {query || label ? (
            <CardEmpty
              action="Clear search"
              onAction={() => {
                setText('')
                setLabel('')
              }}
            >
              No notes match that.
            </CardEmpty>
          ) : (
            <CardEmpty action={view === 'all' ? 'Write a note' : undefined} onAction={() => editor.open(NEW)}>{EMPTY[view]}</CardEmpty>
          )}
        </section>
      )}
      {shown.length > 0 && (
        <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:gap-4 xl:grid-cols-3">
          {shown.map((note) => <NoteCard key={note.id} note={note} onOpen={() => editor.open(note.id)} />)}
        </ul>
      )}

      {editor.id === NEW && <NoteEditor key={NEW} onClose={editor.close} />}
      {editor.id && editor.id !== NEW &&
        (open ? (
          <NoteEditor key={open.id} note={open} onClose={editor.close} />
        ) : (
          <ItemNotice label="Note" query={notes} onClose={editor.close} />
        ))}
    </>
  )
}

function NoteCard({ note, onOpen }: { note: Note; onOpen: () => void }) {
  const { timeZone } = useNow()
  const save = useSaveRow('notes')
  const convert = useConvertNote()
  const toast = useToast()
  const navigate = useNavigate()
  const title = note.title || 'Untitled'
  const failed = () => toast('That change did not save. Check your connection and try again.')
  const labels = [note.category, ...note.tags.map((tag) => `#${tag}`)].filter(Boolean).join(' ')

  return (
    <li className="glass relative flex flex-col px-4 pt-[18px] pb-3 lg:min-h-[174px] lg:px-[23px] lg:pt-[23px] lg:pb-4">
      <div className="flex items-center gap-3">
        <h2 className="min-w-0 flex-1 text-[17px] leading-[1.3] tracking-[-0.015em] lg:text-[21px]">
          {/* The whole card opens the note. The buttons sit above this. */}
          <button type="button" onClick={onOpen} className="block w-full truncate text-left after:absolute after:inset-0 after:rounded-card">
            {title}
          </button>
        </h2>
        {!note.is_archived && (
          <button
            type="button"
            aria-pressed={note.is_pinned}
            aria-label={`Pin ${title}`}
            disabled={save.isPending}
            onClick={() => save.mutate({ id: note.id, values: { is_pinned: !note.is_pinned } }, { onError: failed })}
            className={cn('relative grid size-8 shrink-0 place-items-center rounded-[10px] border border-edge', note.is_pinned ? 'bg-soft-strong' : 'bg-control')}
          >
            <Pin size={15} strokeWidth={1.5} />
          </button>
        )}
      </div>
      <p className="mt-2 mb-2 line-clamp-3 text-[13.5px] leading-[1.4] whitespace-pre-line lg:text-[15px]">{toPlainText(note.content)}</p>
      <div className="mt-auto flex min-h-8 items-center gap-2 text-[11.5px] text-muted">
        <span className="shrink-0 italic">Edited {format(wallClock(new Date(note.updated_at), timeZone), 'd MMM')}</span>
        <span className="min-w-0 flex-1 truncate italic">{labels && `· ${labels}`}</span>
        {note.is_pinned && <span className="eyebrow">Pinned</span>}
        {!note.is_archived && (
          <button
            type="button"
            title="Convert to task"
            aria-label={`Convert ${title} to a task`}
            disabled={convert.isPending}
            onClick={() =>
              convert.mutate(note, {
                onSuccess: (taskId) =>
                  toast('Added to Tasks. The note is in Archived.', { label: 'Open task', onClick: () => navigate(`/tasks?task=${taskId}`) }),
                onError: failed,
              })
            }
            className="relative -mr-2 grid size-8 shrink-0 place-items-center rounded-[10px] hover:bg-control hover:text-ink"
          >
            <ListTodo size={15} strokeWidth={1.5} />
          </button>
        )}
      </div>
    </li>
  )
}

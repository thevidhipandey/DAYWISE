import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { CardEmpty, CardError, CardSkeleton } from '@/features/home/Card'
import { useTopics } from '@/features/subjects/queries'
import { cn } from '@/lib/cn'
import { unwrap } from '@/lib/query'
import { useDeleteRow, useSaveRow } from '@/lib/rows'
import { supabase } from '@/lib/supabase'
import type { Subject, Topic } from '@/lib/types'

const FAILED = 'That change did not save. Check your connection and try again.'
const input = 'h-11 min-w-0 flex-1 rounded-control border border-hairline bg-control px-3.5 text-base placeholder:text-muted lg:text-sm'

/** Ticks a topic at once, and unticks it again if saving fails. */
function useToggleTopic() {
  const client = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      unwrap(supabase.from('syllabus_topics').update({ is_completed: done }).eq('id', id).select('id').single()),
    onMutate: async ({ id, done }) => {
      await client.cancelQueries({ queryKey: ['topics'] })
      const before = client.getQueryData<Topic[]>(['topics'])
      client.setQueryData<Topic[]>(['topics'], (topics) =>
        topics?.map((topic) => (topic.id === id ? { ...topic, is_completed: done } : topic)),
      )
      return { before }
    },
    onError: (_error, _change, context) => {
      client.setQueryData(['topics'], context?.before)
      toast(FAILED)
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['topics'] }),
  })
}

type Props = { subjects: Subject[]; selected?: Subject; onSelect: (id: string) => void }

/** Every subject's progress, or one subject's topics when it is selected. */
export function Syllabus({ subjects, selected, onSelect }: Props) {
  const topics = useTopics()
  const of = (id: string) => topics.data?.filter((topic) => topic.subject_id === id) ?? []
  return (
    <section aria-label="Syllabus" className="glass px-4 pt-[19px] pb-2 lg:px-[23px] lg:pt-[26px] lg:pb-3">
      <h2 className="mb-3.5 text-[20px] leading-[1.2] tracking-[-0.015em] lg:text-[26px]">Syllabus</h2>
      {!topics.data && (topics.isError ? <CardError onRetry={topics.refetch} /> : <CardSkeleton rows={3} height="h-[58px]" />)}
      {topics.data && selected && <TopicList key={selected.id} subject={selected} topics={of(selected.id)} />}
      {topics.data && !selected && (
        <ul>
          {subjects.map((subject) => (
            <li key={subject.id} className="border-t border-hairline">
              <button
                type="button"
                onClick={() => onSelect(subject.id)}
                className="grid w-full items-center gap-x-6 gap-y-2 py-4 text-left hover:opacity-75 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"
              >
                <span className="truncate text-[15px]">{subject.name}</span>
                <TopicProgress topics={of(subject.id)} name={subject.name} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function TopicProgress({ topics, name }: { topics: Topic[]; name: string }) {
  const done = topics.filter((topic) => topic.is_completed).length
  return (
    <span className="flex items-center gap-3">
      <span
        role="progressbar"
        aria-label={`${name} syllabus`}
        aria-valuemin={0}
        aria-valuemax={Math.max(topics.length, 1)}
        aria-valuenow={done}
        className="h-[5px] flex-1 overflow-hidden rounded-full bg-track"
      >
        <span
          className="block h-full rounded-full bg-progress transition-[width] duration-300"
          style={{ width: topics.length ? `${(done / topics.length) * 100}%` : 0 }}
        />
      </span>
      <span className="w-[92px] shrink-0 text-right text-xs text-muted italic">
        {topics.length ? `${done} of ${topics.length} topics` : 'No topics yet'}
      </span>
    </span>
  )
}

function TopicList({ subject, topics }: { subject: Subject; topics: Topic[] }) {
  const [title, setTitle] = useState('')
  const save = useSaveRow('syllabus_topics')
  const toast = useToast()

  function add(event: FormEvent) {
    event.preventDefault()
    const sort_order = Math.max(0, ...topics.map((topic) => topic.sort_order)) + 1
    save.mutate(
      { values: { subject_id: subject.id, title: title.trim(), sort_order } },
      { onSuccess: () => setTitle(''), onError: () => toast(FAILED) },
    )
  }

  return (
    <>
      <div className="pb-4"><TopicProgress topics={topics} name={subject.name} /></div>
      {topics.length === 0 && <CardEmpty>Add the topics you need to cover, then tick them off as you go.</CardEmpty>}
      <ul>{topics.map((topic) => <TopicRow key={topic.id} topic={topic} />)}</ul>
      <form onSubmit={add} className="flex gap-2 border-t border-hairline py-3">
        <input
          aria-label={`New topic in ${subject.name}`}
          placeholder="Add a topic"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={300}
          autoComplete="off"
          required
          pattern=".*\S.*"
          className={input}
        />
        <Button type="submit" disabled={save.isPending} className="h-11!">Add topic</Button>
      </form>
    </>
  )
}

function TopicRow({ topic }: { topic: Topic }) {
  const toggle = useToggleTopic()
  const save = useSaveRow('syllabus_topics')
  const remove = useDeleteRow('syllabus_topics')
  const toast = useToast()
  const [title, setTitle] = useState<string | null>(null) // set while renaming
  const [confirming, setConfirming] = useState(false)
  const icon = 'grid size-10 shrink-0 place-items-center rounded-control text-muted hover:bg-control hover:text-ink'

  function rename(event: FormEvent) {
    event.preventDefault()
    save.mutate(
      { id: topic.id, values: { title: title!.trim() } },
      { onSuccess: () => setTitle(null), onError: () => toast(FAILED) },
    )
  }

  if (title !== null) {
    return (
      <li className="border-t border-hairline py-2">
        <form onSubmit={rename} className="flex gap-2">
          <input
            autoFocus
            aria-label="Topic name"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setTitle(null)}
            maxLength={300}
            required
            pattern=".*\S.*"
            className={input}
          />
          <Button type="submit" disabled={save.isPending} className="h-11!">Save</Button>
        </form>
      </li>
    )
  }
  return (
    <li className="flex min-h-[52px] items-center border-t border-hairline">
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-3">
        <Checkbox
          checked={topic.is_completed}
          onChange={(event) => toggle.mutate({ id: topic.id, done: event.target.checked })}
        />
        <span className={cn('min-w-0 text-sm break-words', topic.is_completed && 'text-muted line-through')}>{topic.title}</span>
      </label>
      <button type="button" aria-label={`Rename ${topic.title}`} title="Rename" onClick={() => setTitle(topic.title)} className={icon}>
        <Pencil size={15} strokeWidth={1.5} />
      </button>
      <button type="button" aria-label={`Delete ${topic.title}`} title="Delete" onClick={() => setConfirming(true)} className={cn(icon, '-mr-2')}>
        <Trash2 size={15} strokeWidth={1.5} />
      </button>
      {confirming && (
        <ConfirmDialog
          title="Delete this topic?"
          body={`“${topic.title}” will be deleted. This cannot be undone.`}
          actions={[{ label: 'Delete topic', run: () => remove.mutateAsync(topic.id) }]}
          onClose={() => setConfirming(false)}
        />
      )}
    </li>
  )
}

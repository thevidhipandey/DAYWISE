import { BookOpen } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { HeaderAction } from '@/components/layout/HeaderAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { Chips } from '@/components/ui/Chips'
import { CardEmpty, CardError, CardSkeleton } from '@/features/home/Card'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { useSubjects } from '@/features/subjects/queries'
import { useAcademicTasks } from '@/features/tasks/queries'
import { cn } from '@/lib/cn'
import { plural } from '@/lib/plural'
import { tintOf } from '@/lib/tints'
import type { Subject, TaskType } from '@/lib/types'
import { Deadlines } from './Deadlines'
import { SubjectDialog } from './SubjectDialog'
import { Syllabus } from './Syllabus'

const link = 'shrink-0 py-2 text-[13px] font-medium underline underline-offset-4'

export function AcademicsPage() {
  const quickAdd = useQuickAdd()
  const subjects = useSubjects()
  const tasks = useAcademicTasks()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState<Subject | 'new' | null>(null)

  const all = subjects.data ?? []
  const active = all.filter((subject) => !subject.is_archived)
  const archived = all.filter((subject) => subject.is_archived)
  const selected = all.find((subject) => subject.id === params.get('subject'))
  // An archived subject found through search still gets its card while it is open.
  const listed = selected?.is_archived ? [...active, selected] : active
  const select = (id: string) => setParams(id ? { subject: id } : {}, { replace: true, preventScrollReset: true })

  const openItems = tasks.data?.filter((task) => task.status === 'todo') ?? []
  const options = [
    { value: '', label: 'All subjects', tint: undefined, count: openItems.length },
    ...listed.map((subject) => ({
      value: subject.id,
      label: subject.name,
      tint: tintOf(subject.color),
      count: openItems.filter((task) => task.subject_id === subject.id).length,
    })),
  ]
  const add = (task_type: TaskType = 'assignment') =>
    quickAdd('task', { task: { task_type, subject_id: selected?.id ?? null } })

  return (
    <>
      <PageHeader
        eyebrow="The study desk"
        title="Academics"
        subtitle="Assignments and exams, organized by subject."
        action={<HeaderAction onClick={() => add()}>Add assignment</HeaderAction>}
      />

      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-[18px] leading-[1.2] tracking-[-0.015em] lg:text-2xl lg:leading-[1.2]">Subjects</h2>
        <div className="flex gap-5">
          {selected && <button type="button" onClick={() => setEditing(selected)} className={link}>Edit subject</button>}
          <button type="button" onClick={() => setEditing('new')} className={link}>Add subject</button>
        </div>
      </div>

      {!subjects.data && (
        <section aria-label="Subjects" className="glass px-4 lg:px-[23px]">
          {subjects.isError ? <CardError onRetry={subjects.refetch} /> : <CardSkeleton rows={1} height="h-[97px]" />}
        </section>
      )}
      {subjects.data && listed.length === 0 && (
        <section aria-label="Subjects" className="glass px-4 pb-3 lg:px-[23px]">
          <CardEmpty action="Add a subject" onAction={() => setEditing('new')}>Start with one subject you are studying.</CardEmpty>
        </section>
      )}
      {listed.length > 0 && (
        <>
          <div className="lg:hidden">
            <Chips label="Subject" options={options} value={selected?.id ?? ''} onChange={select} />
          </div>
          <div role="group" aria-label="Subjects" className="hidden grid-cols-3 gap-[15px] lg:grid">
            {options.map(({ value, label, tint, count }) => {
              const on = value === (selected?.id ?? '')
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => select(value)}
                  className={cn('glass flex h-[99px] items-center gap-3.5 px-[23px] text-left hover:opacity-85', on && 'bg-soft!')}
                >
                  <span className={cn('grid size-8 shrink-0 place-items-center rounded-[10px]', on ? 'bg-soft-strong' : 'bg-control')} style={{ background: tint }}>
                    <BookOpen size={17} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-lg leading-[1.3] tracking-[-0.01em]">{label}</span>
                    <span className="mt-0.5 block text-xs text-muted italic">{tasks.data ? plural(count, 'open item') : ' '}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}
      {selected && (selected.code || selected.description) && (
        <p className="mt-3 text-[13px] text-muted italic">{[selected.code, selected.description].filter(Boolean).join(' · ')}</p>
      )}

      <div className="mt-[22px] grid grid-cols-1 gap-3.5 lg:mt-6 lg:gap-4">
        <Deadlines query={tasks} subjectId={selected?.id ?? null} onAdd={add} />
        {listed.length > 0 && <Syllabus subjects={active} selected={selected} onSelect={select} />}
        {archived.length > 0 && (
          <details className="glass px-4 lg:px-[23px]">
            <summary className="cursor-pointer py-4 text-[15px]">Archived subjects ({archived.length})</summary>
            <ul className="pb-2">
              {archived.map((subject) => (
                <li key={subject.id} className="flex min-h-[52px] items-center justify-between gap-3 border-t border-hairline">
                  <span className="min-w-0 truncate text-sm">{subject.name}</span>
                  <button type="button" aria-label={`Edit ${subject.name}`} onClick={() => setEditing(subject)} className={link}>Edit</button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {editing && (
        <SubjectDialog
          subject={editing === 'new' ? undefined : editing}
          onSaved={editing === 'new' ? select : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

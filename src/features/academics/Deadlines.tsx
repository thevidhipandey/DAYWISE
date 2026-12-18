import { BookOpen, SquareCheck } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Chips } from '@/components/ui/Chips'
import { PriorityPill } from '@/components/ui/PriorityPill'
import { useNow } from '@/features/account/useNow'
import { useOpenItem } from '@/features/editor/useOpenItem'
import { CardEmpty, CardError, CardSkeleton } from '@/features/home/Card'
import { TYPE_LABEL, useSubjects } from '@/features/subjects/queries'
import { useAcademicTasks } from '@/features/tasks/queries'
import { cn } from '@/lib/cn'
import { formatDay, formatTime } from '@/lib/dates'
import type { Task, TaskType } from '@/lib/types'

const TYPES = [
  { value: 'all', label: 'All items' },
  { value: 'assignment', label: 'Assignments' },
  { value: 'exam', label: 'Exams' },
] as const
const COLUMNS = 'lg:grid lg:grid-cols-[minmax(0,1fr)_114px_158px_76px] lg:gap-x-[15px]'

type Props = { query: ReturnType<typeof useAcademicTasks>; subjectId: string | null; onAdd: (type?: TaskType) => void }

/** Assignments and exams. These are ordinary tasks, so Tasks, Planner and Home show the same rows. */
export function Deadlines({ query, subjectId, onAdd }: Props) {
  const [type, setType] = useState<(typeof TYPES)[number]['value']>('all')
  const [showDone, setShowDone] = useState(false)
  const items = query.data?.filter((task) => (type === 'all' || task.task_type === type) && (!subjectId || task.subject_id === subjectId)) ?? []
  const open = items.filter((task) => task.status === 'todo')
  const done = items.filter((task) => task.status === 'done').reverse()

  return (
    <section aria-label="Deadlines" className="glass px-4 pt-[19px] pb-2 lg:px-[23px] lg:pt-[24px] lg:pb-3">
      <div className="mb-3.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-[20px] leading-[1.2] tracking-[-0.015em] lg:text-[26px]">Deadlines</h2>
        <Chips label="Type" options={TYPES} value={type} onChange={setType} />
      </div>
      {!query.data && (query.isError ? <CardError onRetry={query.refetch} /> : <CardSkeleton rows={4} height="h-[79px]" />)}
      {query.data && open.length === 0 && (
        <CardEmpty action={type === 'exam' ? 'Add an exam' : 'Add an assignment'} onAction={() => onAdd(type === 'exam' ? 'exam' : 'assignment')}>
          Nothing due. Add one when it is set.
        </CardEmpty>
      )}
      {open.length > 0 && (
        <>
          <div aria-hidden="true" className={cn('eyebrow hidden pb-3.5', COLUMNS)}>
            <span>Item</span><span>Type</span><span>Due</span><span>Priority</span>
          </div>
          <ul>{open.map((task) => <DeadlineRow key={task.id} task={task} />)}</ul>
        </>
      )}
      {done.length > 0 && (
        <div className="border-t border-hairline py-2">
          <button type="button" aria-expanded={showDone} onClick={() => setShowDone(!showDone)} className="py-2 text-[13px] font-medium underline underline-offset-4">
            {showDone ? 'Hide completed' : `Show completed (${done.length})`}
          </button>
          {showDone && <ul>{done.map((task) => <DeadlineRow key={task.id} task={task} />)}</ul>}
        </div>
      )}
    </section>
  )
}

function DeadlineRow({ task }: { task: Task }) {
  const { today } = useNow()
  const { data: subjects } = useSubjects()
  const { open } = useOpenItem('task')
  const subject = subjects?.find((row) => row.id === task.subject_id)?.name
  const type = TYPE_LABEL[task.task_type]
  const Icon = task.task_type === 'exam' ? SquareCheck : BookOpen
  const done = task.status === 'done'
  const day = !task.due_date ? 'No date' : task.due_date === today ? 'Today' : formatDay(task.due_date)
  const due = [
    day,
    task.due_time && formatTime(task.due_time),
    !done && task.due_date && task.due_date < today && 'overdue',
  ].filter(Boolean).join(' · ')
  const small = (children: ReactNode) => <span className="block truncate text-xs leading-[1.5] text-muted italic">{children}</span>

  return (
    <li className="border-t border-hairline">
      <button type="button" onClick={() => open(task.id)} className={cn('flex min-h-[79px] w-full items-center text-left hover:opacity-75', COLUMNS)}>
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className="hidden size-8 shrink-0 place-items-center rounded-[10px] bg-control lg:grid">
            <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className={cn('block truncate text-sm leading-[1.4] lg:text-base lg:leading-[1.4]', done && 'text-muted line-through')}>{task.title}</span>
            <span className="hidden lg:block">{small(subject)}</span>
            <span className="lg:hidden">
              {small([subject, type].filter(Boolean).join(' · '))}
              {small(due)}
            </span>
          </span>
        </span>
        <span className="hidden text-[13px] text-muted lg:block">{type}</span>
        <span className="hidden text-[13px] text-muted lg:block">{due}</span>
        <span className="ml-3 lg:ml-0"><PriorityPill priority={task.priority} /></span>
      </button>
    </li>
  )
}

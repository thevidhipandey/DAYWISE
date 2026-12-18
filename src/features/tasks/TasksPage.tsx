import { format, parseISO } from 'date-fns'
import { ListFilter } from 'lucide-react'
import { useDeferredValue, useState, type ReactNode } from 'react'
import { HeaderAction } from '@/components/layout/HeaderAction'
import { PageHeader } from '@/components/layout/PageHeader'
import { Chips } from '@/components/ui/Chips'
import { Field, SelectField } from '@/components/ui/Field'
import { useNow } from '@/features/account/useNow'
import { CardEmpty, CardError, CardSkeleton } from '@/features/home/Card'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { useSubjects, useTaskContext } from '@/features/subjects/queries'
import { formatDay, formatTime } from '@/lib/dates'
import { plural } from '@/lib/plural'
import type { Priority, Task, TaskType } from '@/lib/types'
import { useCompletedTasks, useOpenTasks, useTasksBetween, type TaskFilters } from './queries'
import { TaskTable } from './TaskTable'

const TABS = [
  { value: 'today', label: 'Today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
] as const
type Tab = (typeof TABS)[number]['value']
type Status = 'tab' | 'open' | 'overdue' | 'completed' | 'any'
type Sort = 'due' | 'priority'

const NO_FILTERS: TaskFilters = { text: '', priority: '', type: '', subject: '' }
const STATUS_TITLE = { open: 'Open tasks', overdue: 'Overdue', completed: 'Completed', any: 'All tasks' }
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
const PAGE = 50

function matches(task: Task, { text, priority, type, subject }: TaskFilters) {
  const words = [task.title, task.description, task.category].join('\n').toLowerCase()
  return (
    (!text || words.includes(text.toLowerCase())) &&
    (!priority || task.priority === priority) &&
    (!type || task.task_type === type) &&
    (!subject || task.subject_id === subject)
  )
}

/** A daily task would fill the whole list, so only the next one of each series is kept. */
function nextOfEachSeries(tasks: Task[]) {
  const seen = new Set<string>()
  return tasks.filter((task) => {
    const series = task.recurrence_parent_id ?? (task.recurrence_rule ? task.id : null)
    if (!series) return true
    if (seen.has(series)) return false
    seen.add(series)
    return true
  })
}

export function TasksPage() {
  const { today } = useNow()
  const quickAdd = useQuickAdd()
  const [tab, setTab] = useState<Tab>('today')
  const [status, setStatus] = useState<Status>('tab')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [sort, setSort] = useState<Sort>('due')
  const [showFilters, setShowFilters] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const applied = useDeferredValue({ ...filters, text: filters.text.trim() })
  const filtering = Object.values(filters).some(Boolean) || status !== 'tab'

  const wantsDone = status === 'completed' || status === 'any' || (status === 'tab' && tab === 'completed')
  const wantsOpen = status !== 'completed' && !(status === 'tab' && tab === 'completed')
  const day = useTasksBetween(today, today)
  const open = useOpenTasks()
  const done = useCompletedTasks(applied, limit, wantsDone)

  const isOpen = (task: Task) => task.status === 'todo'
  const isOverdue = (task: Task) => isOpen(task) && task.due_date !== null && task.due_date < today
  const arrange = (tasks: Task[]) => {
    const kept = tasks.filter((task) => matches(task, applied))
    return sort === 'priority' ? kept.sort((a, b) => RANK[a.priority] - RANK[b.priority]) : kept
  }
  const openTasks = open.data ?? []
  const doneTasks = (done.data ?? []).filter((task) => !isOpen(task))
  const overdue = arrange(openTasks.filter(isOverdue))

  function change(next: Partial<TaskFilters>) {
    setFilters({ ...filters, ...next })
    setLimit(PAGE)
  }
  function clear() {
    setFilters(NO_FILTERS)
    setStatus('tab')
  }

  const hasMore = wantsDone && (done.data?.length ?? 0) >= limit
  const state = {
    failed: (wantsOpen && open.isError && !open.data) || (wantsDone && done.isError && !done.data),
    loading: (wantsOpen && !open.data) || (wantsDone && !done.data),
    retry: () => {
      void open.refetch()
      if (wantsDone) void done.refetch()
    },
  }
  const nothingFound = (
    <CardEmpty action={status === 'any' ? 'Clear filters' : 'Look in all tasks'} onAction={() => (status === 'any' ? clear() : setStatus('any'))}>
      Nothing here matches those filters.
    </CardEmpty>
  )
  const empty = (normal: ReactNode) => (filtering ? nothingFound : normal)

  return (
    <>
      <PageHeader
        eyebrow="The task list"
        title="Tasks"
        subtitle="One list for everything you need to do."
        action={<HeaderAction onClick={() => quickAdd('task')}>New task</HeaderAction>}
      />

      <div className="mb-[22px] flex items-center justify-between gap-2">
        <Chips
          label="Show"
          framed
          options={TABS}
          value={status === 'tab' ? tab : null}
          onChange={(next) => {
            setTab(next)
            setStatus('tab')
            setLimit(PAGE)
          }}
        />
        <button
          type="button"
          aria-expanded={showFilters}
          aria-controls="task-filters"
          aria-label={filtering ? 'Filter, on' : 'Filter'}
          onClick={() => setShowFilters(!showFilters)}
          className={`flex h-[34px] shrink-0 items-center gap-2 rounded-[10px] border border-edge px-3 text-[12.5px] font-medium hover:opacity-85 ${filtering ? 'bg-selected text-selected-ink' : 'bg-control'}`}
        >
          <ListFilter size={14} strokeWidth={1.5} aria-hidden="true" />
          <span className="hidden lg:inline">Filter</span>
        </button>
      </div>

      {showFilters && (
        <FilterPanel
          filters={filters}
          onChange={change}
          status={status}
          onStatus={(next) => {
            setStatus(next)
            setLimit(PAGE)
          }}
          sort={sort}
          onSort={setSort}
          onClear={filtering ? clear : undefined}
        />
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_285px]">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {status === 'tab' && tab === 'today' && (
            <>
              <TaskCard
                title={format(parseISO(today), 'EEEE, d MMM')}
                tasks={arrange(day.data ?? [])}
                loading={!day.data}
                failed={day.isError && !day.data}
                retry={day.refetch}
                empty={empty(
                  <CardEmpty action="Add a task" onAction={() => quickAdd('task')}>Nothing due today. Enjoy the room.</CardEmpty>,
                )}
              />
              {overdue.length > 0 && <TaskCard title="Overdue" tasks={overdue} showDate note="Still here when you are ready." />}
            </>
          )}
          {status === 'tab' && tab === 'upcoming' && (
            <TaskCard
              title="Upcoming"
              tasks={arrange(nextOfEachSeries(openTasks.filter((task) => !task.due_date || task.due_date > today)))}
              showDate
              {...state}
              empty={empty(
                <CardEmpty action="Add a task" onAction={() => quickAdd('task', { task: { due_date: null } })}>
                  Nothing ahead yet.
                </CardEmpty>,
              )}
            />
          )}
          {status === 'tab' && tab === 'completed' && (
            <TaskCard
              title="Completed"
              tasks={sort === 'priority' ? arrange(doneTasks) : doneTasks}
              showDate
              more={hasMore}
              {...state}
              empty={empty(<CardEmpty>Finished tasks are kept here.</CardEmpty>)}
            />
          )}
          {status !== 'tab' && (
            <TaskCard
              title={STATUS_TITLE[status]}
              tasks={
                status === 'overdue'
                  ? overdue
                  : arrange([
                      ...(wantsOpen ? nextOfEachSeries(openTasks.filter(isOpen)) : []),
                      ...(wantsDone ? doneTasks : []),
                    ])
              }
              showDate
              more={hasMore}
              {...state}
              empty={nothingFound}
            />
          )}
          {hasMore && !state.loading && (
            <button type="button" onClick={() => setLimit(limit + PAGE)} className="justify-self-start py-2 text-[13px] font-medium underline underline-offset-4">
              Show older tasks
            </button>
          )}
        </div>
        <Progress day={day.data} open={openTasks.filter(isOpen)} today={today} />
      </div>
    </>
  )
}

type TaskCardProps = {
  title: string
  tasks: Task[]
  showDate?: boolean
  note?: string
  /** True when the database holds more than is listed. */
  more?: boolean
  loading?: boolean
  failed?: boolean
  retry?: () => void
  empty?: ReactNode
}

function TaskCard({ title, tasks, showDate, note, more, loading, failed, retry, empty }: TaskCardProps) {
  return (
    <section aria-label={title} className="glass flex flex-col px-4 pt-[19px] pb-2 lg:px-[23px] lg:pt-[27px] lg:pb-2.5">
      <div className="mb-[15px] flex items-baseline justify-between gap-3 lg:mb-4">
        <h2 className="text-[20px] leading-[1.2] tracking-[-0.015em] lg:text-[26px]">{title}</h2>
        {!loading && tasks.length > 0 && (
          <p className="shrink-0 text-xs text-muted italic">{more ? `Latest ${tasks.length}` : plural(tasks.length, 'task')}</p>
        )}
      </div>
      {note && <p className="-mt-2 mb-4 text-xs text-muted italic">{note}</p>}
      {failed && <CardError onRetry={() => retry?.()} />}
      {loading && !failed && <CardSkeleton rows={4} height="h-[68px]" />}
      {!loading && tasks.length === 0 && empty}
      {!loading && tasks.length > 0 && <TaskTable tasks={tasks} showDate={showDate} />}
    </section>
  )
}

type FilterPanelProps = {
  filters: TaskFilters
  onChange: (next: Partial<TaskFilters>) => void
  status: Status
  onStatus: (status: Status) => void
  sort: Sort
  onSort: (sort: Sort) => void
  onClear?: () => void
}

function FilterPanel({ filters, onChange, status, onStatus, sort, onSort, onClear }: FilterPanelProps) {
  const { data: subjects } = useSubjects()
  return (
    <section id="task-filters" aria-label="Filters" className="glass mb-4 grid grid-cols-2 gap-3 p-4 lg:grid-cols-6 lg:px-[23px]">
      <div className="col-span-2 lg:col-span-6">
        <Field label="Search" type="search" value={filters.text} onChange={(event) => onChange({ text: event.target.value })} autoComplete="off" />
      </div>
      <div className="lg:col-span-2">
        <SelectField label="Status" value={status} onChange={(event) => onStatus(event.target.value as Status)}>
          <option value="tab">As in the tab</option>
          <option value="open">Open</option>
          <option value="overdue">Overdue</option>
          <option value="completed">Completed</option>
          <option value="any">Any</option>
        </SelectField>
      </div>
      <SelectField label="Priority" value={filters.priority} onChange={(event) => onChange({ priority: event.target.value as Priority | '' })}>
        <option value="">Any</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </SelectField>
      <SelectField label="Type" value={filters.type} onChange={(event) => onChange({ type: event.target.value as TaskType | '' })}>
        <option value="">Any</option>
        <option value="general">General</option>
        <option value="assignment">Assignment</option>
        <option value="exam">Exam</option>
      </SelectField>
      <SelectField label="Subject" value={filters.subject} onChange={(event) => onChange({ subject: event.target.value })}>
        <option value="">Any</option>
        {subjects?.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
      </SelectField>
      <SelectField label="Sort by" value={sort} onChange={(event) => onSort(event.target.value as Sort)}>
        <option value="due">Date</option>
        <option value="priority">Priority</option>
      </SelectField>
      {onClear && (
        <button type="button" onClick={onClear} className="col-span-2 justify-self-start py-1 text-[13px] font-medium underline underline-offset-4">
          Clear filters
        </button>
      )}
    </section>
  )
}

function Progress({ day, open, today }: { day?: Task[]; open: Task[]; today: string }) {
  const contextOf = useTaskContext()
  const total = day?.length ?? 0
  const done = day?.filter((task) => task.status === 'done').length ?? 0
  const next = open.find((task) => task.due_date && task.due_date >= today)
  return (
    <section aria-label="Today’s progress" className="glass px-4 pt-[19px] pb-4 lg:px-[23px] lg:pt-[26px] lg:pb-6">
      <p className="eyebrow">Today’s progress</p>
      <p className="mt-4 text-[28px] leading-none font-bold lg:mt-[18px] lg:text-[42px]">
        {day ? `${done} / ${total}` : <span className="inline-block h-[0.8em] w-20 animate-pulse rounded-lg bg-hairline" />}
      </p>
      <p className="mt-3 text-sm text-muted italic lg:text-[15px]">tasks complete</p>
      <div
        role="progressbar"
        aria-label="Today’s progress"
        aria-valuemin={0}
        aria-valuemax={Math.max(total, 1)}
        aria-valuenow={done}
        className="mt-2.5 h-[5px] overflow-hidden rounded-full bg-track"
      >
        <div className="h-full rounded-full bg-progress transition-[width] duration-300" style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
      </div>
      <div className="mt-[13px] border-t border-hairline pt-3">
        <h3 className="text-sm font-medium">Next deadline</h3>
        {next ? (
          <>
            <p className="mt-2 text-sm leading-[1.35]">{next.title}</p>
            <p className="mt-2 text-xs text-muted italic">
              {[next.due_date !== today && formatDay(next.due_date!), next.due_time ? formatTime(next.due_time) : next.due_date === today && 'Today', contextOf(next)]
                .filter(Boolean).join(' · ')}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted italic">Nothing coming up.</p>
        )}
      </div>
    </section>
  )
}

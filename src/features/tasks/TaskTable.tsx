import { Repeat } from 'lucide-react'
import { Checkbox } from '@/components/ui/Checkbox'
import { PriorityPill } from '@/components/ui/PriorityPill'
import { useOpenItem } from '@/features/editor/useOpenItem'
import { useTaskContext } from '@/features/subjects/queries'
import { cn } from '@/lib/cn'
import { formatDay, formatTime } from '@/lib/dates'
import type { Task } from '@/lib/types'
import { useRuleOf, useToggleTask } from './queries'
import { describeRule } from './recurrence'

const COLUMNS = 'lg:grid lg:grid-cols-[minmax(0,1fr)_142px_auto_78px] lg:gap-x-[15px]'

/** A list of tasks, in columns on desktop. Times alone are enough when every task is on the same day. */
export function TaskTable({ tasks, showDate }: { tasks: Task[]; showDate?: boolean }) {
  const toggle = useToggleTask()
  const contextOf = useTaskContext()
  const ruleOf = useRuleOf()
  const { open } = useOpenItem('task')
  const width = showDate ? 'w-[148px]' : 'w-[102px]'

  return (
    <>
      <div aria-hidden="true" className={cn('eyebrow hidden pb-3.5', COLUMNS)}>
        <span>Task</span>
        <span>Subject</span>
        <span className={width}>{showDate ? 'Due' : 'Due time'}</span>
        <span>Priority</span>
      </div>
      <ul>
        {tasks.map((task) => {
          const done = task.status === 'done'
          const context = contextOf(task)
          const rule = ruleOf(task)
          const due = [
            showDate && (task.due_date ? formatDay(task.due_date) : 'No date'),
            task.due_time && formatTime(task.due_time),
          ].filter(Boolean).join(' · ')
          return (
            <li key={task.id} className={cn('flex min-h-[66px] items-center border-t border-hairline lg:min-h-[68px]', COLUMNS)}>
              <div className="flex min-w-0 flex-1 items-center">
                <label className="-my-3 -ml-3 grid size-11 shrink-0 cursor-pointer place-items-center">
                  <Checkbox
                    checked={done}
                    onChange={(event) => toggle.mutate({ id: task.id, done: event.target.checked })}
                    aria-label={`${task.title}, complete`}
                  />
                </label>
                <button type="button" onClick={() => open(task.id)} className="min-w-0 flex-1 py-3 text-left hover:opacity-75 lg:py-4">
                  <span className="flex items-center gap-2">
                    <span className={cn('truncate text-sm leading-[1.35] lg:text-base', done && 'text-muted line-through')}>
                      {task.title}
                    </span>
                    {rule && (
                      <Repeat size={13} strokeWidth={1.5} role="img" aria-label={`Repeats: ${describeRule(rule)}`} className="shrink-0 text-muted" />
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted italic lg:hidden">
                    {[context, due].filter(Boolean).join(' · ')}
                  </span>
                </button>
              </div>
              <span className="hidden truncate text-[13px] text-muted italic lg:block">{context}</span>
              <span className={cn('hidden text-[13px] text-muted lg:block', width)}>{due}</span>
              <span className="ml-3 lg:ml-0"><PriorityPill priority={task.priority} /></span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

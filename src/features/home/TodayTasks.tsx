import { Checkbox } from '@/components/ui/Checkbox'
import { PriorityPill } from '@/components/ui/PriorityPill'
import { useNow } from '@/features/account/useNow'
import { useQuickAdd } from '@/features/quick-add/QuickAddProvider'
import { useTaskContext } from '@/features/subjects/queries'
import { useTasksBetween, useToggleTask } from '@/features/tasks/queries'
import { cn } from '@/lib/cn'
import { formatTime } from '@/lib/dates'
import { Card, CardEmpty, CardError, CardLink, CardSkeleton, cardTitle } from './Card'

const ROW = 'h-[53px] lg:h-[59px]'

export function TodayTasks() {
  const { today } = useNow()
  const { data: tasks, isError, refetch } = useTasksBetween(today, today)
  const toggle = useToggleTask()
  const contextOf = useTaskContext()
  const quickAdd = useQuickAdd()
  const done = tasks?.filter((task) => task.status === 'done').length ?? 0
  const total = tasks?.length ?? 0

  return (
    <Card label="Today’s tasks">
      <div className="flex items-center justify-between gap-3">
        <h2 className={cardTitle}>Today’s tasks</h2>
        <CardLink to="/tasks">All tasks</CardLink>
      </div>
      <div className="mt-3.5 mb-3 flex h-3 items-center justify-between lg:mt-4">
        <p className="text-xs text-muted italic">{total > 0 && `${done} of ${total} complete`}</p>
        <div
          role="progressbar"
          aria-label="Today’s progress"
          aria-valuemin={0}
          aria-valuemax={Math.max(total, 1)}
          aria-valuenow={done}
          className="h-[5px] w-[92px] overflow-hidden rounded-full bg-track lg:w-[125px]"
        >
          <div
            className="h-full rounded-full bg-progress transition-[width] duration-300"
            style={{ width: total ? `${(done / total) * 100}%` : 0 }}
          />
        </div>
      </div>

      {isError && !tasks && <CardError onRetry={refetch} />}
      {!isError && !tasks && <CardSkeleton rows={4} height={ROW} />}
      {tasks?.length === 0 && (
        <CardEmpty action="Add a task" onAction={() => quickAdd('task')}>Nothing due today. Enjoy the room.</CardEmpty>
      )}
      {tasks && tasks.length > 0 && (
        <ul>
          {tasks.map((task) => {
            const context = contextOf(task)
            const time = task.due_time && formatTime(task.due_time)
            return (
              <li key={task.id} className="border-t border-hairline">
                <label className={cn('flex cursor-pointer items-center', ROW)}>
                  <Checkbox
                    checked={task.status === 'done'}
                    onChange={(event) => toggle.mutate({ id: task.id, done: event.target.checked })}
                    aria-label={task.title}
                  />
                  <span className="ml-[7px] min-w-0 flex-1 lg:ml-2.5">
                    <span
                      className={cn(
                        'block truncate text-[12.5px] leading-[1.3] font-medium lg:text-[15px]',
                        task.status === 'done' && 'text-muted line-through',
                      )}
                    >
                      {task.title}
                    </span>
                    <span className="block truncate text-[10.5px] leading-[1.4] text-muted italic lg:text-xs">
                      {context}
                      {time && <span className="lg:hidden">{context && ' · '}{time}</span>}
                    </span>
                  </span>
                  {time && <span className="mx-[34px] hidden text-xs text-muted lg:inline">{time}</span>}
                  <span className="ml-3 lg:ml-0">
                    <PriorityPill priority={task.priority} />
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

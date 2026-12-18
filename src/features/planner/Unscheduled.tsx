import { useOpenItem } from '@/features/editor/useOpenItem'
import { useTaskContext } from '@/features/subjects/queries'
import type { Task } from '@/lib/types'
import { dragTask } from './dragging'

/** Open tasks without a date, kept apart from the plan until they are given one. */
export function Unscheduled({ tasks, day, onPlan }: { tasks: Task[]; day: string; onPlan: (id: string) => void }) {
  const { open } = useOpenItem('task')
  const contextOf = useTaskContext()
  return (
    <section aria-label="Unscheduled tasks" className="glass mt-4 px-4 pt-[18px] pb-2 lg:px-[23px] lg:pt-[22px]">
      <h2 className="text-[17px] tracking-[-0.015em] lg:text-xl">Unscheduled</h2>
      <p className="mt-0.5 mb-3 text-xs text-muted italic">
        Tasks without a date.<span className="hidden lg:inline"> Drag one onto the plan, or use the button.</span>
      </p>
      <ul>
        {tasks.map((task) => (
          <li key={task.id} {...dragTask(task)} className="flex min-h-[52px] items-center gap-3 border-t border-hairline lg:cursor-grab">
            <button type="button" onClick={() => open(task.id)} className="min-w-0 flex-1 py-2 text-left hover:opacity-75">
              <span className="block truncate text-sm">{task.title}</span>
              <span className="block truncate text-[11px] text-muted italic">{contextOf(task)}</span>
            </button>
            <button
              type="button"
              onClick={() => onPlan(task.id)}
              aria-label={`Plan ${task.title} for ${day}`}
              className="h-[34px] shrink-0 rounded-[10px] border border-edge bg-control px-3 text-xs font-medium hover:opacity-85"
            >
              Plan for {day}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

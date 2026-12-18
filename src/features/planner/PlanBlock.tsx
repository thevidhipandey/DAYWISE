import { useNavigate } from 'react-router'
import { Checkbox } from '@/components/ui/Checkbox'
import { useNow } from '@/features/account/useNow'
import { useOpenItem } from '@/features/editor/useOpenItem'
import { useToggleHabit } from '@/features/habits/queries'
import { useToggleTask } from '@/features/tasks/queries'
import { cn } from '@/lib/cn'
import { formatTime } from '@/lib/dates'
import { dragTask } from './dragging'
import { KIND_LABEL, type PlanItem } from './items'

export const KIND_FILL = { task: 'bg-plan-task', habit: 'bg-plan-habit', event: 'bg-plan-event' }

type Props = { item: PlanItem; showTime?: boolean; checkable?: boolean; className?: string }

/** The coloured block from the Figma frames. Tasks can be dragged to another day. */
export function PlanBlock({ item, showTime, checkable, className }: Props) {
  const { today } = useNow()
  const taskEditor = useOpenItem('task')
  const eventEditor = useOpenItem('event')
  const navigate = useNavigate()
  const toggleTask = useToggleTask()
  const toggleHabit = useToggleHabit()
  const { kind, id, title, date, start, end, done } = item
  const time = [start, end].filter((value) => value !== null).map(formatTime).join('–')

  function open() {
    if (kind === 'task') taskEditor.open(id)
    else if (kind === 'event') eventEditor.open(id)
    else navigate(`/habits?habit=${id}`)
  }
  function check(checked: boolean) {
    if (kind === 'task') toggleTask.mutate({ id, done: checked })
    else toggleHabit.mutate({ habitId: id, date, done: checked })
  }

  return (
    <div
      {...dragTask(item.task)}
      className={cn('flex min-w-0 items-start overflow-hidden rounded-lg', KIND_FILL[kind], item.task && 'lg:cursor-grab', className)}
    >
      <button
        type="button"
        onClick={open}
        title={title}
        className="h-full min-w-0 flex-1 px-2.5 py-[7px] text-left hover:opacity-75 lg:px-[7px] lg:py-[5px]"
      >
        <span className={cn('block truncate text-[13px] leading-[1.35] lg:text-[11.5px]', done && 'line-through opacity-75')}>{title}</span>
        <span className="block truncate text-[10.5px] leading-[1.4] text-ink/75 italic lg:text-[10px]">
          {KIND_LABEL[kind]}{showTime && time && ` · ${time}`}
        </span>
      </button>
      {checkable && kind !== 'event' && !(kind === 'habit' && date > today) && (
        <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
          <Checkbox checked={done} aria-label={`${title}, complete`} onChange={(event) => check(event.target.checked)} />
        </label>
      )}
    </div>
  )
}

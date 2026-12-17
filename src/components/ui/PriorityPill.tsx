import { cn } from '@/lib/cn'
import type { Priority } from '@/lib/types'

const STYLES: Record<Priority, string> = {
  high: 'bg-high text-high-ink',
  medium: 'bg-medium text-medium-ink',
  low: 'bg-low text-low-ink',
}

export function PriorityPill({ priority }: { priority: Priority }) {
  return (
    <span className={cn('inline-flex h-[22px] shrink-0 items-center rounded-full px-2 text-[11px] font-medium capitalize', STYLES[priority])}>
      {priority}
    </span>
  )
}

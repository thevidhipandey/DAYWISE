import { BookOpen, CalendarDays, Clock, GraduationCap, RefreshCw, SquareCheck, type LucideIcon } from 'lucide-react'
import type { Milestone } from './stats'

export const MILESTONE_ICONS: Record<Milestone['kind'], LucideIcon> = {
  tasks: SquareCheck,
  habits: RefreshCw,
  focus: Clock,
  assignment: BookOpen,
  exam: GraduationCap,
  topic: BookOpen,
  day: CalendarDays,
}

export function Milestones({ items }: { items: Milestone[] }) {
  return (
    <section aria-label="Milestones" className="mt-[26px] lg:mt-[29px]">
      <h2 className="mb-3 text-[20px] leading-[1.2] tracking-[-0.015em] lg:mb-3 lg:text-[26px]">Milestones</h2>
      {items.length === 0 ? (
        <p className="glass px-4 py-5 text-muted italic lg:px-[23px]">Milestones show up here as tasks, habits and topics get done.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3.5 lg:grid-cols-3 lg:gap-[13px]">
          {items.map((item) => {
            const Icon = MILESTONE_ICONS[item.kind]
            return (
              <li key={item.kind + item.title} className="glass flex min-h-[98px] items-center gap-3 px-4 lg:min-h-[99px] lg:gap-3.5 lg:px-[23px]">
                <span className="grid size-[31px] shrink-0 place-items-center rounded-[10px] border border-edge bg-control lg:size-8">
                  <Icon size={15} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] leading-[1.3] tracking-[-0.01em] lg:truncate lg:text-[16px]">{item.title}</span>
                  <span className="mt-0.5 block text-xs text-muted italic lg:mt-0.5 lg:truncate lg:text-xs">{item.detail}</span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

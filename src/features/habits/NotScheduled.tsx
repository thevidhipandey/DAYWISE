import { Minus } from 'lucide-react'

export function NotScheduled() {
  return (
    <span className="grid size-5 shrink-0 place-items-center rounded-[6px] bg-hairline text-muted">
      <Minus size={10} strokeWidth={1.5} aria-hidden="true" />
    </span>
  )
}

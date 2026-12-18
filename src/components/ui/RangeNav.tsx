import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = { title: string; unit: string; onStep: (step: 1 | -1) => void; children?: ReactNode }

/** Back and forward buttons beside the period they change. */
export function RangeNav({ title, unit, onStep, children }: Props) {
  const button = 'grid h-[34px] w-[39px] shrink-0 place-items-center rounded-[10px] border border-edge bg-control hover:opacity-85'
  return (
    <div className="flex min-w-0 items-center gap-[7px]">
      <button type="button" aria-label={`Previous ${unit}`} onClick={() => onStep(-1)} className={button}>
        <ChevronLeft size={15} strokeWidth={1.5} />
      </button>
      <button type="button" aria-label={`Next ${unit}`} onClick={() => onStep(1)} className={button}>
        <ChevronRight size={15} strokeWidth={1.5} />
      </button>
      <h2 aria-live="polite" className="min-w-0 truncate text-[17px] leading-[1.3] tracking-[-0.015em] lg:text-2xl lg:leading-[1.3]">
        {title}
      </h2>
      {children}
    </div>
  )
}

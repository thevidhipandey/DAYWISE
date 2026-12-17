import { Check } from 'lucide-react'
import type { InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** 20px box as in Figma. Wrap it in a label so the whole row is the touch target. */
export function Checkbox({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return (
    <span className={cn('relative grid size-5 shrink-0 place-items-center', className)}>
      <input
        type="checkbox"
        className="peer absolute inset-0 cursor-pointer appearance-none rounded-[6px] border border-check-edge checked:bg-check"
        {...props}
      />
      <Check size={12} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none relative hidden text-selected-ink peer-checked:block" />
    </span>
  )
}

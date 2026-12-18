import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/lib/cn'

type Props<T extends string> = {
  label: string
  options: readonly { value: T; label: string; icon?: LucideIcon }[]
  /** null leaves every chip off, for when something else decides what is shown. */
  value: T | null
  onChange: (value: T) => void
  framed?: boolean
}

/** The row of view choices from the Figma frames, with or without the frame around it. */
export function Chips<T extends string>({ label, options, value, onChange, framed }: Props<T>) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className={cn('flex w-fit', framed ? 'gap-[5px] rounded-[14px] border border-edge bg-control p-1' : 'flex-wrap gap-[7px]')}>
        {options.map(({ value: option, label: text, icon: Icon }) => (
          <label
            key={option}
            className={cn(
              'flex h-[34px] max-w-full cursor-pointer items-center gap-2 rounded-[10px] border border-edge px-[11px] text-[12.5px] font-medium whitespace-nowrap',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-1',
              option === value ? 'bg-selected text-selected-ink' : 'bg-control hover:opacity-85',
            )}
          >
            <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} className="sr-only" />
            {Icon && <Icon size={14} strokeWidth={1.5} aria-hidden="true" />}
            <span className="truncate">{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

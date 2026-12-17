import { useId } from 'react'
import { cn } from '@/lib/cn'

type Props<T extends string> = {
  label: string
  hideLabel?: boolean
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** One choice from a short list, built on radio inputs so arrow keys work. */
export function SegmentedControl<T extends string>({ label, hideLabel, options, value, onChange }: Props<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className={hideLabel ? 'sr-only' : 'mb-1.5 text-[13px] font-medium'}>{label}</legend>
      <div className="flex gap-1 rounded-[14px] border border-hairline p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex h-9 flex-1 cursor-pointer items-center justify-center rounded-[10px] px-2 text-[13px] font-medium',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-1',
              option.value === value ? 'bg-selected text-selected-ink' : 'hover:bg-control',
            )}
          >
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

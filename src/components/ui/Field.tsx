import { useId, type InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }

export function Field({ label, hint, ...props }: Props) {
  const id = useId()
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {/* 16px text stops iOS Safari from zooming in on focus. */}
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="h-11 w-full rounded-control border border-hairline bg-control px-3.5 text-base text-ink placeholder:text-muted"
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted italic">
          {hint}
        </p>
      )}
    </div>
  )
}

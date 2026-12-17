import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

// 16px text stops iOS Safari from zooming in on focus.
const control =
  'w-full min-w-0 rounded-control border border-hairline bg-control px-3.5 text-base text-ink placeholder:text-muted'

function Wrapper({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted italic">
          {hint}
        </p>
      )}
    </div>
  )
}

type Shared = { label: string; hint?: string }

export function Field({ label, hint, ...props }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint}>
      <input id={id} aria-describedby={hint && `${id}-hint`} className={`${control} h-11`} {...props} />
    </Wrapper>
  )
}

export function SelectField({ label, hint, children, ...props }: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint}>
      <select id={id} aria-describedby={hint && `${id}-hint`} className={`${control} h-11 [&>option]:bg-popover`} {...props}>
        {children}
      </select>
    </Wrapper>
  )
}

export function TextareaField({ label, hint, ...props }: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint}>
      <textarea id={id} aria-describedby={hint && `${id}-hint`} className={`${control} py-2.5`} {...props} />
    </Wrapper>
  )
}

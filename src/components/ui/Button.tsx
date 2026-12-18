import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'glass' }

export function Button({ variant = 'primary', className, type = 'button', ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex h-[39px] shrink-0 items-center justify-center gap-2.5 rounded-control border border-edge px-3.5 text-[13px] font-medium',
        'transition-opacity hover:opacity-85 disabled:opacity-55',
        variant === 'primary' ? 'bg-cta text-cta-ink' : 'bg-control text-ink',
        className,
      )}
      {...props}
    />
  )
}

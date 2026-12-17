import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/cn'

export const cardTitle = 'text-[21px] leading-none tracking-[-0.015em] lg:text-2xl lg:leading-none'

export function CardLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="-my-2 flex shrink-0 items-center gap-2 py-2 text-xs font-medium hover:opacity-75">
      {children}
      <ArrowUpRight size={13} strokeWidth={1.5} aria-hidden="true" />
    </Link>
  )
}

export function Card({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={label} className="glass flex h-full flex-col px-4 pt-[18px] pb-3.5 lg:px-[22px] lg:pt-[22px]">
      {children}
    </section>
  )
}

export function CardEmpty({ children, action, onAction }: { children: ReactNode; action?: string; onAction?: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-start justify-center gap-1.5 border-t border-hairline py-4">
      <p className="text-muted italic">{children}</p>
      {action && (
        <button type="button" onClick={onAction} className="py-1 text-[13px] font-medium underline underline-offset-4">
          {action}
        </button>
      )}
    </div>
  )
}

export function CardError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-1 flex-col">
      <CardEmpty action="Try again" onAction={onRetry}>This did not load.</CardEmpty>
    </div>
  )
}

export function CardSkeleton({ rows, height }: { rows: number; height: string }) {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={cn('flex items-center gap-2.5 border-t border-hairline', height)}>
          <span className="size-5 shrink-0 animate-pulse rounded-[6px] bg-hairline" />
          <span className="h-3 w-2/5 animate-pulse rounded-full bg-hairline" />
        </div>
      ))}
    </div>
  )
}

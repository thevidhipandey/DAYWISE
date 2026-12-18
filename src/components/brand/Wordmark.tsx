import { cn } from '@/lib/cn'
import { DaywiseLogo } from './DaywiseLogo'

/** `size` is the height of the mark; the name scales with it. */
export function Wordmark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={cn('flex items-center gap-[7px] text-ink', className)}>
      <DaywiseLogo size={size} />
      <span className="leading-none font-bold tracking-[-0.045em]" style={{ fontSize: size + 1 }}>daywise.</span>
    </span>
  )
}

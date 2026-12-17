import { cn } from '@/lib/cn'
import { DaywiseLogo } from './DaywiseLogo'

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-[7px] text-ink', className)}>
      <DaywiseLogo size={28} />
      <span className="text-[29px] leading-none font-bold tracking-[-0.045em]">daywise.</span>
    </span>
  )
}

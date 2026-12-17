import { DaywiseLogo } from '@/components/brand/DaywiseLogo'

export function PageLoader() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <DaywiseLogo size={48} className="animate-pulse" />
      <span className="sr-only">Loading</span>
    </div>
  )
}

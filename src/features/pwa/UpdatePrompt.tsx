import { useRegisterSW } from 'virtual:pwa-register/react'
import { useEffect } from 'react'
import { useToast } from '@/components/ui/Toast'

const HOUR = 60 * 60 * 1000

/** Installs the service worker, and offers a reload when a new version has downloaded. */
export function UpdatePrompt() {
  const toast = useToast()
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    // An app left open for days still hears about new versions.
    onRegisteredSW: (_url, registration) => registration && setInterval(() => void registration.update(), HOUR),
  })

  useEffect(() => {
    if (!offlineReady) return
    toast('daywise. now opens without a connection too.')
    setOfflineReady(false)
  }, [offlineReady, setOfflineReady, toast])

  if (!needRefresh) return null
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[112px] z-40 flex justify-center px-4 lg:bottom-8 lg:left-[212px]">
      <p className="pointer-events-auto flex items-center gap-3 rounded-full border border-edge bg-popover py-1.5 pr-1.5 pl-4 text-[13px] shadow-lg">
        A new version of daywise. is ready.
        <button type="button" onClick={() => void updateServiceWorker(true)} className="h-8 rounded-full bg-cta px-3 font-medium text-cta-ink hover:opacity-85">
          Reload
        </button>
        <button type="button" onClick={() => setNeedRefresh(false)} className="h-8 rounded-full px-3 font-medium hover:bg-control">
          Later
        </button>
      </p>
    </div>
  )
}

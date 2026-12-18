import { CloudOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useOnline } from './useOnline'

/**
 * A small note while the connection is gone, and a brief one when it comes back.
 * Data on screen stays; new data and saves wait for the connection.
 */
export function OfflineNotice() {
  const online = useOnline()
  const [back, setBack] = useState(false)
  const wasOffline = useRef(!online)

  useEffect(() => {
    if (!online) {
      wasOffline.current = true
      setBack(false)
      return
    }
    if (!wasOffline.current) return
    wasOffline.current = false
    setBack(true)
    const timer = setTimeout(() => setBack(false), 3000)
    return () => clearTimeout(timer)
  }, [online])

  if (online && !back) return null
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[108px] z-40 flex justify-center px-4 lg:bottom-6 lg:left-[212px] lg:justify-start lg:px-[43px]"
    >
      <p className="flex max-w-full items-center gap-2.5 rounded-full border border-edge bg-popover px-4 py-2 text-[13px] shadow-lg">
        {!online && <CloudOff size={15} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />}
        <span>{online ? 'Back online. Everything is up to date.' : 'You’re offline. Changes may not save yet.'}</span>
      </p>
    </div>
  )
}

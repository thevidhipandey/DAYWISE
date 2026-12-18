import { useSyncExternalStore } from 'react'
import { isReachable, subscribeConnection } from '@/lib/connection'

function subscribe(onChange: () => void) {
  addEventListener('online', onChange)
  addEventListener('offline', onChange)
  const stop = subscribeConnection(onChange)
  return () => {
    removeEventListener('online', onChange)
    removeEventListener('offline', onChange)
    stop()
  }
}

/** False while there is no network, or while the server cannot be reached. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine && isReachable())

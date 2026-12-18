/**
 * Whether the server answered the last request. The browser's own online flag misses some cases,
 * such as a network that is up but cannot reach Supabase, so requests report here too.
 */
let reachable = true
const listeners = new Set<() => void>()
let probe: ReturnType<typeof setInterval> | undefined

export function subscribeConnection(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const isReachable = () => reachable

let base = ''
const knock = () => void fetch(`${base}/rest/v1/`, { method: 'HEAD' }).then(() => set(true, base), () => {})
// The browser says the network is back: check the server straight away instead of waiting for the next knock.
addEventListener('online', () => !reachable && knock())

function set(next: boolean, url: string) {
  base = url
  if (next === reachable) return
  reachable = next
  listeners.forEach((listener) => listener())
  clearInterval(probe)
  // While unreachable, knock quietly every 15 seconds so the app notices when the server is back.
  if (!next) probe = setInterval(knock, 15_000)
}

/** A fetch for the Supabase client that notes whether the server could be reached. */
export function trackedFetch(url: string): typeof fetch {
  base = url
  return async (input, init) => {
    try {
      const response = await fetch(input, init)
      set(true, url)
      return response
    } catch (error) {
      // A request the app cancelled on purpose says nothing about the network.
      if (!(error instanceof DOMException && error.name === 'AbortError')) set(false, url)
      throw error
    }
  }
}

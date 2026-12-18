import { useSearchParams } from 'react-router'

/** The open item lives in the address, so links from search work and Back closes it on a phone. */
export function useOpenItem(kind: 'task' | 'event' | 'note' | 'habit') {
  const [params, setParams] = useSearchParams()

  function change(id: string | null, replace: boolean) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (id) next.set(kind, id)
        else next.delete(kind)
        return next
      },
      { replace, preventScrollReset: true },
    )
  }
  return { id: params.get(kind), open: (id: string) => change(id, false), close: () => change(null, true) }
}

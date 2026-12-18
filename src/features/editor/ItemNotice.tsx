import type { ReactNode } from 'react'
import { Dialog } from '@/components/ui/Dialog'

export function EditorAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="py-2 text-[13px] font-medium text-ink underline underline-offset-4">
      {children}
    </button>
  )
}

type Props = {
  label: string
  query: { isError: boolean; isPending: boolean; refetch: () => unknown }
  onClose: () => void
}

/** Stands in while an item loads, or when it cannot be found. */
export function ItemNotice({ label, query, onClose }: Props) {
  return (
    <Dialog label={label} onClose={onClose}>
      <div role="status" className="px-5 pt-2 pb-6 text-muted italic">
        {query.isPending && 'Loading'}
        {query.isError && <>This did not load. <EditorAction onClick={() => query.refetch()}>Try again</EditorAction></>}
        {!query.isPending && !query.isError && 'This is no longer here. It may have been deleted.'}
      </div>
    </Dialog>
  )
}

import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Props = { label: string; onClose: () => void; children: ReactNode; title?: boolean; className?: string }

/** Native modal dialog: the browser handles focus trapping, Escape and returning focus. Mount it to open. */
export function Dialog({ label, onClose, children, title = true, className = 'max-w-[520px]' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The panel fills the dialog, so a press on the dialog itself is a press on the backdrop.
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      className={cn(
        'mx-auto mt-[max(16px,8vh)] mb-auto max-h-[84dvh] w-[calc(100%-32px)] overflow-hidden rounded-card border border-edge bg-popover text-ink shadow-2xl',
        'backdrop:bg-black/35 backdrop:backdrop-blur-sm',
        className,
      )}
    >
      <div className="max-h-[84dvh] overflow-y-auto">
        {title && (
          <div className="flex items-center justify-between px-5 pt-4">
            <h2 className="text-[21px] font-medium tracking-[-0.02em]">{label}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-10 place-items-center rounded-control hover:bg-control">
              <X size={17} strokeWidth={1.5} />
            </button>
          </div>
        )}
        {children}
      </div>
    </dialog>
  )
}

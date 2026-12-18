import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react'

type Action = { label: string; onClick: () => void }
type Show = (message: string, action?: Action) => void

const Context = createContext<Show | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; action?: Action } | null>(null)
  const show = useCallback<Show>((message, action) => setToast({ message, action }), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <Context value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[112px] z-40 flex justify-center lg:bottom-8"
      >
        {toast && (
          <p className="rounded-control border border-edge bg-popover px-4 py-2.5 text-[13px] shadow-lg">
            {toast.message}
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick()
                  setToast(null)
                }}
                className="pointer-events-auto -my-2 ml-3 py-2 font-medium underline underline-offset-4"
              >
                {toast.action.label}
              </button>
            )}
          </p>
        )}
      </div>
    </Context>
  )
}

export function useToast() {
  const value = use(Context)
  if (!value) throw new Error('useToast must be used inside ToastProvider')
  return value
}

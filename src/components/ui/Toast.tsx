import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react'

const Context = createContext<((message: string) => void) | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string } | null>(null)
  const show = useCallback((message: string) => setToast({ message }), [])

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

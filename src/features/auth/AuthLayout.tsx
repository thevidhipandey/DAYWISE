import type { ReactNode } from 'react'
import { Wordmark } from '@/components/brand/Wordmark'

type Props = { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }

export function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-[440px] content-center gap-6 px-[18px] py-10">
      <div>
        <Wordmark />
        <p className="mt-1.5 text-[11px] font-light text-muted italic">Your days, thoughtfully planned.</p>
      </div>
      <section className="glass p-6 sm:p-7">
        <h1 className="text-[34px] leading-tight tracking-[-0.03em]">{title}</h1>
        <p className="mt-1 mb-6 text-muted italic">{subtitle}</p>
        {children}
      </section>
      {footer && <div className="text-center text-[13px] text-muted">{footer}</div>}
    </main>
  )
}

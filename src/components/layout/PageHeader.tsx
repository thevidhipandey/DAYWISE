import type { ReactNode } from 'react'

type Props = { eyebrow: string; title: ReactNode; subtitle: string; action?: ReactNode }

export function PageHeader({ eyebrow, title, subtitle, action }: Props) {
  return (
    <header className="mb-[22px] lg:mb-[26px]">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-[14px] text-[35px] leading-[1.08] tracking-[-0.035em] break-words lg:text-[54px] lg:leading-none">
        {title}
      </h1>
      <div className="mt-[9px] flex flex-col items-start gap-2 lg:mt-[11px] lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm leading-[1.2] text-muted italic lg:text-[17px]">{subtitle}</p>
        {action && <div className="lg:-my-2">{action}</div>}
      </div>
    </header>
  )
}

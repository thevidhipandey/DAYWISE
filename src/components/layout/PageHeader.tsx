import type { ReactNode } from 'react'

type Props = { eyebrow: string; title: ReactNode; subtitle: string }

export function PageHeader({ eyebrow, title, subtitle }: Props) {
  return (
    <header className="mb-[26px]">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-[14px] text-[35px] leading-[1.08] tracking-[-0.035em] lg:mt-[14px] lg:text-[54px] lg:leading-none">
        {title}
      </h1>
      <p className="mt-[9px] text-sm leading-[1.2] text-muted italic lg:mt-[11px] lg:text-[17px]">{subtitle}</p>
    </header>
  )
}

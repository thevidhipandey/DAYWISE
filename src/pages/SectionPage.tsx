import { format } from 'date-fns'
import type { Section } from '@/app/navigation'
import { PageHeader } from '@/components/layout/PageHeader'
import { useProfile } from '@/features/account/ProfileProvider'

function Greeting() {
  const { profile } = useProfile()
  const hour = new Date().getHours()
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  const name = profile?.display_name
  return name ? <>Good {part}, <em>{name}.</em></> : <>Good {part}.</>
}

/** Phase 1 stand-in: the real page header, and a plain note where the module will go. */
export function SectionPage({ section }: { section: Section }) {
  const { path, icon: Icon, label, eyebrow, title, subtitle, phase } = section
  const home = path === '/'
  return (
    <>
      <PageHeader
        eyebrow={home ? format(new Date(), 'EEEE, d MMMM yyyy') : eyebrow}
        title={home ? <Greeting /> : title}
        subtitle={subtitle}
      />
      <section className="glass flex items-center gap-4 p-6">
        <Icon size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        <p>{label} is built in Phase {phase}.</p>
      </section>
    </>
  )
}

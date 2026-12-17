import type { Section } from '@/app/navigation'
import { PageHeader } from '@/components/layout/PageHeader'

/** Stand-in for pages still to come: the real header, and a plain note where the module will go. */
export function SectionPage({ section }: { section: Section }) {
  const { icon: Icon, label, eyebrow, title, subtitle, phase } = section
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <section className="glass flex items-center gap-4 p-6">
        <Icon size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        <p>{label} is built in Phase {phase}.</p>
      </section>
    </>
  )
}

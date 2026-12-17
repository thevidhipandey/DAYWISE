import { format } from 'date-fns'
import { SlidersHorizontal } from 'lucide-react'
import { useState, type ComponentType } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { useProfile } from '@/features/account/ProfileProvider'
import { useNow } from '@/features/account/useNow'
import { cn } from '@/lib/cn'
import { CustomizeDialog } from './CustomizeDialog'
import { DueSoon } from './DueSoon'
import { HabitOverview } from './HabitOverview'
import { MiniCalendar } from './MiniCalendar'
import { DEFAULT_LAYOUT, useDashboardLayout, type WidgetId } from './preferences'
import { TodayTasks } from './TodayTasks'
import { WrappedPreview } from './WrappedPreview'

// Figma pairs a 766px card with a 360px card. Sizes belong to the widget, so any order still fills each row.
const WIDE = 'lg:basis-[calc((100%-17px)*0.68)]'
const NARROW = 'lg:basis-[calc((100%-17px)*0.32)]'
const WIDGET: Record<WidgetId, { component: ComponentType; size: string }> = {
  tasks: { component: TodayTasks, size: WIDE },
  calendar: { component: MiniCalendar, size: NARROW },
  habits: { component: HabitOverview, size: WIDE },
  due: { component: DueSoon, size: NARROW },
  wrapped: { component: WrappedPreview, size: 'lg:basis-full' },
}

function Greeting({ hour }: { hour: number }) {
  const name = useProfile().profile?.display_name
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  return name ? <>Good {part}, <em>{name}.</em></> : <>Good {part}.</>
}

export function HomePage() {
  const { now } = useNow()
  const { data, isPending } = useDashboardLayout()
  const [customizing, setCustomizing] = useState(false)
  const layout = data ?? DEFAULT_LAYOUT
  const visible = layout.order.filter((id) => !layout.hidden.includes(id))

  return (
    <>
      <PageHeader
        eyebrow={format(now, 'EEEE, d MMMM yyyy')}
        title={<Greeting hour={now.getHours()} />}
        subtitle="A little room for what matters today."
        action={
          <button
            type="button"
            disabled={!data}
            onClick={() => setCustomizing(true)}
            className="flex h-8 items-center gap-2.5 rounded-[10px] bg-control px-3 text-xs font-medium transition-opacity hover:opacity-85"
          >
            <SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" />
            Customize
          </button>
        }
      />
      {/* Wait for the saved layout, so widgets never jump into place. */}
      {!isPending && (
        <div className="flex flex-col gap-3.5 lg:flex-row lg:flex-wrap lg:gap-4">
          {visible.map((id) => {
            const { component: Widget, size } = WIDGET[id]
            return (
              <div key={id} className={cn('min-w-0 lg:grow', size)}>
                <Widget />
              </div>
            )
          })}
          {visible.length === 0 && (
            <p className="glass w-full p-6 text-muted italic">Home is clear. Use Customize to bring a card back.</p>
          )}
        </div>
      )}
      {customizing && <CustomizeDialog layout={layout} onClose={() => setCustomizing(false)} />}
    </>
  )
}

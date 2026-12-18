import { ArrowRight, Calendar, ChartColumn, List, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { Wordmark } from '@/components/brand/Wordmark'
import { cn } from '@/lib/cn'
import { DailyPreview } from './DailyPreview'

const FEATURES = [
  { label: 'Task Manager', Icon: List },
  { label: 'Hour-by-Hour Planner', Icon: Calendar },
  { label: 'Habit Tracker', Icon: RefreshCw },
  { label: 'Weekly Wrapped', Icon: ChartColumn },
]

const solid = 'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-ink font-medium text-(--bg-base) transition-opacity hover:opacity-85'
// Text links are small in the design, so padding brings them up to a comfortable touch size.
const textLink = 'inline-flex h-11 shrink-0 items-center whitespace-nowrap underline-offset-4 hover:underline'

/** What signed-out visitors see on `/`. */
export function LandingPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col px-4 min-[360px]:px-5 sm:px-10 xl:px-[72px]">
      <header className="flex h-[67px] shrink-0 items-center justify-between border-b border-hairline lg:h-[79px]">
        <Link to="/" aria-label="daywise. home">
          <Wordmark size={23} className="sm:hidden" />
          <Wordmark className="max-sm:hidden" />
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2 text-[13px] min-[360px]:gap-3.5 lg:gap-[26px] lg:text-sm">
          <Link to="/sign-in" className={textLink}>Sign in</Link>
          <Link to="/sign-up" className={cn(solid, 'relative h-[38px] px-[15px] text-[13px] after:absolute after:-inset-y-1 after:inset-x-0')}>
            Get started
          </Link>
        </nav>
      </header>

      <main className="grid flex-1 grid-cols-1 content-start gap-y-8 pt-[47px] pb-12 lg:grid-cols-[minmax(0,457fr)_minmax(0,767fr)] lg:content-center lg:items-center lg:gap-x-10 lg:py-[75px] xl:gap-x-[72px]">
        <div>
          <p className="eyebrow flex items-center gap-[9px] tracking-[0.14em]!">
            <span aria-hidden="true" className="h-px w-[18px] bg-dot-task" />
            Introducing daywise.
          </p>
          <h1 className="mt-[18px] text-[clamp(50px,14.6vw,72px)] leading-[0.965] tracking-[-0.05em] lg:text-[clamp(56px,5.42vw,78px)]">
            Your days,
            <br />
            <em>thoughtfully</em>
            <br />
            planned.
          </h1>
          <p className="mt-4 max-w-[460px] text-[15.5px] leading-[1.5] text-muted lg:text-[17.5px] lg:leading-[27px]">
            A personal productivity space combining tasks, planner, habits, notes, academics, and weekly recaps.
          </p>
          <div className="mt-[22px] flex flex-wrap gap-2.5 text-[15px] lg:mt-[26px]">
            <Link to="/sign-up" className={cn(solid, 'h-[50px] gap-3 px-[22px]')}>
              Get started
              <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </Link>
            <Link
              to="/sign-in"
              className="inline-flex h-[50px] items-center rounded-full border border-hairline bg-popover/75 px-[21px] font-medium transition-opacity hover:opacity-85"
            >
              Sign in
            </Link>
          </div>
          <ul aria-label="What is inside" className="mt-[22px] flex max-w-[330px] flex-wrap gap-[7px] lg:mt-[26px]">
            {FEATURES.map(({ label, Icon }) => (
              <li key={label} className="flex h-7 items-center gap-[7px] rounded-full border border-edge bg-glass px-2.5 text-[11.5px] text-muted">
                <Icon size={13} strokeWidth={1.5} aria-hidden="true" className="text-ink" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <DailyPreview />
      </main>

      <footer className="flex shrink-0 flex-col gap-x-4 border-t border-hairline pt-5 pb-4 sm:h-[74px] sm:flex-row sm:items-center sm:py-0">
        <Wordmark size={24} />
        <p className="mt-1 text-[13px] text-muted italic sm:mt-0">Your days, thoughtfully planned.</p>
        <nav aria-label="Footer" className="flex gap-[21px] text-[13.5px] sm:ml-auto">
          <Link to="/sign-in" className={textLink}>Sign in</Link>
          <Link to="/sign-up" className={cn(textLink, 'font-medium')}>Get started</Link>
        </nav>
      </footer>
    </div>
  )
}

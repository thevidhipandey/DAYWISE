import { cn } from '@/lib/cn'
import { WEEKDAYS } from '@/lib/weekdays'

export function WeekdayPicker({ value, onChange }: { value: number[]; onChange: (days: number[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium">Days</legend>
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((name, index) => {
          const day = index + 1
          const on = value.includes(day)
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              aria-label={name}
              onClick={() => onChange(on ? value.filter((d) => d !== day) : [...value, day].sort())}
              className={cn(
                'h-10 rounded-control border border-hairline text-[13px] font-medium',
                on ? 'bg-selected text-selected-ink' : 'bg-control',
              )}
            >
              {name[0]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

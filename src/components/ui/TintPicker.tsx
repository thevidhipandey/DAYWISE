import { Check } from 'lucide-react'
import { TINTS, tintOf } from '@/lib/tints'

/** A named colour, or none. Submits with the form as `color`. */
export function TintPicker({ defaultValue }: { defaultValue?: string | null }) {
  const current = tintOf(defaultValue) ? defaultValue : ''
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium">Colour (optional)</legend>
      <div className="flex flex-wrap gap-2">
        {['', ...TINTS].map((tint) => (
          <label
            key={tint}
            style={{ background: tintOf(tint) }}
            className="relative grid size-9 cursor-pointer place-items-center rounded-control border border-check-edge has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name="color"
              value={tint}
              aria-label={tint || 'No colour'}
              defaultChecked={current === tint}
              className="peer sr-only"
            />
            <Check size={15} strokeWidth={1.5} aria-hidden="true" className="hidden peer-checked:block" />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

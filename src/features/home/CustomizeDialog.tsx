import { ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Dialog } from '@/components/ui/Dialog'
import { DEFAULT_LAYOUT, useSaveLayout, WIDGETS, type Layout, type WidgetId } from './preferences'

const arrow = 'grid size-10 place-items-center rounded-control hover:bg-control disabled:opacity-30'

export function CustomizeDialog({ layout, onClose }: { layout: Layout; onClose: () => void }) {
  const { mutate: save } = useSaveLayout()
  const { order, hidden } = layout

  function move(index: number, step: 1 | -1) {
    const next = [...order]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    save({ order: next, hidden })
  }
  const toggle = (id: WidgetId, show: boolean) =>
    save({ order, hidden: show ? hidden.filter((other) => other !== id) : [...hidden, id] })

  return (
    <Dialog label="Customize Home" onClose={onClose} className="max-w-[420px]">
      <div className="px-5 pb-5">
        <p className="text-muted italic">Choose what you see, and in what order.</p>
        <ul className="mt-3">
          {order.map((id, index) => (
            <li key={id} className="flex h-[52px] items-center border-t border-hairline">
              <label className="flex h-full flex-1 cursor-pointer items-center gap-3">
                <Checkbox checked={!hidden.includes(id)} onChange={(event) => toggle(id, event.target.checked)} />
                {WIDGETS[id]}
              </label>
              <button type="button" className={arrow} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${WIDGETS[id]} up`}>
                <ChevronUp size={16} strokeWidth={1.5} />
              </button>
              <button type="button" className={arrow} disabled={index === order.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${WIDGETS[id]} down`}>
                <ChevronDown size={16} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between gap-3">
          <Button variant="glass" onClick={() => save(DEFAULT_LAYOUT)}>Restore default</Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </Dialog>
  )
}

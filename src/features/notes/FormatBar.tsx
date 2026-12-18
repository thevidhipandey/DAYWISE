import { Bold, Heading, Italic, Link, List, ListChecks, type LucideIcon } from 'lucide-react'
import type { RefObject } from 'react'

type Format = { label: string; Icon: LucideIcon } & ({ around: [string, string] } | { before: string })

const FORMATS: Format[] = [
  { label: 'Heading', Icon: Heading, before: '## ' },
  { label: 'Bold', Icon: Bold, around: ['**', '**'] },
  { label: 'Italic', Icon: Italic, around: ['*', '*'] },
  { label: 'List', Icon: List, before: '- ' },
  { label: 'Checklist', Icon: ListChecks, before: '- [ ] ' },
  { label: 'Link', Icon: Link, around: ['[', '](https://)'] },
]

type Props = { field: RefObject<HTMLTextAreaElement | null>; onChange: (text: string) => void }

/** Adds Markdown around the selected text, or at the start of the selected lines. */
export function FormatBar({ field, onChange }: Props) {
  function apply(format: Format) {
    const area = field.current
    if (!area) return
    const { selectionStart: start, selectionEnd: end, value } = area
    if ('around' in format) {
      const [open, close] = format.around
      area.setRangeText(open + value.slice(start, end) + close, start, end)
      area.setSelectionRange(start + open.length, end + open.length)
    } else {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1
      const lines = value.slice(lineStart, end).split('\n')
      area.setRangeText(lines.map((line) => format.before + line).join('\n'), lineStart, end)
      area.setSelectionRange(end + format.before.length * lines.length, end + format.before.length * lines.length)
    }
    onChange(area.value)
    area.focus()
  }

  return (
    <div role="group" aria-label="Formatting" className="flex">
      {FORMATS.map((format) => (
        <button
          key={format.label}
          type="button"
          aria-label={format.label}
          title={format.label}
          onClick={() => apply(format)}
          className="grid size-9 place-items-center rounded-control hover:bg-control"
        >
          <format.Icon size={16} strokeWidth={1.5} />
        </button>
      ))}
    </div>
  )
}

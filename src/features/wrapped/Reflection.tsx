import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { TextareaField } from '@/components/ui/Field'
import { FormProblem } from '@/components/ui/FormProblem'
import { useToast } from '@/components/ui/Toast'
import { SAVE_FAILED } from '@/lib/forms'
import { useSaveSnapshot, type Reflection as Fields } from './queries'

const PROMPTS: { key: keyof Fields; label: string; hint: string }[] = [
  { key: 'win', label: 'Biggest win', hint: 'Big or small, it counts.' },
  { key: 'moved', label: 'What moved forward', hint: 'A project, a habit, a feeling.' },
  { key: 'unfinished', label: 'Unfinished business', hint: 'Things to carry, without guilt.' },
  { key: 'intention', label: 'Next week’s intention', hint: 'One sentence is plenty.' },
]
const EMPTY: Fields = { win: '', moved: '', unfinished: '', intention: '' }

/** A few lines about the week, kept with its recap. */
export function Reflection({ monday, saved }: { monday: string; saved?: Partial<Fields> }) {
  const start = { ...EMPTY, ...saved }
  const [draft, setDraft] = useState(start)
  const [problem, setProblem] = useState<string | null>(null)
  const save = useSaveSnapshot()
  const toast = useToast()
  const changed = PROMPTS.some(({ key }) => draft[key] !== start[key])

  function submit(event: FormEvent) {
    event.preventDefault()
    setProblem(null)
    const reflection = Object.fromEntries(PROMPTS.map(({ key }) => [key, draft[key].trim()])) as Fields
    save.mutate(
      { week_start_date: monday, reflection },
      { onSuccess: () => toast('Reflection saved.'), onError: () => setProblem(SAVE_FAILED) },
    )
  }

  return (
    <section aria-label="Reflection" className="glass mt-3.5 px-4 pt-[19px] pb-4 lg:mt-4 lg:px-[23px] lg:pt-[24px] lg:pb-5">
      <h2 className="text-[20px] leading-[1.2] tracking-[-0.015em] lg:text-[26px]">Reflection</h2>
      <p className="mt-1 text-[13px] text-muted italic">Only you can see this.</p>
      <form onSubmit={submit} className="mt-4 grid gap-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PROMPTS.map(({ key, label, hint }) => (
            <TextareaField
              key={key}
              label={label}
              hint={hint}
              rows={3}
              maxLength={1000}
              value={draft[key]}
              onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
            />
          ))}
        </div>
        {problem && <FormProblem>{problem}</FormProblem>}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={save.isPending || !changed}>{save.isPending ? 'Saving' : 'Save reflection'}</Button>
          {!changed && saved && Object.values(saved).some(Boolean) && <span className="text-xs text-muted italic">Saved</span>}
        </div>
      </form>
    </section>
  )
}

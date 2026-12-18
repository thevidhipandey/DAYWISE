import { useState } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { FormProblem } from './FormProblem'

type Props = {
  title: string
  body: string
  /** Each choice runs, then closes the dialog. */
  actions: { label: string; run: () => Promise<unknown> | void }[]
  cancel?: string
  onClose: () => void
}

export function ConfirmDialog({ title, body, actions, cancel = 'Keep it', onClose }: Props) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function choose(run: Props['actions'][number]['run']) {
    setBusy(true)
    setFailed(false)
    try {
      await run()
      onClose()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <Dialog label={title} onClose={onClose} className="max-w-[420px]">
      <div className="grid gap-4 px-5 pt-2 pb-5">
        <p className="text-muted">{body}</p>
        {failed && <FormProblem>That did not save. Check your connection and try again.</FormProblem>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="glass" onClick={onClose} disabled={busy}>{cancel}</Button>
          {actions.map(({ label, run }) => (
            <Button key={label} onClick={() => choose(run)} disabled={busy}>{label}</Button>
          ))}
        </div>
      </div>
    </Dialog>
  )
}

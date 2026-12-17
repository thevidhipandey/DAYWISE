import { useState, type FormEvent } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { useAuth } from '@/features/auth/AuthProvider'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'
import { useProfile } from './ProfileProvider'
import { useThemePreference } from './useThemePreference'

export function AccountPage() {
  const { session } = useAuth()
  const { profile, error, updateProfile } = useProfile()
  const { theme, chooseTheme } = useThemePreference()
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setStatus('saving')
    const ok = await updateProfile({
      display_name: String(form.get('name')).trim(),
      timezone: String(form.get('timezone')),
    })
    setStatus(ok ? 'saved' : 'failed')
  }

  return (
    <>
      <PageHeader eyebrow="Your workspace" title="Account" subtitle="The details behind your days." />
      <section className="glass grid max-w-[620px] gap-6 p-6">
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium">Appearance</legend>
          <div className="flex gap-2">
            {(['light', 'dark'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={theme === option}
                onClick={() => chooseTheme(option)}
                className={cn(
                  'h-[39px] rounded-control border border-edge px-4 text-[13px] font-medium capitalize',
                  theme === option ? 'bg-selected text-selected-ink' : 'bg-control',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>

        {error && <p role="alert">Your profile did not load. Refresh the page to try again.</p>}
        {profile && (
          <form onSubmit={save} className="grid gap-4">
            <Field label="Name" name="name" defaultValue={profile.display_name ?? ''} maxLength={80} required />
            <div className="grid gap-1.5">
              <label htmlFor="timezone" className="text-[13px] font-medium">Time zone</label>
              <select
                id="timezone"
                name="timezone"
                defaultValue={profile.timezone}
                className="h-11 w-full rounded-control border border-hairline bg-control px-3 text-base [&>option]:bg-popover"
              >
                {[...new Set([profile.timezone, 'UTC', ...Intl.supportedValuesOf('timeZone')])].map((zone) => (
                  <option key={zone}>{zone}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-4">
              <Button type="submit" disabled={status === 'saving'}>Save changes</Button>
              <span role="status" className="text-[13px] text-muted italic">
                {status === 'saved' && 'Saved.'}
                {status === 'failed' && 'That did not save. Check your connection and try again.'}
              </span>
            </div>
          </form>
        )}

        {session ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-5">
            <span className="text-[13px] break-all text-muted italic">{session.user.email}</span>
            <Button variant="glass" onClick={() => supabase?.auth.signOut({ scope: 'local' })}>Sign out</Button>
          </div>
        ) : (
          <p className="text-muted italic">Your name, time zone and sign-out appear here once Supabase is connected.</p>
        )}
      </section>
    </>
  )
}

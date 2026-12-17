import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { PageLoader } from '@/components/ui/PageLoader'
import { googleAuthEnabled } from '@/lib/supabase'
import { AuthLayout } from './AuthLayout'
import { useAuth } from './AuthProvider'
import { useAuthRequest } from './useAuthRequest'

const MIN_PASSWORD = 8

function AuthForm(props: {
  action: string
  pending: boolean
  error: string | null
  onSubmit: (values: Record<string, string>) => void
  children: ReactNode
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    props.onSubmit(Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>)
  }
  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      {props.children}
      {props.error && (
        <p role="alert" className="rounded-control bg-high px-3.5 py-2.5 text-[13px] text-high-ink">
          {props.error}
        </p>
      )}
      <Button type="submit" disabled={props.pending} className="h-11! w-full">
        {props.pending ? 'One moment' : props.action}
      </Button>
    </form>
  )
}

const link = 'font-medium text-ink underline underline-offset-4'
const emailField = <Field label="Email" name="email" type="email" autoComplete="email" required />
const newPasswordField = (
  <Field
    label="Password"
    name="password"
    type="password"
    autoComplete="new-password"
    minLength={MIN_PASSWORD}
    hint={`At least ${MIN_PASSWORD} characters.`}
    required
  />
)

function GoogleButton() {
  const { pending, error, run } = useAuthRequest()
  if (!googleAuthEnabled) return null
  const signIn = () =>
    run((client) => client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } }))
  return (
    <div className="mt-3 grid gap-2">
      <Button variant="glass" className="h-11! w-full" disabled={pending} onClick={signIn}>
        Continue with Google
      </Button>
      {error && <p role="alert" className="text-[13px]">{error}</p>}
    </div>
  )
}

export function SignInPage() {
  const { pending, error, run } = useAuthRequest()
  return (
    <AuthLayout
      title="Welcome back."
      subtitle="Pick up where you left off."
      footer={<>New to daywise.? <Link to="/sign-up" className={link}>Create an account</Link></>}
    >
      <AuthForm
        action="Sign in"
        pending={pending}
        error={error}
        onSubmit={({ email, password }) => run((client) => client.auth.signInWithPassword({ email, password }))}
      >
        {emailField}
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Link to="/forgot-password" className={`${link} justify-self-start text-[13px]`}>
          Forgot your password?
        </Link>
      </AuthForm>
      <GoogleButton />
    </AuthLayout>
  )
}

export function SignUpPage() {
  const { pending, error, run } = useAuthRequest()
  const [sentTo, setSentTo] = useState<string | null>(null)

  if (sentTo) {
    return (
      <AuthLayout
        title="Check your inbox."
        subtitle="One last step."
        footer={<Link to="/sign-in" className={link}>Back to sign in</Link>}
      >
        <p>We sent a confirmation link to {sentTo}. Open it to finish setting up your account.</p>
      </AuthLayout>
    )
  }

  async function signUp({ name, email, password }: Record<string, string>) {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const ok = await run((client) =>
      client.auth.signUp({
        email,
        password,
        options: { data: { display_name: name.trim(), timezone }, emailRedirectTo: location.origin },
      }),
    )
    // With email confirmation off, the new session redirects away before this shows.
    if (ok) setSentTo(email)
  }

  return (
    <AuthLayout
      title="Make room."
      subtitle="A calmer place for your days."
      footer={<>Already have an account? <Link to="/sign-in" className={link}>Sign in</Link></>}
    >
      <AuthForm action="Create account" pending={pending} error={error} onSubmit={signUp}>
        <Field label="Name" name="name" autoComplete="given-name" maxLength={80} required />
        {emailField}
        {newPasswordField}
      </AuthForm>
      <GoogleButton />
    </AuthLayout>
  )
}

export function ForgotPasswordPage() {
  const { pending, error, run } = useAuthRequest()
  const [sent, setSent] = useState(false)

  async function sendLink({ email }: Record<string, string>) {
    const redirectTo = `${location.origin}/reset-password`
    if (await run((client) => client.auth.resetPasswordForEmail(email, { redirectTo }))) setSent(true)
  }

  return (
    <AuthLayout
      title="Reset password."
      subtitle="It happens to everyone."
      footer={<Link to="/sign-in" className={link}>Back to sign in</Link>}
    >
      {sent ? (
        <p role="status">If that email has an account, a reset link is on its way.</p>
      ) : (
        <AuthForm action="Send reset link" pending={pending} error={error} onSubmit={sendLink}>
          {emailField}
        </AuthForm>
      )}
    </AuthLayout>
  )
}

/** Opened from the emailed link, which signs the person in before this page loads. */
export function ResetPasswordPage() {
  const { status } = useAuth()
  const { pending, error, run } = useAuthRequest()
  const navigate = useNavigate()
  if (status === 'loading') return <PageLoader />

  async function savePassword({ password }: Record<string, string>) {
    if (await run((client) => client.auth.updateUser({ password }))) navigate('/', { replace: true })
  }

  return (
    <AuthLayout title="New password." subtitle="Choose something you will remember.">
      {status === 'signed-in' ? (
        <AuthForm action="Save password" pending={pending} error={error} onSubmit={savePassword}>
          {newPasswordField}
        </AuthForm>
      ) : (
        <p>
          This reset link has expired or was already used.{' '}
          <Link to="/forgot-password" className={link}>Send a new one</Link>
        </p>
      )}
    </AuthLayout>
  )
}

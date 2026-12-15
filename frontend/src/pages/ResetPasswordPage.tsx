import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { DecaspireLogo } from '../components/DecaspireLogo'
import { FormError, FormSuccess, SubmitButton, TextField } from '../components/FormField'

export function ResetPasswordPage() {
  const { resetPassword } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await resetPassword(token, password)
      setDone(true)
      setTimeout(() => navigate('/login'), 1500)
    } catch (err) {
      // The server returns a field-level message for a weak password and a
      // plain "invalid or expired" one for a dead link — show whichever it was.
      const data = (err as { response?: { data?: { error?: string; details?: { fieldErrors?: Record<string, string[]> } } } })
        .response?.data
      const field = data?.details?.fieldErrors && Object.values(data.details.fieldErrors).flat()[0]
      setError(field ?? 'This link is invalid or has expired. Request a new reset link and try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
              <div className="flex justify-center">
          <DecaspireLogo size={56} />
        </div>
      <h1 className="mt-6 text-center text-2xl font-semibold">Set a new password</h1>
      {done ? (
        <FormSuccess className="mt-6 text-ink-soft">Password reset. Redirecting to sign in…</FormSuccess>
      ) : (
        <form onSubmit={submit} className="mt-8 grid gap-6">
          <TextField
            label="New password"
            name="new-password"
            type="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p className="-mt-3 text-xs text-ink-soft">At least 10 characters, with upper- and lower-case letters and a number.</p>
          <FormError message={error} className="text-sm" />
          <div className="[&>button]:w-full">
            <SubmitButton busy={sending}>{sending ? 'Resetting…' : 'Reset password'}</SubmitButton>
          </div>
        </form>
      )}
    </main>
  )
}

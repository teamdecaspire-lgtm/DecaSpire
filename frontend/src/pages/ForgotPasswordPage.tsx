import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { DecaspireLogo } from '../components/DecaspireLogo'
import { FormError, FormSuccess, SubmitButton, TextField } from '../components/FormField'

export function ForgotPasswordPage() {
  const { forgotPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await forgotPassword(email)
      setSent(true)
    } catch {
      setError('Could not send the reset link. Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
              <div className="flex justify-center">
          <DecaspireLogo size={56} />
        </div>
      <h1 className="mt-6 text-center text-2xl font-semibold">Reset password</h1>
      {sent ? (
        <FormSuccess className="mt-6 text-ink-soft">
          If that email has an account, a reset link has been sent.
        </FormSuccess>
      ) : (
        <form onSubmit={submit} className="mt-8 grid gap-6">
          <TextField
            label="Email"
            name="email"
            type="email"
            required
            autoComplete="username"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <FormError message={error} className="text-sm" />
          <div className="[&>button]:w-full">
            <SubmitButton busy={sending}>{sending ? 'Sending…' : 'Send reset link'}</SubmitButton>
          </div>
        </form>
      )}
      <Link to="/login" className="mt-6 text-center text-sm text-ink-soft underline underline-offset-2">
        Back to sign in
      </Link>
    </main>
  )
}

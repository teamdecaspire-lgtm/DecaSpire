import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { DecaspireLogo } from '../components/DecaspireLogo'
import { FormError, SubmitButton, TextField } from '../components/FormField'

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await login(email, password)
      navigate('/')
    } catch {
      setError('Incorrect email or password. Check them and try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <div className="flex justify-center">
        <DecaspireLogo size={56} />
      </div>
      <h1 className="mt-6 text-center text-2xl font-semibold">Decaspire Studio</h1>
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
        <TextField
          label="Password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <FormError message={error} className="text-sm" />
        <SubmitButton busy={sending}>Sign in</SubmitButton>
      </form>
      <Link to="/forgot-password" className="mt-6 text-center text-sm text-ink-soft underline underline-offset-2">
        Forgot password?
      </Link>
    </main>
  )
}

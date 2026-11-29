import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AuthLayout, FormError } from '../components/AuthLayout'
import { Button, Field, IconButton } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { usingEmulators } from '../firebase'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setBusy(true)
    try {
      await login(email, password)
      // PublicOnlyRoute redirects to /app once the auth state changes.
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome"
      emphasis="back."
      subtitle="Log in to see your tasks and deadlines."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-accent underline-offset-2 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <FormError>{error}</FormError>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Email">
          {(p) => (
            <input
              {...p}
              type="email"
              className="field"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@student.upm.edu.my"
              required
            />
          )}
        </Field>
        <Field label="Password">
          {(p) => (
            <div className="relative">
              <input
                {...p}
                type={show ? 'text' : 'password'}
                className="field pr-12"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <IconButton
                label={show ? 'Hide password' : 'Show password'}
                onClick={() => setShow((s) => !s)}
                className="absolute inset-y-0 right-0 h-full"
              >
                {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
              </IconButton>
            </div>
          )}
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-semibold text-accent underline-offset-2 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Log in
        </Button>
      </form>
      {usingEmulators && (
        <p className="mt-6 rounded-xl bg-soft px-4 py-3 text-xs text-fg-muted">
          <strong className="text-accent">Emulator mode.</strong> After <code>npm run seed</code>, try{' '}
          <code>studentA@test.com</code> / <code>password123</code>.
        </p>
      )}
    </AuthLayout>
  )
}

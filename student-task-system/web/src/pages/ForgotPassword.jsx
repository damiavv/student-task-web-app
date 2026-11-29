import { useState } from 'react'
import { MailCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AuthLayout, FormError } from '../components/AuthLayout'
import { Button, Field } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { isValidEmail } from '../lib/validation'

export default function ForgotPassword() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.')
      return
    }
    setBusy(true)
    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your"
      emphasis="password."
      subtitle="We'll email you a link to choose a new one."
      footer={
        <Link to="/login" className="font-semibold text-accent underline-offset-2 hover:underline">
          Back to log in
        </Link>
      }
    >
      {sent ? (
        <div className="flex flex-col items-center text-center" role="status">
          <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-ok-soft text-ok">
            <MailCheck className="size-7" aria-hidden />
          </span>
          {/* Same message whether or not the account exists. */}
          <p className="font-semibold text-fg">Check your inbox</p>
          <p className="mt-1.5 text-sm text-fg-muted">
            If an account exists for <span className="font-medium text-fg">{email.trim()}</span>, we've sent a reset link.
          </p>
        </div>
      ) : (
        <>
          <FormError>{error}</FormError>
          <form onSubmit={submit} className="space-y-5" noValidate>
            <Field label="Email">
              {(p) => (
                <input
                  {...p}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="field"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              )}
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={busy}>
              Send reset link
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  )
}

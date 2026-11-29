import { useState } from 'react'
import { Check, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AuthLayout, FormError } from '../components/AuthLayout'
import { Button, Field, cn } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { LIMITS, isValidEmail, passwordChecks } from '../lib/validation'

export default function Register() {
  const { register } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const checks = passwordChecks(form.password)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    const errs = {}
    if (!form.name.trim()) errs.name = 'Tell us what to call you.'
    else if (form.name.trim().length > LIMITS.displayName) errs.name = `At most ${LIMITS.displayName} characters.`
    if (!isValidEmail(form.email)) errs.email = 'Enter a valid email address.'
    if (!checks.every((c) => c.ok)) errs.password = 'Password needs 8+ characters with a letter and a number.'
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setBusy(true)
    try {
      await register(form.name, form.email, form.password)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Make your semester"
      emphasis="calmer."
      subtitle="Create a free account. Your tasks stay private to you."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-accent underline-offset-2 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <FormError>{error}</FormError>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Your name" error={errors.name}>
          {(p) => (
            <input {...p} className="field" autoComplete="name" value={form.name} onChange={set('name')} maxLength={LIMITS.displayName} />
          )}
        </Field>
        <Field label="Email" error={errors.email}>
          {(p) => (
            <input {...p} type="email" inputMode="email" className="field" autoComplete="email" value={form.email} onChange={set('email')} />
          )}
        </Field>
        <Field label="Password" error={errors.password}>
          {(p) => (
            <input {...p} type="password" className="field" autoComplete="new-password" value={form.password} onChange={set('password')} />
          )}
        </Field>
        <ul className="-mt-2 grid gap-1 text-sm" aria-label="Password requirements">
          {checks.map((c) => (
            <li key={c.label} className={cn('flex items-center gap-2', c.ok ? 'text-ok' : 'text-fg-muted')}>
              {c.ok ? <Check className="size-4" aria-hidden /> : <Circle className="size-3.5" aria-hidden />}
              {c.label}
              <span className="sr-only">{c.ok ? '(met)' : '(not met)'}</span>
            </li>
          ))}
        </ul>
        <Field label="Confirm password" error={errors.confirm}>
          {(p) => (
            <input {...p} type="password" className="field" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
          )}
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}

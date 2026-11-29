import { Link } from 'react-router-dom'
import { Logo } from './Logo'

/** Centered card on cream for login / register / reset. */
export function AuthLayout({ title, emphasis, subtitle, children, footer }) {
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="px-5 py-5 md:px-8">
        <Link to="/" className="inline-block rounded-lg text-fg" aria-label="Calm Planner home">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-4 pb-16 md:items-center md:pt-0">
        <div className="w-full max-w-md">
          <div className="card p-6 md:p-9">
            <h1 className="text-3xl font-semibold text-fg">
              {title} {emphasis && <em className="emph">{emphasis}</em>}
            </h1>
            {subtitle && <p className="mt-2 text-fg-muted">{subtitle}</p>}
            <div className="mt-7">{children}</div>
          </div>
          {footer && <p className="mt-6 text-center text-sm text-fg-muted">{footer}</p>}
        </div>
      </main>
    </div>
  )
}

export function FormError({ children }) {
  if (!children) return null
  return (
    <div role="alert" className="mb-5 rounded-xl border border-bad/30 bg-bad-soft px-4 py-3 text-sm font-medium text-bad">
      {children}
    </div>
  )
}

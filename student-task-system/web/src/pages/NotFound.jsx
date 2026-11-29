import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-page px-6 text-center">
      <div>
        <Link to="/" className="mb-10 inline-block rounded-lg text-fg" aria-label="Calm Planner home">
          <Logo />
        </Link>
        <h1 className="text-4xl font-semibold text-fg">
          This page took a <em className="emph">study break.</em>
        </h1>
        <p className="mt-3 text-fg-muted">We couldn't find what you were looking for.</p>
        <Link
          to="/"
          className="mt-8 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-semibold text-on-primary hover:bg-primary-hover"
        >
          Go home
        </Link>
      </div>
    </main>
  )
}

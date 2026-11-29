import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  KanbanSquare,
  ListChecks,
  Lock,
  Plus,
  Sparkles,
  Timer,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { cn } from '../components/ui'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  {
    icon: CalendarDays,
    title: 'Every deadline in one view',
    body: 'Assignments, quizzes, labs and exams on a dashboard, a calendar and a board. See what matters today without digging.',
  },
  {
    icon: ListChecks,
    title: 'Break big work into steps',
    body: 'Add subtasks to a project, estimate the time, and watch the progress bar fill as you tick things off.',
  },
  {
    icon: Timer,
    title: 'Focus timer built in',
    body: 'Start a 25-minute session on any task. Finished sessions add up into a weekly study-time total.',
  },
  {
    icon: Lock,
    title: 'Private by design',
    body: 'Your tasks are visible to you alone. Every change is checked on the server before it is saved.',
  },
]

const STEPS = [
  { title: 'Create your account', body: 'Sign up with your email in under a minute.' },
  { title: 'Add what’s coming up', body: 'Drop in tasks with a subject, due date and priority.' },
  { title: 'Work through it calmly', body: 'Follow Today and This week, and let reminders nudge you.' },
]

const FAQ = [
  {
    q: 'Is it free?',
    a: 'Yes. It is a student project for SSE3308 at UPM and there is nothing to pay.',
  },
  {
    q: 'Can other people see my tasks?',
    a: 'No. Each task is tied to your account. The database refuses to show it to anyone else, and the server rejects changes from anyone who is not the owner.',
  },
  {
    q: 'Does it work on my phone?',
    a: 'Yes. The layout adapts to phones, tablets and laptops, with a bottom tab bar on small screens.',
  },
  {
    q: 'Will I get reminders?',
    a: 'A banner appears for anything due in the next 24 hours. You can also turn on browser notifications from your profile.',
  },
]

function DashboardMockup() {
  const rows = [
    { t: 'Lab 4: React state', s: 'SSE3308', due: 'Due tomorrow', tone: 'warn', tag: 'tag-0' },
    { t: 'Normalisation quiz', s: 'SSE3301', due: 'Due in 3 days', tone: 'warn', tag: 'tag-2' },
    { t: 'Requirements report', s: 'SSE3304', due: 'Overdue by 1 day', tone: 'bad', tag: 'tag-1' },
    { t: 'Read chapter 6', s: 'SSE3304', due: 'Done', tone: 'ok', tag: 'tag-1', done: true },
  ]
  const tone = { warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad', ok: 'bg-ok-soft text-ok' }
  return (
    <div className="relative mx-auto mt-14 max-w-5xl px-2 md:mt-20" aria-hidden>
      {/* Laptop */}
      <div className="rounded-[1.75rem] border border-line bg-card p-2.5 shadow-lift md:p-3">
        <div className="flex overflow-hidden rounded-2xl border border-line bg-page">
          <div className="hidden w-44 shrink-0 flex-col gap-1 bg-sidebar p-3 text-sidebar-fg sm:flex">
            <Logo inverted showText={false} className="mb-4" />
            {['Dashboard', 'Tasks', 'Calendar', 'Board', 'Profile'].map((n, i) => (
              <span key={n} className={cn('rounded-lg px-2.5 py-2 text-xs font-semibold', i === 0 ? 'bg-white/15' : 'text-sidebar-muted')}>
                {n}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1 p-4 text-left md:p-6">
            <p className="font-serif text-xl font-semibold text-fg md:text-2xl">
              Hi, <em className="text-accent italic">Aisyah</em>.
            </p>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[
                ['12', 'Total'],
                ['5', 'Done'],
                ['7', 'Pending'],
                ['1', 'Overdue'],
              ].map(([v, l]) => (
                <div key={l} className="rounded-xl border border-line bg-card p-2 md:p-3">
                  <p className="font-serif text-lg font-semibold text-fg md:text-2xl">{v}</p>
                  <p className="text-[10px] font-medium text-fg-muted md:text-xs">{l}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {rows.map((r) => (
                <div key={r.t} className="flex items-center gap-2.5 rounded-xl border border-line bg-card p-2.5">
                  <span className={cn('grid size-4 shrink-0 place-items-center rounded-full border-2', r.done ? 'border-primary bg-primary' : 'border-burgundy-300')}>
                    {r.done && <CheckCircle2 className="size-3 text-on-primary" />}
                  </span>
                  <span className={cn('min-w-0 flex-1 truncate text-xs font-semibold text-fg md:text-sm', r.done && 'text-fg-muted line-through')}>{r.t}</span>
                  <span className={cn(r.tag, 'hidden rounded-full bg-[var(--tag-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--tag-fg)] md:inline')}>{r.s}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap', tone[r.tone])}>{r.due}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* Phone */}
      <div className="absolute -right-1 -bottom-10 hidden w-44 rounded-[2rem] border border-line bg-card p-2 shadow-lift md:block lg:-right-8">
        <div className="overflow-hidden rounded-[1.5rem] border border-line bg-page p-3 text-left">
          <p className="font-serif text-sm font-semibold text-fg">Today</p>
          {['Lab 4: React state', 'Group meeting'].map((t) => (
            <div key={t} className="mt-2 rounded-lg border border-line bg-card p-2 text-[11px] font-semibold text-fg">
              {t}
              <span className="mt-1 block w-fit rounded-full bg-warn-soft px-1.5 text-[9px] text-warn">5:00 PM</span>
            </div>
          ))}
          <div className="mt-3 flex justify-around border-t border-line pt-2 text-fg-muted">
            <CalendarDays className="size-4" />
            <span className="grid size-6 place-items-center rounded-lg bg-primary text-on-primary">
              <Plus className="size-3.5" />
            </span>
            <KanbanSquare className="size-4" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  const { user } = useAuth()
  const primaryCta = user ? { to: '/app', label: 'Open your planner' } : { to: '/register', label: 'Start planning — free' }

  return (
    <div className="min-h-dvh bg-page text-fg">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-page/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:h-18">
          <Link to="/" className="rounded-lg" aria-label="Calm Planner home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-fg-muted md:flex" aria-label="Page sections">
            <a href="#features" className="hover:text-fg">Features</a>
            <a href="#how" className="hover:text-fg">How it works</a>
            <a href="#faq" className="hover:text-fg">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            {!user && (
              <Link to="/login" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-fg hover:bg-soft">
                Log in
              </Link>
            )}
            <Link
              to={primaryCta.to}
              className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary shadow-sm hover:bg-primary-hover"
            >
              {user ? 'Open app' : 'Sign up'}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="overflow-hidden px-5 pt-14 pb-24 text-center md:pt-24 md:pb-32">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-accent shadow-soft">
            <Sparkles className="size-3.5" aria-hidden /> Built for busy university semesters
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight md:text-7xl">
            Your semester, in <em className="emph">one calm place.</em>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-fg-muted">
            Keep every assignment, quiz and exam in a planner that tells you what to do next, and keeps your work private to you.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to={primaryCta.to}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-6 font-semibold text-on-primary shadow-lift hover:bg-primary-hover"
            >
              {primaryCta.label} <ArrowRight className="size-4" aria-hidden />
            </Link>
            <a href="#how" className="inline-flex min-h-12 items-center rounded-xl px-5 font-semibold text-fg hover:bg-soft">
              See how it works
            </a>
          </div>
          <DashboardMockup />
        </section>

        <section id="features" className="scroll-mt-20 px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <h2 className="mx-auto max-w-2xl text-center text-4xl font-semibold md:text-5xl">
              Less juggling, <em className="emph">more doing.</em>
            </h2>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <article key={title} className="card p-6">
                  <span className="grid size-11 place-items-center rounded-xl bg-soft text-accent">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-fg-muted">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-20 bg-card px-5 py-20 md:py-28">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-4xl font-semibold md:text-5xl">
              How it <em className="emph">works</em>
            </h2>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl border border-line bg-page p-6">
                  <span className="font-serif text-4xl font-semibold text-accent italic">{i + 1}</span>
                  <h3 className="mt-3 text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm text-fg-muted">{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-semibold text-fg-muted">
              <span className="inline-flex items-center gap-2"><BellRing className="size-4 text-accent" aria-hidden /> 24-hour reminders</span>
              <span className="inline-flex items-center gap-2"><KanbanSquare className="size-4 text-accent" aria-hidden /> Kanban board</span>
              <span className="inline-flex items-center gap-2"><Timer className="size-4 text-accent" aria-hidden /> Study-time tracking</span>
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-20 px-5 py-20 md:py-28">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-4xl font-semibold md:text-5xl">
              Questions, <em className="emph">answered</em>
            </h2>
            <div className="mt-10 space-y-3">
              {FAQ.map((f) => (
                <details key={f.q} className="card group p-0">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <Plus className="size-5 shrink-0 text-accent transition-transform duration-200 group-open:rotate-45" aria-hidden />
                  </summary>
                  <p className="px-5 pb-5 text-fg-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 md:pb-28">
          <div className="mx-auto max-w-5xl rounded-3xl bg-sidebar px-6 py-14 text-center text-sidebar-fg md:py-20">
            <h2 className="text-4xl font-semibold md:text-5xl">
              Ready for a <em className="italic">calmer</em> semester?
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sidebar-muted">Set up your planner in a minute. Your future self will thank you around week 10.</p>
            <Link
              to={primaryCta.to}
              className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-6 font-semibold text-burgundy-700 hover:bg-burgundy-50 dark:bg-burgundy-200 dark:text-burgundy-900"
            >
              {primaryCta.label} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-fg-muted md:flex-row">
          <Logo />
          <p>A student project for SSE3308 Web Application Development, UPM.</p>
        </div>
      </footer>
    </div>
  )
}

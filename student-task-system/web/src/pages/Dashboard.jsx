import { AlertTriangle, CalendarRange, CheckCircle2, CircleDashed, Layers, Plus, Sparkles, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState, ProgressRing, SectionTitle, StatCard, TaskListSkeleton } from '../components/bits'
import { FocusCard } from '../components/FocusTimer'
import { ReminderBanner } from '../components/ReminderBanner'
import { TaskList } from '../components/TaskItem'
import { Button, SubjectTag } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useTaskSheet } from '../context/TaskSheetContext'
import { useNow } from '../hooks/useNow'
import { useTasks } from '../hooks/useTasks'
import { endOfDay, endOfWeek, formatDate, formatWeekday, greetingFor, isOverdue, isSameDay, startOfWeek } from '../lib/dates'
import { subjectTag } from '../lib/subjects'

export default function Dashboard() {
  const { displayName } = useAuth()
  const { tasks, loading, error, subjects } = useTasks()
  const { openNew } = useTaskSheet()
  const now = useNow()

  const total = tasks.length
  const completed = tasks.filter((t) => t.completed).length
  const pending = total - completed
  const overdue = tasks.filter((t) => isOverdue(t, now))
  const today = tasks.filter((t) => !t.completed && t.dueDate && isSameDay(t.dueDate, now) && t.dueDate >= now)
  const thisWeek = tasks.filter(
    (t) => !t.completed && t.dueDate && t.dueDate > endOfDay(now) && t.dueDate <= endOfWeek(now),
  )
  // Open tasks due after this week, then ones with no due date (already sorted by due date).
  const later = tasks.filter((t) => !t.completed && (!t.dueDate || t.dueDate > endOfWeek(now)))
  const weekStart = startOfWeek(now)
  const doneThisWeek = tasks.filter((t) => t.completedAt && t.completedAt >= weekStart).length
  const pct = total ? (completed / total) * 100 : 0
  const firstName = displayName.split(' ')[0]

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-fg-muted">
            {formatWeekday(now)}, {formatDate(now, { month: 'long' })}
          </p>
          <h1 className="mt-1 text-3xl leading-tight font-semibold text-fg md:text-4xl">
            Hi, <em className="emph">{firstName}</em>.
          </h1>
          <p className="mt-2 text-fg-muted">
            {greetingFor(now)}.{' '}
            {loading
              ? 'Gathering your tasks…'
              : pending === 0
                ? 'Everything is done. Take a breath.'
                : `You have ${pending} open task${pending === 1 ? '' : 's'}${overdue.length ? `, ${overdue.length} overdue` : ''}.`}
          </p>
        </div>
        <Button onClick={() => openNew()} className="max-md:hidden">
          <Plus className="size-4" aria-hidden /> New task
        </Button>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-bad/30 bg-bad-soft p-4 text-sm font-medium text-bad">
          {error}
        </div>
      )}

      {!loading && <ReminderBanner tasks={tasks} now={now} />}

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <StatCard icon={Layers} label="Total tasks" value={loading ? '–' : total} />
        <StatCard icon={CheckCircle2} label="Completed" value={loading ? '–' : completed} tone="ok" />
        <StatCard icon={CircleDashed} label="Pending" value={loading ? '–' : pending} tone="warn" />
        <StatCard icon={AlertTriangle} label="Overdue" value={loading ? '–' : overdue.length} tone="bad" />
      </section>

      <div className="mt-6 grid gap-4 md:mt-8 md:grid-cols-2 xl:grid-cols-1">
        <section className="card flex items-center gap-5 p-5" aria-label="Overall progress">
          <ProgressRing value={pct} size={112} label={`${Math.round(pct)}% of all tasks complete`} />
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-fg">Overall progress</h2>
            <p className="mt-1 text-sm text-fg-muted">
              {completed} of {total} tasks done.
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
              <Sparkles className="size-4" aria-hidden />
              {doneThisWeek} finished this week
            </p>
          </div>
        </section>
        <FocusCard className="xl:hidden" />
      </div>

      {loading ? (
        <div className="mt-8">
          <TaskListSkeleton rows={3} />
        </div>
      ) : total === 0 ? (
        <EmptyState
          className="mt-8"
          icon={Sparkles}
          title="A fresh, empty page"
          action={
            <Button onClick={() => openNew()}>
              <Plus className="size-4" aria-hidden /> Add your first task
            </Button>
          }
        >
          Add an assignment, quiz or exam and it will show up here with a countdown to its due date.
        </EmptyState>
      ) : (
        <div className="mt-8 space-y-8">
          {overdue.length > 0 && (
            <section aria-labelledby="overdue-h">
              <SectionTitle count={overdue.length}>
                <span id="overdue-h" className="flex items-center gap-2">
                  <AlertTriangle className="size-5 text-bad" aria-hidden /> Overdue
                </span>
              </SectionTitle>
              <TaskList tasks={overdue} now={now} />
            </section>
          )}

          <section aria-labelledby="today-h">
            <SectionTitle count={today.length}>
              <span id="today-h" className="flex items-center gap-2">
                <Sun className="size-5 text-accent" aria-hidden /> Today
              </span>
            </SectionTitle>
            {today.length ? (
              <TaskList tasks={today} now={now} />
            ) : (
              <EmptyState compact title="Nothing else due today">
                A good moment to get ahead on something for later this week.
              </EmptyState>
            )}
          </section>

          <section aria-labelledby="week-h">
            <SectionTitle
              count={thisWeek.length}
              action={
                <Link to="/app/tasks" className="min-h-11 content-center text-sm font-semibold text-accent hover:underline">
                  View all tasks
                </Link>
              }
            >
              <span id="week-h" className="flex items-center gap-2">
                <CalendarRange className="size-5 text-accent" aria-hidden /> Due this week
              </span>
            </SectionTitle>
            {thisWeek.length ? (
              <TaskList tasks={thisWeek} now={now} />
            ) : (
              <EmptyState compact title="The rest of the week is clear">
                Nothing else is due before Sunday.
              </EmptyState>
            )}
          </section>

          {later.length > 0 && (
            <section aria-labelledby="later-h">
              <SectionTitle
                count={later.length}
                action={
                  later.length > 5 && (
                    <Link to="/app/tasks" className="min-h-11 content-center text-sm font-semibold text-accent hover:underline">
                      See all {later.length}
                    </Link>
                  )
                }
              >
                <span id="later-h" className="flex items-center gap-2">
                  <Layers className="size-5 text-accent" aria-hidden /> Later
                </span>
              </SectionTitle>
              <TaskList tasks={later.slice(0, 5)} now={now} />
            </section>
          )}

          {subjects.length > 0 && (
            <section aria-labelledby="subjects-h">
              <SectionTitle>
                <span id="subjects-h">Subjects</span>
              </SectionTitle>
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <Link
                    key={s.name}
                    to={`/app/tasks?subject=${encodeURIComponent(s.name)}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-card px-3 text-sm font-semibold text-fg hover:shadow-soft"
                  >
                    <SubjectTag subject={s.name} tagClass={subjectTag(s.name)} />
                    <span className="text-fg-muted">{s.count}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, BellOff, CheckCircle2, Flame, KeyRound, LogOut, Monitor, Moon, Sun, Timer } from 'lucide-react'
import { PageHeader, StatCard } from '../components/bits'
import { Button, Card, Field, SegmentedControl } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import { useNow } from '../hooks/useNow'
import { useReminders } from '../hooks/useReminders'
import { useTasks } from '../hooks/useTasks'
import { addDays, dayKey, formatWeekday, startOfDay, startOfWeek } from '../lib/dates'
import { LIMITS } from '../lib/validation'

/** Consecutive days (ending today, or yesterday if nothing yet today) with at least one task completed. */
function completionStreak(tasks, now) {
  const days = new Set(tasks.filter((t) => t.completedAt).map((t) => dayKey(t.completedAt)))
  let cursor = startOfDay(now)
  if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1)
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

function formatMinutes(min) {
  if (min < 60) return `${min}m`
  const h = Math.floor(min / 60)
  return min % 60 ? `${h}h ${min % 60}m` : `${h}h`
}

function WeekBars({ tasks, daily, now }) {
  const start = startOfWeek(now)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const data = days.map((d) => ({
    d,
    done: tasks.filter((t) => t.completedAt && dayKey(t.completedAt) === dayKey(d)).length,
    minutes: daily?.[dayKey(d)] ?? 0,
  }))
  const maxDone = Math.max(1, ...data.map((x) => x.done))
  return (
    <div className="mt-6">
      <p className="mb-3 text-sm font-semibold text-fg">Tasks completed each day</p>
      <div className="flex items-end gap-2" role="img" aria-label={data.map((x) => `${formatWeekday(x.d)}: ${x.done}`).join(', ')}>
        {data.map((x) => {
          const isToday = dayKey(x.d) === dayKey(now)
          return (
            <div key={dayKey(x.d)} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-xs font-semibold text-fg-muted">{x.done || ''}</span>
              <div className="flex h-24 w-full items-end">
                <div
                  className={`w-full rounded-t-lg ${x.done ? 'bg-primary' : 'bg-soft'} transition-[height] duration-300`}
                  style={{ height: `${Math.max(6, (x.done / maxDone) * 100)}%` }}
                />
              </div>
              <span className={`text-xs font-semibold ${isToday ? 'text-accent' : 'text-fg-muted'}`}>{formatWeekday(x.d, 'short')}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function Profile() {
  const { user, profile, displayName, updateName, resetPassword, logout } = useAuth()
  const { tasks } = useTasks()
  const { mode, setMode } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()
  const reminders = useReminders(tasks)
  const [name, setName] = useState(displayName)
  const [savingName, setSavingName] = useState(false)
  const [nameError, setNameError] = useState('')
  const [resetSent, setResetSent] = useState(false)

  const now = useNow()
  const weekStart = startOfWeek(now)
  const doneThisWeek = tasks.filter((t) => t.completedAt && t.completedAt >= weekStart).length
  const daily = profile?.dailyStudyMinutes ?? {}
  const minutesThisWeek = Array.from({ length: 7 }, (_, i) => daily[dayKey(addDays(weekStart, i))] ?? 0).reduce((a, b) => a + b, 0)
  const streak = completionStreak(tasks, now)

  async function saveName(e) {
    e.preventDefault()
    const n = name.trim()
    if (!n) return setNameError('Name cannot be empty.')
    if (n.length > LIMITS.displayName) return setNameError(`At most ${LIMITS.displayName} characters.`)
    setNameError('')
    setSavingName(true)
    try {
      await updateName(n)
      toast.success('Name updated.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSavingName(false)
    }
  }

  async function sendReset() {
    try {
      await resetPassword(user.email)
      setResetSent(true)
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function enableReminders() {
    const result = await reminders.enable()
    if (result === 'granted') toast.success('Reminders on. We’ll nudge you 24 hours before a deadline.')
    else if (result === 'denied') toast.error('Notifications are blocked in your browser settings.')
  }

  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <>
      <PageHeader title="Your" emphasis="profile" />

      <Card className="mb-6 flex items-center gap-4 p-5">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-primary font-serif text-2xl font-semibold text-on-primary" aria-hidden>
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate font-serif text-2xl font-semibold text-fg">{displayName}</p>
          <p className="truncate text-sm text-fg-muted">{user?.email}</p>
        </div>
      </Card>

      <section aria-labelledby="week-h" className="mb-6">
        <Card className="p-5 md:p-6">
          <h2 id="week-h" className="text-xl font-semibold text-fg">
            This week, <em className="emph">at a glance</em>
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard icon={CheckCircle2} label="Completed this week" value={doneThisWeek} tone="ok" />
            <StatCard icon={Timer} label="Study time this week" value={formatMinutes(minutesThisWeek)} />
            <StatCard icon={Flame} label="Day streak" value={streak} tone="warn" hint="Days in a row with a task done" />
            <StatCard icon={Timer} label="Total study time" value={formatMinutes(profile?.studyMinutesTotal ?? 0)} />
          </div>
          <WeekBars tasks={tasks} daily={daily} now={now} />
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 md:p-6">
          <h2 className="text-xl font-semibold text-fg">Details</h2>
          <form onSubmit={saveName} className="mt-4 space-y-4" noValidate>
            <Field label="Display name" error={nameError}>
              {(p) => <input {...p} className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.displayName} />}
            </Field>
            <Button type="submit" loading={savingName} disabled={name.trim() === displayName}>
              Save name
            </Button>
          </form>
        </Card>

        <Card className="p-5 md:p-6">
          <h2 className="text-xl font-semibold text-fg">Appearance</h2>
          <p className="mt-1 text-sm text-fg-muted">“System” follows your device setting.</p>
          <div className="mt-4">
            <SegmentedControl
              label="Theme"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'light', label: 'Light', icon: Sun },
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'system', label: 'System', icon: Monitor },
              ]}
            />
          </div>
        </Card>

        <Card className="p-5 md:p-6">
          <h2 className="text-xl font-semibold text-fg">Reminders</h2>
          <p className="mt-1 text-sm text-fg-muted">
            A browser notification when a task is due within 24 hours (while the app is open).
          </p>
          <div className="mt-4">
            {!reminders.supported ? (
              <p className="text-sm text-fg-muted">This browser does not support notifications.</p>
            ) : reminders.enabled ? (
              <Button variant="secondary" onClick={reminders.disable}>
                <BellOff className="size-4" aria-hidden /> Turn off reminders
              </Button>
            ) : reminders.permission === 'denied' ? (
              <p className="text-sm text-fg-muted">Notifications are blocked. Allow them in your browser’s site settings.</p>
            ) : (
              <Button onClick={enableReminders}>
                <Bell className="size-4" aria-hidden /> Enable reminders
              </Button>
            )}
          </div>
        </Card>

        <Card className="p-5 md:p-6">
          <h2 className="text-xl font-semibold text-fg">Account</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={sendReset} disabled={resetSent}>
              <KeyRound className="size-4" aria-hidden /> {resetSent ? 'Reset email sent' : 'Change password'}
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await logout()
                navigate('/login', { replace: true })
              }}
            >
              <LogOut className="size-4" aria-hidden /> Log out
            </Button>
          </div>
          {resetSent && <p className="mt-3 text-sm text-fg-muted">Check {user?.email} for a link to set a new password.</p>}
        </Card>
      </div>
    </>
  )
}

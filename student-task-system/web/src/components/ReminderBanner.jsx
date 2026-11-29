import { useState } from 'react'
import { BellRing, X } from 'lucide-react'
import { useTaskSheet } from '../context/TaskSheetContext'
import { useReminders } from '../hooks/useReminders'
import { formatTime, isDueWithin } from '../lib/dates'
import { Button, IconButton } from './ui'

const DAY = 24 * 60 * 60 * 1000

/** In-app banner for tasks due within the next 24 hours. */
export function ReminderBanner({ tasks, now }) {
  const { openTask } = useTaskSheet()
  const reminders = useReminders(tasks)
  const [hidden, setHidden] = useState(false)
  const soon = tasks.filter((t) => isDueWithin(t, DAY, now))

  if (hidden || soon.length === 0) return null

  return (
    <section
      aria-label="Due within 24 hours"
      className="mb-6 flex items-start gap-3 rounded-2xl border border-warn/30 bg-warn-soft p-4 md:items-center"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-warn">
        <BellRing className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-fg">
          {soon.length === 1 ? '1 task is' : `${soon.length} tasks are`} due in the next 24 hours
        </p>
        <p className="mt-0.5 text-sm text-fg">
          {soon.slice(0, 3).map((t, i) => (
            <span key={t.id}>
              {i > 0 && ' · '}
              <button type="button" onClick={() => openTask(t.id)} className="font-medium underline decoration-warn/50 underline-offset-2 hover:decoration-warn">
                {t.title}
              </button>{' '}
              <span className="text-warn">({formatTime(t.dueDate)})</span>
            </span>
          ))}
          {soon.length > 3 && ` and ${soon.length - 3} more`}
        </p>
      </div>
      {reminders.supported && !reminders.enabled && reminders.permission !== 'denied' && (
        <Button variant="secondary" size="sm" onClick={reminders.enable} className="hidden sm:inline-flex">
          Enable reminders
        </Button>
      )}
      <IconButton label="Hide reminder" onClick={() => setHidden(true)} className="-my-1 -mr-1">
        <X className="size-4" aria-hidden />
      </IconButton>
    </section>
  )
}

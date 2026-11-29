import { useState } from 'react'
import { CalendarClock, ListChecks, Timer } from 'lucide-react'
import { useTaskSheet } from '../context/TaskSheetContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { PRIORITY_MAP, TYPE_MAP } from '../lib/constants'
import { dueInfo } from '../lib/dates'
import { subjectTag } from '../lib/subjects'
import { CheckButton, cn, Pill, SubjectTag } from './ui'

const DUE_TONE = { overdue: 'bad', soon: 'warn', done: 'ok', normal: 'neutral', none: 'neutral' }
const PRIORITY_TONE = { high: 'bad', medium: 'warn', low: 'neutral' }

export function DueLabel({ task, now }) {
  const { label, tone } = dueInfo(task, now)
  return (
    <Pill tone={DUE_TONE[tone]}>
      <CalendarClock className="size-3.5" aria-hidden />
      {label}
    </Pill>
  )
}

export function PriorityPill({ priority }) {
  return <Pill tone={PRIORITY_TONE[priority]}>{PRIORITY_MAP[priority]?.label ?? priority} priority</Pill>
}

export function useToggleTask() {
  const toast = useToast()
  const [pending, setPending] = useState(() => new Set())
  const toggle = async (task) => {
    setPending((s) => new Set(s).add(task.id))
    try {
      const res = await api.toggleTask({ taskId: task.id })
      if (res?.completed) toast.success(`Nice — “${task.title}” is done.`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setPending((s) => {
        const next = new Set(s)
        next.delete(task.id)
        return next
      })
    }
  }
  return { toggle, isPending: (id) => pending.has(id) }
}

/** One task row. User text is rendered as plain text only (React escapes it; no HTML, no auto-links). */
export function TaskItem({ task, now, toggle, pending, compact = false }) {
  const { openTask } = useTaskSheet()
  const doneSubtasks = task.subtasks.filter((s) => s.done).length
  return (
    <li
      className={cn(
        'card flex items-start gap-3 transition-shadow duration-150 hover:shadow-lift',
        compact ? 'p-3' : 'p-4',
        task.completed && 'opacity-80',
      )}
    >
      <div className="pt-0.5 pl-0.5">
        <CheckButton
          checked={task.completed}
          disabled={pending}
          onChange={() => toggle(task)}
          label={task.completed ? `Mark “${task.title}” as not done` : `Mark “${task.title}” as done`}
        />
      </div>
      <button
        type="button"
        onClick={() => openTask(task.id)}
        className="min-w-0 flex-1 rounded-lg text-left"
        aria-label={`Open task: ${task.title}`}
      >
        <p
          className={cn(
            'font-semibold break-words text-fg',
            compact ? 'text-sm' : 'text-[15px]',
            task.completed && 'text-fg-muted line-through decoration-burgundy-300',
          )}
        >
          {task.title}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <DueLabel task={task} now={now} />
          {task.subject && <SubjectTag subject={task.subject} tagClass={subjectTag(task.subject)} />}
          {!compact && <Pill tone="neutral">{TYPE_MAP[task.type]?.label ?? 'Other'}</Pill>}
          {!compact && task.priority === 'high' && !task.completed && <PriorityPill priority="high" />}
          {task.status === 'in_progress' && <Pill tone="soft">In progress</Pill>}
          {task.subtasks.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-fg-muted">
              <ListChecks className="size-3.5" aria-hidden />
              {doneSubtasks}/{task.subtasks.length}
            </span>
          )}
          {!compact && task.estimatedMinutes ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-fg-muted">
              <Timer className="size-3.5" aria-hidden />
              {task.estimatedMinutes >= 60
                ? `${Math.floor(task.estimatedMinutes / 60)}h${task.estimatedMinutes % 60 ? ` ${task.estimatedMinutes % 60}m` : ''}`
                : `${task.estimatedMinutes}m`}
            </span>
          ) : null}
        </div>
      </button>
    </li>
  )
}

export function TaskList({ tasks, now, compact = false }) {
  const { toggle, isPending } = useToggleTask()
  return (
    <ul className={cn(compact ? 'space-y-2' : 'space-y-3')}>
      {tasks.map((t) => (
        <TaskItem key={t.id} task={t} now={now} toggle={toggle} pending={isPending(t.id)} compact={compact} />
      ))}
    </ul>
  )
}

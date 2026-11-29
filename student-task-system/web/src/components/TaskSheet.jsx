import { useMemo, useState } from 'react'
import { Plus, Timer, Trash2, X } from 'lucide-react'
import { useFocus } from '../context/FocusContext'
import { useTaskSheet } from '../context/TaskSheetContext'
import { useToast } from '../context/ToastContext'
import { useTasks } from '../hooks/useTasks'
import { api } from '../lib/api'
import { PRIORITIES, STATUSES, TYPES } from '../lib/constants'
import { fromLocalInputs, toLocalInputs } from '../lib/dates'
import { LIMITS, validateTask } from '../lib/validation'
import { ProgressBar } from './bits'
import { Sheet } from './Sheet'
import { Button, CheckButton, Field, IconButton, cn } from './ui'

const newId = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '')

function initialForm(task, defaults) {
  const src = task ?? {}
  const due = toLocalInputs(src.dueDate ?? defaults?.dueDate ?? null)
  return {
    title: src.title ?? '',
    description: src.description ?? '',
    subject: src.subject ?? defaults?.subject ?? '',
    type: src.type ?? 'assignment',
    priority: src.priority ?? 'medium',
    status: src.status ?? defaults?.status ?? 'todo',
    date: due.date,
    time: due.time,
    estimatedMinutes: src.estimatedMinutes ?? '',
    subtasks: (src.subtasks ?? []).map((s) => ({ ...s })),
  }
}

/** The single global create/edit sheet. Saving calls createTask / updateTask; never writes Firestore directly. */
export function TaskSheet() {
  const sheet = useTaskSheet()
  const { byId, loading } = useTasks()
  const task = sheet.taskId ? byId(sheet.taskId) : null

  if (!sheet.open) return null
  // Task was deleted (maybe in another tab) while the sheet was open.
  if (sheet.taskId && !task && !loading) {
    return (
      <Sheet open onClose={sheet.close} title="Task not found" size="sm">
        <p className="text-fg-muted">This task no longer exists.</p>
      </Sheet>
    )
  }
  return <TaskForm key={sheet.key} task={task} defaults={sheet.defaults} onClose={sheet.close} />
}

function TaskForm({ task, defaults, onClose }) {
  const toast = useToast()
  const focus = useFocus()
  const { subjects } = useTasks()
  const editing = Boolean(task)
  const [form, setForm] = useState(() => initialForm(task, defaults))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [newSubtask, setNewSubtask] = useState('')

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const doneCount = form.subtasks.filter((s) => s.done).length

  const dueDate = useMemo(() => fromLocalInputs(form.date, form.time), [form.date, form.time])

  async function save(e) {
    e.preventDefault()
    const errs = validateTask({ ...form, dueDate })
    setErrors(errs)
    if (Object.keys(errs).length) return

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      subject: form.subject.trim(),
      type: form.type,
      priority: form.priority,
      status: form.status,
      dueDate: dueDate ? dueDate.toISOString() : null,
      estimatedMinutes: form.estimatedMinutes === '' ? null : Number(form.estimatedMinutes),
      subtasks: form.subtasks.map((s) => ({ id: s.id, text: s.text.trim(), done: s.done })),
    }
    setSaving(true)
    try {
      if (editing) {
        await api.updateTask({ taskId: task.id, ...payload })
        toast.success('Task updated.')
      } else {
        await api.createTask(payload)
        toast.success('Task added.')
      }
      onClose()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    setDeleting(true)
    try {
      await api.deleteTask({ taskId: task.id })
      toast.success('Task deleted.')
      onClose()
    } catch (err) {
      toast.error(err.message)
      setDeleting(false)
    }
  }

  function addSubtask() {
    const text = newSubtask.trim()
    if (!text) return
    if (form.subtasks.length >= LIMITS.subtasks) {
      setErrors((x) => ({ ...x, subtasks: `At most ${LIMITS.subtasks} subtasks.` }))
      return
    }
    setForm((f) => ({ ...f, subtasks: [...f.subtasks, { id: newId(), text: text.slice(0, LIMITS.subtaskText), done: false }] }))
    setNewSubtask('')
  }

  async function toggleSubtask(sub) {
    const flip = (f) => ({ ...f, subtasks: f.subtasks.map((s) => (s.id === sub.id ? { ...s, done: !s.done } : s)) })
    setForm(flip)
    // Subtasks already saved on the server toggle immediately; new ones are saved with the form.
    if (editing && task.subtasks.some((s) => s.id === sub.id)) {
      try {
        await api.toggleSubtask({ taskId: task.id, subtaskId: sub.id })
      } catch (err) {
        setForm(flip) // revert
        toast.error(err.message)
      }
    }
  }

  const footer = confirmDelete ? (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm font-semibold text-fg">Delete this task for good?</p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
          Keep it
        </Button>
        <Button variant="danger" onClick={remove} loading={deleting}>
          <Trash2 className="size-4" aria-hidden /> Delete
        </Button>
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-2">
      {editing && (
        <>
          <IconButton label="Delete task" onClick={() => setConfirmDelete(true)} className="text-bad hover:bg-bad-soft hover:text-bad">
            <Trash2 className="size-5" aria-hidden />
          </IconButton>
          <Button
            variant="soft"
            onClick={() => {
              focus.start(task.id)
              onClose()
              toast.info('Focus timer started — 25 minutes.')
            }}
            className="hidden sm:inline-flex"
          >
            <Timer className="size-4" aria-hidden /> Focus
          </Button>
        </>
      )}
      <div className="ml-auto flex gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="task-form" loading={saving}>
          {editing ? 'Save changes' : 'Add task'}
        </Button>
      </div>
    </div>
  )

  return (
    <Sheet
      open
      onClose={onClose}
      title={editing ? 'Edit task' : 'New task'}
      description={editing ? undefined : 'Only you can see your tasks.'}
      footer={footer}
    >
      <form id="task-form" onSubmit={save} className="space-y-5 pb-2" noValidate>
        <Field label="Title" error={errors.title}>
          {(p) => (
            <input
              {...p}
              data-autofocus
              className="field text-base"
              value={form.title}
              onChange={set('title')}
              maxLength={LIMITS.title}
              placeholder="e.g. Lab 5 report"
              autoComplete="off"
            />
          )}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Due date" error={errors.dueDate} optional>
            {(p) => <input {...p} type="date" className="field" value={form.date} onChange={set('date')} />}
          </Field>
          <Field label="Time" hint={form.date && !form.time ? 'Defaults to 11:59 PM' : undefined} optional>
            {(p) => <input {...p} type="time" className="field" value={form.time} onChange={set('time')} disabled={!form.date} />}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject" error={errors.subject} optional>
            {(p) => (
              <>
                <input
                  {...p}
                  className="field"
                  value={form.subject}
                  onChange={set('subject')}
                  maxLength={LIMITS.subject}
                  placeholder="SSE3308"
                  list="subject-options"
                  autoComplete="off"
                />
                <datalist id="subject-options">
                  {subjects.map((s) => (
                    <option key={s.name} value={s.name} />
                  ))}
                </datalist>
              </>
            )}
          </Field>
          <Field label="Type">
            {(p) => (
              <select {...p} className="field" value={form.type} onChange={set('type')}>
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Priority">
            {(p) => (
              <select {...p} className="field" value={form.priority} onChange={set('priority')}>
                {PRIORITIES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Status">
            {(p) => (
              <select {...p} className="field" value={form.status} onChange={set('status')}>
                {STATUSES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <Field label="Estimated time (minutes)" error={errors.estimatedMinutes} optional>
          {(p) => (
            <input
              {...p}
              type="number"
              inputMode="numeric"
              min={0}
              max={LIMITS.estimatedMinutes}
              step={5}
              className="field"
              value={form.estimatedMinutes}
              onChange={set('estimatedMinutes')}
              placeholder="60"
            />
          )}
        </Field>

        <Field
          label="Description"
          error={errors.description}
          hint={`${form.description.length}/${LIMITS.description}`}
          optional
        >
          {(p) => (
            <textarea
              {...p}
              rows={4}
              className="field resize-y"
              value={form.description}
              onChange={set('description')}
              maxLength={LIMITS.description}
              placeholder="Notes, requirements, links to check…"
            />
          )}
        </Field>

        <fieldset>
          <legend className="label flex w-full items-center justify-between">
            <span>Subtasks</span>
            {form.subtasks.length > 0 && (
              <span className="text-xs font-semibold text-fg-muted">
                {doneCount}/{form.subtasks.length} done
              </span>
            )}
          </legend>
          {form.subtasks.length > 0 && (
            <div className="mb-3">
              <ProgressBar value={(doneCount / form.subtasks.length) * 100} label="Subtask progress" />
            </div>
          )}
          <ul className="space-y-1">
            {form.subtasks.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 rounded-xl pl-1 hover:bg-page">
                <CheckButton
                  size="sm"
                  checked={s.done}
                  onChange={() => toggleSubtask(s)}
                  label={s.done ? `Mark subtask “${s.text}” as not done` : `Mark subtask “${s.text}” as done`}
                />
                <input
                  className={cn(
                    'min-h-11 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-sm text-fg focus:bg-card focus:outline-none',
                    s.done && 'text-fg-muted line-through',
                  )}
                  value={s.text}
                  maxLength={LIMITS.subtaskText}
                  aria-label={`Subtask ${i + 1}`}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      subtasks: f.subtasks.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)),
                    }))
                  }
                />
                <IconButton
                  label={`Remove subtask “${s.text}”`}
                  onClick={() => setForm((f) => ({ ...f, subtasks: f.subtasks.filter((x) => x.id !== s.id) }))}
                >
                  <X className="size-4" aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
          {form.subtasks.length < LIMITS.subtasks && (
            <div className="mt-2 flex gap-2">
              <input
                className="field"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addSubtask()
                  }
                }}
                maxLength={LIMITS.subtaskText}
                placeholder="Add a step…"
                aria-label="New subtask"
              />
              <Button variant="secondary" onClick={addSubtask} aria-label="Add subtask">
                <Plus className="size-4" aria-hidden />
              </Button>
            </div>
          )}
          {errors.subtasks && <p className="mt-1.5 text-sm text-bad">{errors.subtasks}</p>}
        </fieldset>
      </form>
    </Sheet>
  )
}

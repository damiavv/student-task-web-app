import { useState } from 'react'
import { CheckCircle2, Circle, CircleDot, ListChecks, Plus } from 'lucide-react'
import { PageHeader, TaskListSkeleton } from '../components/bits'
import { DueLabel } from '../components/TaskItem'
import { cn, SubjectTag } from '../components/ui'
import { useTaskSheet } from '../context/TaskSheetContext'
import { useToast } from '../context/ToastContext'
import { useNow } from '../hooks/useNow'
import { useTasks } from '../hooks/useTasks'
import { api } from '../lib/api'
import { STATUSES, STATUS_MAP } from '../lib/constants'
import { subjectTag } from '../lib/subjects'

const COLUMN_ICON = { todo: Circle, in_progress: CircleDot, done: CheckCircle2 }

function BoardCard({ task, now, onMove, moving }) {
  const { openTask } = useTaskSheet()
  const done = task.subtasks.filter((s) => s.done).length
  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      className={cn('card cursor-grab p-3.5 active:cursor-grabbing', moving && 'opacity-50')}
    >
      <button type="button" onClick={() => openTask(task.id)} className="block w-full rounded-lg text-left">
        <p className={cn('font-semibold break-words text-fg', task.completed && 'text-fg-muted line-through')}>{task.title}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {task.subject && <SubjectTag subject={task.subject} tagClass={subjectTag(task.subject)} />}
          {task.dueDate && <DueLabel task={task} now={now} />}
          {task.subtasks.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-fg-muted">
              <ListChecks className="size-3.5" aria-hidden />
              {done}/{task.subtasks.length}
            </span>
          )}
        </div>
      </button>
      {/* Works on touch screens and keyboards, where drag and drop does not. */}
      <label className="mt-3 flex items-center gap-2 border-t border-line pt-2.5 text-xs font-semibold text-fg-muted">
        Move to
        <select
          className="min-h-10 flex-1 rounded-lg border border-line bg-card px-2 text-sm text-fg"
          value={task.status}
          disabled={moving}
          onChange={(e) => onMove(task, e.target.value)}
          aria-label={`Move “${task.title}” to`}
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
    </li>
  )
}

export default function Board() {
  const { tasks, loading } = useTasks()
  const { openNew } = useTaskSheet()
  const toast = useToast()
  const now = useNow()
  const [over, setOver] = useState(null)
  const [moving, setMoving] = useState(null)

  async function move(task, status) {
    if (!task || task.status === status) return
    setMoving(task.id)
    try {
      await api.updateTask({ taskId: task.id, status })
      toast.success(`Moved to ${STATUS_MAP[status].label}.`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setMoving(null)
    }
  }

  return (
    <>
      <PageHeader title="Task" emphasis="board" description="Drag cards between columns, or use “Move to” on each card." />
      {loading ? (
        <TaskListSkeleton rows={3} />
      ) : (
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {STATUSES.map((col) => {
            const Icon = COLUMN_ICON[col.value]
            const list = tasks.filter((t) => t.status === col.value)
            return (
              <section
                key={col.value}
                aria-label={col.label}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(col.value)
                }}
                onDragLeave={() => setOver((o) => (o === col.value ? null : o))}
                onDrop={(e) => {
                  e.preventDefault()
                  setOver(null)
                  move(tasks.find((t) => t.id === e.dataTransfer.getData('text/plain')), col.value)
                }}
                className={cn(
                  'flex w-[85vw] max-w-sm shrink-0 snap-start flex-col rounded-2xl border border-transparent bg-soft/60 p-3 transition-colors duration-150 md:w-auto md:max-w-none',
                  over === col.value && 'border-primary bg-soft',
                )}
              >
                <header className="mb-3 flex items-center justify-between px-1">
                  <h2 className="flex items-center gap-2 font-sans text-sm font-bold text-fg">
                    <Icon className={cn('size-4', col.value === 'done' ? 'text-ok' : 'text-accent')} aria-hidden />
                    {col.label}
                    <span className="rounded-full bg-card px-2 py-0.5 text-xs text-fg-muted">{list.length}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => openNew({ status: col.value })}
                    className="grid size-9 place-items-center rounded-lg text-fg-muted hover:bg-card hover:text-accent"
                    aria-label={`Add task to ${col.label}`}
                  >
                    <Plus className="size-4" aria-hidden />
                  </button>
                </header>
                <ul className="flex min-h-24 flex-1 flex-col gap-2.5">
                  {list.map((t) => (
                    <BoardCard key={t.id} task={t} now={now} onMove={move} moving={moving === t.id} />
                  ))}
                  {list.length === 0 && (
                    <li className="grid flex-1 place-items-center rounded-xl border-2 border-dashed border-line p-6 text-center text-sm text-fg-muted">
                      {col.value === 'done' ? 'Finished tasks land here.' : 'Drop a task here.'}
                    </li>
                  )}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}

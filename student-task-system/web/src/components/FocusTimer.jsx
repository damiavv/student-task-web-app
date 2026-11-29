import { Coffee, Pause, Play, Square, Timer } from 'lucide-react'
import { useFocus } from '../context/FocusContext'
import { useTasks } from '../hooks/useTasks'
import { BREAK_MINUTES, FOCUS_MINUTES } from '../lib/constants'
import { Button, IconButton, cn } from './ui'

export const formatClock = (ms) => {
  const total = Math.ceil(ms / 1000)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function phaseTotal(phase) {
  return (phase === 'break' ? BREAK_MINUTES : FOCUS_MINUTES) * 60 * 1000
}

/** Full timer card (dashboard / right panel). */
export function FocusCard({ className }) {
  const focus = useFocus()
  const { tasks, byId } = useTasks()
  const open = tasks.filter((t) => !t.completed)
  const attached = focus.taskId ? byId(focus.taskId) : null
  const pct = focus.phase === 'idle' ? 0 : 100 - (focus.remaining / phaseTotal(focus.phase)) * 100

  return (
    <section className={cn('card p-5', className)} aria-label="Focus timer">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-fg">
          {focus.phase === 'break' ? <Coffee className="size-5 text-accent" aria-hidden /> : <Timer className="size-5 text-accent" aria-hidden />}
          {focus.phase === 'break' ? 'Break time' : 'Focus timer'}
        </h2>
        {focus.sessions > 0 && <span className="text-xs font-semibold text-fg-muted">{focus.sessions} session{focus.sessions === 1 ? '' : 's'} done</span>}
      </div>

      <p className="mt-4 text-center font-serif text-5xl font-semibold tracking-tight text-fg tabular-nums" aria-live="off">
        {formatClock(focus.remaining)}
      </p>
      <div className="mx-auto mt-3 h-1.5 max-w-[12rem] overflow-hidden rounded-full bg-soft" aria-hidden>
        <div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>

      <label className="mt-4 block">
        <span className="sr-only">Task to focus on</span>
        <select
          className="field"
          value={focus.taskId ?? ''}
          onChange={(e) => focus.attach(e.target.value || null)}
          disabled={focus.phase === 'focus'}
        >
          <option value="">No specific task</option>
          {attached && attached.completed && <option value={attached.id}>{attached.title}</option>}
          {open.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-3 flex gap-2">
        {focus.phase === 'idle' ? (
          <Button className="flex-1" onClick={() => focus.start()}>
            <Play className="size-4" aria-hidden /> Start {FOCUS_MINUTES} min
          </Button>
        ) : (
          <>
            {focus.running ? (
              <Button variant="secondary" className="flex-1" onClick={focus.pause}>
                <Pause className="size-4" aria-hidden /> Pause
              </Button>
            ) : (
              <Button className="flex-1" onClick={focus.resume}>
                <Play className="size-4" aria-hidden /> Resume
              </Button>
            )}
            <Button variant="secondary" onClick={focus.stop}>
              <Square className="size-4" aria-hidden /> {focus.phase === 'focus' ? 'Finish' : 'Skip'}
            </Button>
          </>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-fg-muted">
        {focus.phase === 'focus'
          ? 'Finishing early logs the whole minutes you have done.'
          : `${FOCUS_MINUTES} min focus, ${BREAK_MINUTES} min break. Sessions count toward your study time.`}
      </p>
    </section>
  )
}

/** Small floating pill while a session runs, visible on every page. */
export function FocusMini({ hideOnXl = false }) {
  const focus = useFocus()
  const { byId } = useTasks()
  if (focus.phase === 'idle') return null
  const task = focus.taskId ? byId(focus.taskId) : null

  return (
    <div
      className={cn(
        'fixed right-4 bottom-24 z-40 flex items-center gap-1 rounded-2xl border border-line bg-card py-1 pr-1 pl-4 shadow-lift md:right-6 md:bottom-6',
        hideOnXl && 'xl:hidden',
      )}
      role="timer"
      aria-label={`${focus.phase === 'break' ? 'Break' : 'Focus'} timer`}
    >
      <div className="mr-1 min-w-0">
        <p className="font-serif text-lg leading-tight font-semibold text-fg tabular-nums">{formatClock(focus.remaining)}</p>
        <p className="max-w-[9rem] truncate text-xs text-fg-muted">{focus.phase === 'break' ? 'Break' : task?.title || 'Focusing'}</p>
      </div>
      {focus.running ? (
        <IconButton label="Pause timer" onClick={focus.pause}>
          <Pause className="size-5" aria-hidden />
        </IconButton>
      ) : (
        <IconButton label="Resume timer" onClick={focus.resume}>
          <Play className="size-5" aria-hidden />
        </IconButton>
      )}
      <IconButton label={focus.phase === 'focus' ? 'Finish session' : 'Skip break'} onClick={focus.stop}>
        <Square className="size-4" aria-hidden />
      </IconButton>
    </div>
  )
}

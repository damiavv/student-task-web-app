import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../lib/api'
import { BREAK_MINUTES, FOCUS_MINUTES } from '../lib/constants'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const FocusContext = createContext(null)
const MIN = 60 * 1000

const IDLE = { phase: 'idle', taskId: null, endsAt: null, pausedRemaining: null, startedAt: null, sessions: 0 }

function notify(title, body) {
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    try {
      new Notification(title, { body, icon: '/favicon.svg' })
    } catch {
      /* some browsers only allow notifications from a service worker */
    }
  }
}

/** Pomodoro timer (25 min focus / 5 min break). Finished focus sessions call logStudySession. */
export function FocusProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const [timer, setTimer] = useState(IDLE)
  const [now, setNow] = useState(() => Date.now())
  const completing = useRef(false)

  const running = timer.phase !== 'idle' && timer.pausedRemaining === null
  const remaining =
    timer.phase === 'idle' ? FOCUS_MINUTES * MIN : (timer.pausedRemaining ?? Math.max(0, timer.endsAt - now))

  useEffect(() => {
    if (!running) return undefined
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [running])

  // Reset when the user signs out.
  useEffect(() => {
    if (!user) setTimer(IDLE)
  }, [user])

  const log = useCallback(
    async (minutes, taskId) => {
      try {
        await api.logStudySession(taskId ? { taskId, minutes } : { minutes })
        toast.success(`Nice work — ${minutes} minute${minutes === 1 ? '' : 's'} of focus logged.`)
      } catch (err) {
        toast.error(err.message)
      }
    },
    [toast],
  )

  // Phase finished.
  useEffect(() => {
    if (!running || remaining > 0 || completing.current) return
    completing.current = true
    if (timer.phase === 'focus') {
      log(FOCUS_MINUTES, timer.taskId)
      notify('Focus session done', `Time for a ${BREAK_MINUTES}-minute break.`)
      setTimer((t) => ({ ...t, phase: 'break', endsAt: Date.now() + BREAK_MINUTES * MIN, sessions: t.sessions + 1 }))
    } else {
      notify('Break over', 'Ready for another focus session?')
      toast.info('Break over. Ready when you are.')
      setTimer((t) => ({ ...IDLE, taskId: t.taskId, sessions: t.sessions }))
    }
    setTimeout(() => {
      completing.current = false
    }, 0)
  }, [running, remaining, timer.phase, timer.taskId, log, toast])

  const start = useCallback((taskId = null) => {
    const t = Date.now()
    setNow(t)
    setTimer((prev) => ({
      ...IDLE,
      phase: 'focus',
      taskId: taskId ?? prev.taskId,
      startedAt: t,
      endsAt: t + FOCUS_MINUTES * MIN,
      sessions: prev.sessions,
    }))
  }, [])

  const pause = useCallback(() => {
    setTimer((t) => (t.phase === 'idle' ? t : { ...t, pausedRemaining: Math.max(0, t.endsAt - Date.now()) }))
  }, [])

  const resume = useCallback(() => {
    const n = Date.now()
    setNow(n)
    setTimer((t) => (t.pausedRemaining === null ? t : { ...t, endsAt: n + t.pausedRemaining, pausedRemaining: null }))
  }, [])

  /** Stops the timer. During focus, logs the whole minutes already done (if any). */
  const stop = useCallback(() => {
    if (timer.phase === 'focus') {
      const left = timer.pausedRemaining ?? Math.max(0, timer.endsAt - Date.now())
      const minutes = Math.floor((FOCUS_MINUTES * MIN - left) / MIN)
      if (minutes >= 1) log(minutes, timer.taskId)
    }
    setTimer((t) => ({ ...IDLE, taskId: t.taskId, sessions: t.sessions }))
  }, [timer, log])

  const attach = useCallback((taskId) => setTimer((t) => ({ ...t, taskId })), [])

  const value = useMemo(
    () => ({ ...timer, running, remaining, start, pause, resume, stop, attach }),
    [timer, running, remaining, start, pause, resume, stop, attach],
  )
  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>
}

export function useFocus() {
  return useContext(FocusContext)
}

import { useCallback, useEffect, useState } from 'react'
import { formatTime } from '../lib/dates'

const DAY = 24 * 60 * 60 * 1000
const supported = () => typeof window !== 'undefined' && 'Notification' in window

/**
 * Optional browser notifications for tasks due within 24 hours.
 * Permission is only requested when the user clicks "Enable reminders".
 */
export function useReminders(tasks = []) {
  const [permission, setPermission] = useState(() => (supported() ? Notification.permission : 'unsupported'))
  const [enabled, setEnabled] = useState(() => localStorage.getItem('reminders') === 'on')

  const enable = useCallback(async () => {
    if (!supported()) return 'unsupported'
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      localStorage.setItem('reminders', 'on')
      setEnabled(true)
    }
    return result
  }, [])

  const disable = useCallback(() => {
    localStorage.setItem('reminders', 'off')
    setEnabled(false)
  }, [])

  const active = enabled && permission === 'granted'

  useEffect(() => {
    if (!active) return undefined
    const check = () => {
      const now = Date.now()
      let notified = {}
      try {
        notified = JSON.parse(localStorage.getItem('notifiedTasks') || '{}')
      } catch {
        notified = {}
      }
      for (const t of tasks) {
        if (t.completed || !t.dueDate) continue
        const due = t.dueDate.getTime()
        const key = `${t.id}:${due}`
        if (due > now && due - now <= DAY && !notified[key]) {
          try {
            new Notification('Due soon', { body: `${t.title} — due ${formatTime(t.dueDate)}`, icon: '/favicon.svg', tag: key })
          } catch {
            /* ignore browsers that only allow service-worker notifications */
          }
          notified[key] = now
        }
      }
      // Forget entries older than two days.
      for (const [k, at] of Object.entries(notified)) if (now - at > 2 * DAY) delete notified[k]
      localStorage.setItem('notifiedTasks', JSON.stringify(notified))
    }
    check()
    const id = setInterval(check, 5 * 60 * 1000)
    return () => clearInterval(id)
  }, [active, tasks])

  return { permission, enabled: active, enable, disable, supported: permission !== 'unsupported' }
}

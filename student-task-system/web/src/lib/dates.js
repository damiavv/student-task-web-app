const DAY = 24 * 60 * 60 * 1000
const LOCALE = 'en-MY'

export const toDate = (value) => {
  if (!value) return null
  if (value instanceof Date) return value
  if (typeof value.toDate === 'function') return value.toDate()
  return new Date(value)
}

export const startOfDay = (d) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}
export const endOfDay = (d) => {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x
}
export const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
export const isSameDay = (a, b) => a && b && startOfDay(a).getTime() === startOfDay(b).getTime()

/** Monday-based week. */
export const startOfWeek = (d) => {
  const x = startOfDay(d)
  const offset = (x.getDay() + 6) % 7
  return addDays(x, -offset)
}
export const endOfWeek = (d) => endOfDay(addDays(startOfWeek(d), 6))

export const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1)
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1)

/** Whole calendar days from today to `d` (negative = in the past). */
export const dayDiff = (d, now = new Date()) =>
  Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / DAY)

const pad = (n) => String(n).padStart(2, '0')
/** Local YYYY-MM-DD. */
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const formatDate = (d, opts = {}) =>
  d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', ...opts })
export const formatTime = (d) => d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })
export const formatWeekday = (d, style = 'long') => d.toLocaleDateString(LOCALE, { weekday: style })
export const formatMonth = (d) => d.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * Human label + colour tone for a task's due date.
 * tone: 'none' | 'done' | 'overdue' | 'soon' | 'normal'
 */
export function dueInfo(task, now = new Date()) {
  const due = task.dueDate
  if (!due) return { label: 'No due date', tone: 'none' }
  const days = dayDiff(due, now)
  const time = formatTime(due)

  if (task.completed) return { label: `Due ${formatDate(due)}`, tone: 'done' }

  if (due < now) {
    if (days === 0) return { label: `Was due today, ${time}`, tone: 'overdue' }
    return { label: `Overdue by ${plural(-days, 'day')}`, tone: 'overdue' }
  }
  if (days === 0) return { label: `Due today, ${time}`, tone: 'soon' }
  if (days === 1) return { label: `Due tomorrow, ${time}`, tone: 'soon' }
  if (days <= 3) return { label: `Due in ${plural(days, 'day')}`, tone: 'soon' }
  if (days <= 13) return { label: `Due in ${plural(days, 'day')}`, tone: 'normal' }
  return { label: `Due ${formatDate(due)}`, tone: 'normal' }
}

export const isOverdue = (t, now = new Date()) => !t.completed && t.dueDate && t.dueDate < now
export const isDueWithin = (t, ms, now = new Date()) =>
  !t.completed && t.dueDate && t.dueDate >= now && t.dueDate.getTime() - now.getTime() <= ms

/** Values for <input type="date"> and <input type="time">. */
export function toLocalInputs(d) {
  if (!d) return { date: '', time: '' }
  return { date: dayKey(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }
}

/** Builds a Date from date/time input values in local time. Time defaults to 23:59. */
export function fromLocalInputs(date, time) {
  if (!date) return null
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = (time || '23:59').split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm, 0, 0)
}

export const greetingFor = (d = new Date()) => {
  const h = d.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

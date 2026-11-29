// Same limits as functions/src/validation.js. These checks are for a friendly UX only —
// the real validation happens in the Cloud Functions and cannot be bypassed from here.
export const LIMITS = {
  title: 120,
  description: 1000,
  subject: 40,
  subtaskText: 120,
  subtasks: 20,
  estimatedMinutes: 1440,
  displayName: 50,
  dueDateYears: 5,
}

const YEAR = 365.25 * 24 * 60 * 60 * 1000

export function validateTask({ title, description, subject, dueDate, estimatedMinutes, subtasks }) {
  const errors = {}
  const t = title.trim()
  if (!t) errors.title = 'Give your task a title.'
  else if (t.length > LIMITS.title) errors.title = `Keep the title under ${LIMITS.title} characters.`
  if (description.length > LIMITS.description)
    errors.description = `Description can be at most ${LIMITS.description} characters.`
  if (subject.trim().length > LIMITS.subject) errors.subject = `Subject can be at most ${LIMITS.subject} characters.`
  if (dueDate && Math.abs(dueDate.getTime() - Date.now()) > LIMITS.dueDateYears * YEAR)
    errors.dueDate = 'Pick a date within 5 years of today.'
  if (estimatedMinutes !== '' && estimatedMinutes !== null) {
    const n = Number(estimatedMinutes)
    if (!Number.isInteger(n) || n < 0 || n > LIMITS.estimatedMinutes)
      errors.estimatedMinutes = 'Use whole minutes between 0 and 1440.'
  }
  if (subtasks.length > LIMITS.subtasks) errors.subtasks = `At most ${LIMITS.subtasks} subtasks.`
  else if (subtasks.some((s) => !s.text.trim())) errors.subtasks = 'Subtasks cannot be empty.'
  else if (subtasks.some((s) => s.text.trim().length > LIMITS.subtaskText))
    errors.subtasks = `Subtasks can be at most ${LIMITS.subtaskText} characters.`
  return errors
}

export const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

/** Client-side hint only; the real password policy is set in Firebase Console. */
export function passwordChecks(pw) {
  return [
    { ok: pw.length >= 8, label: 'At least 8 characters' },
    { ok: /[A-Za-z]/.test(pw), label: 'Contains a letter' },
    { ok: /\d/.test(pw), label: 'Contains a number' },
  ]
}

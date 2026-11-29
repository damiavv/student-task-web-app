// Every write goes through these callable Cloud Functions. The browser never writes to Firestore.
import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase'

const FALLBACK = {
  'functions/not-found': 'That task no longer exists.',
  'functions/unauthenticated': 'Your session has ended. Please sign in again.',
  'functions/permission-denied': 'You do not have access to that.',
  'functions/unavailable': 'Cannot reach the server. Check your connection and try again.',
  'functions/deadline-exceeded': 'The server took too long. Please try again.',
  'functions/internal': 'Something went wrong. Please try again.',
}

// Messages for these codes are written by our own functions and are safe to show.
const SHOW_SERVER_MESSAGE = new Set(['functions/invalid-argument', 'functions/resource-exhausted', 'functions/not-found'])

function friendlyMessage(err) {
  if (SHOW_SERVER_MESSAGE.has(err?.code) && err.message) return err.message
  return FALLBACK[err?.code] || 'Something went wrong. Please try again.'
}

function callable(name) {
  const fn = httpsCallable(functions, name)
  return async (data = {}) => {
    try {
      const result = await fn(data)
      return result.data
    } catch (err) {
      const friendly = new Error(friendlyMessage(err))
      friendly.code = err?.code
      throw friendly
    }
  }
}

export const api = {
  createTask: callable('createTask'),
  updateTask: callable('updateTask'),
  toggleTask: callable('toggleTask'),
  deleteTask: callable('deleteTask'),
  toggleSubtask: callable('toggleSubtask'),
  logStudySession: callable('logStudySession'),
  ensureProfile: callable('ensureProfile'),
}

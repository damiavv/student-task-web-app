import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { toDate } from '../lib/dates'
import { trackListener } from '../lib/listeners'
import { collectSubjects } from '../lib/subjects'
import { useAuth } from './AuthContext'

const TasksContext = createContext(null)

function fromDoc(snap) {
  const d = snap.data()
  return {
    id: snap.id,
    title: d.title ?? '',
    description: d.description ?? '',
    subject: d.subject ?? '',
    type: d.type ?? 'other',
    priority: d.priority ?? 'medium',
    status: d.status ?? (d.completed ? 'done' : 'todo'),
    completed: Boolean(d.completed),
    estimatedMinutes: d.estimatedMinutes ?? null,
    subtasks: Array.isArray(d.subtasks) ? d.subtasks : [],
    dueDate: toDate(d.dueDate),
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
    completedAt: toDate(d.completedAt),
  }
}

/**
 * One live Firestore subscription for the signed-in user's tasks, shared by every page.
 * The query MUST filter on ownerId == uid — the Security Rules reject anything broader.
 */
export function TasksProvider({ children }) {
  const { user } = useAuth()
  const [state, setState] = useState({ tasks: [], loading: true, error: null, uid: null })

  useEffect(() => {
    if (!user) return undefined
    const q = query(collection(db, 'tasks'), where('ownerId', '==', user.uid), orderBy('dueDate', 'asc'))
    return trackListener(
      onSnapshot(
        q,
        (snap) => setState({ tasks: snap.docs.map(fromDoc), loading: false, error: null, uid: user.uid }),
        (err) => {
          console.error('Task listener error', err)
          setState((s) => ({ ...s, loading: false, error: 'Could not load your tasks.', uid: user.uid }))
        },
      ),
    )
  }, [user])

  // Never show a previous user's tasks while the new subscription starts.
  const current = state.uid === user?.uid
  const tasks = useMemo(() => (current ? state.tasks : []), [current, state.tasks])

  const value = useMemo(
    () => ({
      tasks,
      loading: !current || state.loading,
      error: current ? state.error : null,
      subjects: collectSubjects(tasks),
      byId: (id) => tasks.find((t) => t.id === id),
    }),
    [tasks, current, state.loading, state.error],
  )

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasksContext() {
  const ctx = useContext(TasksContext)
  if (!ctx) throw new Error('useTasks must be used inside <TasksProvider>')
  return ctx
}

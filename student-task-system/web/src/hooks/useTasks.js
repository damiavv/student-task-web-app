// Live list of the signed-in user's tasks, from a single onSnapshot query:
//   query(collection(db, 'tasks'), where('ownerId', '==', uid), orderBy('dueDate'))
// See context/TasksContext.jsx.
export { useTasksContext as useTasks } from '../context/TasksContext'

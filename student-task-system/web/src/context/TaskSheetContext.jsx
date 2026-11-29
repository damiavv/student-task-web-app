import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const TaskSheetContext = createContext(null)

/** Controls the single global create/edit task sheet. */
export function TaskSheetProvider({ children }) {
  const [sheet, setSheet] = useState({ open: false, taskId: null, defaults: null, key: 0 })

  const openNew = useCallback((defaults = null) => setSheet((s) => ({ open: true, taskId: null, defaults, key: s.key + 1 })), [])
  const openTask = useCallback((taskId) => setSheet((s) => ({ open: true, taskId, defaults: null, key: s.key + 1 })), [])
  const close = useCallback(() => setSheet((s) => ({ ...s, open: false })), [])

  const value = useMemo(() => ({ ...sheet, openNew, openTask, close }), [sheet, openNew, openTask, close])
  return <TaskSheetContext.Provider value={value}>{children}</TaskSheetContext.Provider>
}

export function useTaskSheet() {
  return useContext(TaskSheetContext)
}

import { useEffect, useState } from 'react'

/** Current time, refreshed every `intervalMs` so "Due in 2 hours" labels stay fresh. */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

// Registry of active Firestore listeners, so logout can unsubscribe every one of them.
const active = new Set()

/** Registers an unsubscribe function. Returns a cleanup that unsubscribes and unregisters it. */
export function trackListener(unsubscribe) {
  active.add(unsubscribe)
  return () => {
    if (active.delete(unsubscribe)) unsubscribe()
  }
}

export function stopAllListeners() {
  for (const unsubscribe of active) unsubscribe()
  active.clear()
}

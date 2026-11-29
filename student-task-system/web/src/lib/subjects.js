const TAG_COUNT = 6

/** Stable colour tag class for a subject name (tag-0 … tag-5, defined in styles/index.css). */
export function subjectTag(subject) {
  let hash = 0
  for (const ch of subject.trim().toUpperCase()) hash = (hash * 31 + ch.codePointAt(0)) >>> 0
  return `tag-${hash % TAG_COUNT}`
}

export function collectSubjects(tasks) {
  const counts = new Map()
  for (const t of tasks) {
    const s = t.subject?.trim()
    if (s) counts.set(s, (counts.get(s) || 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }))
}

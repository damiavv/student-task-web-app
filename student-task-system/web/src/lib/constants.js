export const TYPES = [
  { value: 'assignment', label: 'Assignment' },
  { value: 'quiz', label: 'Quiz' },
  { value: 'exam', label: 'Exam' },
  { value: 'project', label: 'Project' },
  { value: 'lab', label: 'Lab' },
  { value: 'reading', label: 'Reading' },
  { value: 'other', label: 'Other' },
]

export const PRIORITIES = [
  { value: 'high', label: 'High', rank: 0 },
  { value: 'medium', label: 'Medium', rank: 1 },
  { value: 'low', label: 'Low', rank: 2 },
]

export const STATUSES = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

const toMap = (list) => Object.fromEntries(list.map((x) => [x.value, x]))
export const TYPE_MAP = toMap(TYPES)
export const PRIORITY_MAP = toMap(PRIORITIES)
export const STATUS_MAP = toMap(STATUSES)

export const FOCUS_MINUTES = 25
export const BREAK_MINUTES = 5

import { useMemo, useState } from 'react'
import { ListTodo, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState, PageHeader, TaskListSkeleton } from '../components/bits'
import { TaskList } from '../components/TaskItem'
import { Button, cn } from '../components/ui'
import { useTaskSheet } from '../context/TaskSheetContext'
import { useNow } from '../hooks/useNow'
import { useTasks } from '../hooks/useTasks'
import { PRIORITIES, PRIORITY_MAP, STATUSES, TYPES } from '../lib/constants'

const SORTS = [
  { value: 'due', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'created', label: 'Newest first' },
]

const FILTER_KEYS = ['subject', 'type', 'priority', 'status']

function sortTasks(list, sort) {
  const byDue = (a, b) => {
    if (!a.dueDate && !b.dueDate) return 0
    if (!a.dueDate) return 1
    if (!b.dueDate) return -1
    return a.dueDate - b.dueDate
  }
  const sorted = [...list]
  if (sort === 'priority') sorted.sort((a, b) => PRIORITY_MAP[a.priority].rank - PRIORITY_MAP[b.priority].rank || byDue(a, b))
  else if (sort === 'created') sorted.sort((a, b) => (b.createdAt?.getTime() ?? Infinity) - (a.createdAt?.getTime() ?? Infinity))
  else sorted.sort(byDue)
  // Completed tasks sink to the bottom unless filtering for them.
  return sorted.sort((a, b) => Number(a.completed) - Number(b.completed))
}

function FilterSelect({ label, value, onChange, options, allLabel }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-semibold text-fg-muted">{label}</span>
      <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export default function Tasks() {
  const { tasks, loading, subjects } = useTasks()
  const { openNew } = useTaskSheet()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(() => FILTER_KEYS.some((k) => params.get(k)))

  const q = params.get('q') ?? ''
  const sort = params.get('sort') ?? 'due'
  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? '']))
  const activeCount = FILTER_KEYS.filter((k) => filters[k]).length

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const clearAll = () => setParams(new URLSearchParams(sort !== 'due' ? { sort } : {}), { replace: true })

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = tasks.filter(
      (t) =>
        (!needle ||
          t.title.toLowerCase().includes(needle) ||
          t.description.toLowerCase().includes(needle) ||
          t.subject.toLowerCase().includes(needle)) &&
        (!filters.subject || t.subject === filters.subject) &&
        (!filters.type || t.type === filters.type) &&
        (!filters.priority || t.priority === filters.priority) &&
        (!filters.status || t.status === filters.status),
    )
    return sortTasks(list, sort)
  }, [tasks, q, sort, filters.subject, filters.type, filters.priority, filters.status])

  return (
    <>
      <PageHeader
        title="All"
        emphasis="tasks"
        description={loading ? 'Loading…' : `${tasks.filter((t) => !t.completed).length} open · ${tasks.filter((t) => t.completed).length} done`}
        actions={
          <Button onClick={() => openNew(filters.subject ? { subject: filters.subject } : null)}>
            <Plus className="size-4" aria-hidden /> New task
          </Button>
        }
      />

      <div className="card mb-6 p-3 md:p-4">
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search tasks</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
            <input
              type="search"
              className="field pl-10"
              placeholder="Search title, notes or subject"
              value={q}
              onChange={(e) => setParam('q', e.target.value)}
            />
          </label>
          <Button
            variant={showFilters || activeCount ? 'soft' : 'secondary'}
            onClick={() => setShowFilters((s) => !s)}
            aria-expanded={showFilters}
            aria-controls="task-filters"
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            <span className="hidden sm:inline">Filters</span>
            {activeCount > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] text-on-primary">{activeCount}</span>
            )}
          </Button>
        </div>

        <div id="task-filters" className={cn('mt-3 grid grid-cols-2 gap-3 md:grid-cols-5', !showFilters && 'hidden')}>
          <FilterSelect
            label="Subject"
            allLabel="All subjects"
            value={filters.subject}
            onChange={(v) => setParam('subject', v)}
            options={subjects.map((s) => ({ value: s.name, label: s.name }))}
          />
          <FilterSelect label="Type" allLabel="All types" value={filters.type} onChange={(v) => setParam('type', v)} options={TYPES} />
          <FilterSelect
            label="Priority"
            allLabel="Any priority"
            value={filters.priority}
            onChange={(v) => setParam('priority', v)}
            options={PRIORITIES}
          />
          <FilterSelect label="Status" allLabel="Any status" value={filters.status} onChange={(v) => setParam('status', v)} options={STATUSES} />
          <label className="block min-w-0">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Sort by</span>
            <select className="field" value={sort} onChange={(e) => setParam('sort', e.target.value === 'due' ? '' : e.target.value)}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {(activeCount > 0 || q) && (
          <div className="mt-3 flex items-center justify-between gap-3 text-sm">
            <p className="text-fg-muted" aria-live="polite">
              Showing {visible.length} of {tasks.length}
            </p>
            <button type="button" onClick={clearAll} className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent hover:underline">
              <X className="size-4" aria-hidden /> Clear
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <TaskListSkeleton rows={5} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="No tasks yet"
          action={
            <Button onClick={() => openNew()}>
              <Plus className="size-4" aria-hidden /> Add a task
            </Button>
          }
        >
          Start with whatever is due soonest. You can add subtasks and an estimate later.
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon={Search} title="Nothing matches" action={<Button variant="secondary" onClick={clearAll}>Clear filters</Button>}>
          Try a different search or remove a filter.
        </EmptyState>
      ) : (
        <TaskList tasks={visible} now={now} />
      )}
    </>
  )
}

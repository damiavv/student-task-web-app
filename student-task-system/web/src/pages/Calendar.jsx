import { useMemo, useState } from 'react'
import { CalendarX2, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { EmptyState, PageHeader, TaskListSkeleton } from '../components/bits'
import { TaskList } from '../components/TaskItem'
import { Button, IconButton, cn } from '../components/ui'
import { useTaskSheet } from '../context/TaskSheetContext'
import { useIsTabletUp } from '../hooks/useMediaQuery'
import { useNow } from '../hooks/useNow'
import { useTasks } from '../hooks/useTasks'
import {
  addDays,
  addMonths,
  dayKey,
  formatDate,
  formatMonth,
  formatTime,
  formatWeekday,
  isOverdue,
  isSameDay,
  startOfMonth,
  startOfWeek,
} from '../lib/dates'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function useTasksByDay(tasks) {
  return useMemo(() => {
    const map = new Map()
    for (const t of tasks) {
      if (!t.dueDate) continue
      const k = dayKey(t.dueDate)
      if (!map.has(k)) map.set(k, [])
      map.get(k).push(t)
    }
    return map
  }, [tasks])
}

function MonthGrid({ month, byDay, now, selected, onSelect }) {
  const { openTask, openNew } = useTaskSheet()
  const gridStart = startOfWeek(month)
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  // Trim a trailing week that is entirely next month.
  const visibleDays = days[35].getMonth() !== month.getMonth() ? days.slice(0, 35) : days

  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-line bg-page">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-2.5 text-center text-xs font-bold tracking-wide text-fg-muted uppercase">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7" role="grid" aria-label={formatMonth(month)}>
        {visibleDays.map((day) => {
          const inMonth = day.getMonth() === month.getMonth()
          const list = byDay.get(dayKey(day)) ?? []
          const isToday = isSameDay(day, now)
          const isSelected = selected && isSameDay(day, selected)
          return (
            <div
              key={dayKey(day)}
              role="gridcell"
              aria-selected={isSelected || undefined}
              className={cn(
                'group relative min-h-28 border-r border-b border-line p-1.5 transition-colors duration-150 [&:nth-child(7n)]:border-r-0 xl:min-h-32',
                !inMonth && 'bg-page/60',
                isSelected && 'bg-soft',
              )}
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onSelect(day)}
                  className={cn(
                    'grid size-8 place-items-center rounded-full text-sm font-semibold',
                    isToday ? 'bg-primary text-on-primary' : inMonth ? 'text-fg hover:bg-soft' : 'text-fg-muted hover:bg-soft',
                  )}
                  aria-label={`${formatWeekday(day)} ${formatDate(day, { month: 'long' })}, ${list.length} task${list.length === 1 ? '' : 's'}`}
                >
                  {day.getDate()}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const due = new Date(day)
                    due.setHours(23, 59, 0, 0)
                    openNew({ dueDate: due })
                  }}
                  className="grid size-8 place-items-center rounded-lg text-fg-muted opacity-0 group-hover:opacity-100 hover:bg-soft hover:text-accent focus-visible:opacity-100"
                  aria-label={`Add task on ${formatDate(day, { month: 'long' })}`}
                >
                  <Plus className="size-4" aria-hidden />
                </button>
              </div>
              <ul className="mt-1 space-y-1">
                {list.slice(0, 3).map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => openTask(t.id)}
                      title={`${t.title} — ${formatTime(t.dueDate)}`}
                      className={cn(
                        'block w-full truncate rounded-md px-1.5 py-1 text-left text-xs font-semibold',
                        t.completed
                          ? 'bg-ok-soft text-ok line-through'
                          : isOverdue(t, now)
                            ? 'bg-bad-soft text-bad'
                            : 'bg-soft text-accent',
                      )}
                    >
                      {t.title}
                    </button>
                  </li>
                ))}
                {list.length > 3 && (
                  <li>
                    <button type="button" onClick={() => onSelect(day)} className="px-1.5 text-xs font-semibold text-fg-muted hover:text-fg">
                      +{list.length - 3} more
                    </button>
                  </li>
                )}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Agenda({ month, byDay, now }) {
  const days = [...byDay.keys()]
    .filter((k) => {
      const d = byDay.get(k)[0].dueDate
      return d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear()
    })
    .sort()

  if (!days.length) {
    return (
      <EmptyState icon={CalendarX2} title="Nothing due this month" compact>
        Tasks with a due date in {formatMonth(month)} will appear here.
      </EmptyState>
    )
  }

  return (
    <ol className="space-y-6">
      {days.map((k) => {
        const list = byDay.get(k)
        const day = list[0].dueDate
        const isToday = isSameDay(day, now)
        return (
          <li key={k}>
            <h2 className="mb-2 flex items-baseline gap-2 font-sans text-sm font-bold text-fg">
              <span className={cn(isToday && 'text-accent')}>{isToday ? 'Today' : formatWeekday(day)}</span>
              <span className="font-medium text-fg-muted">{formatDate(day, { month: 'long' })}</span>
            </h2>
            <TaskList tasks={list} now={now} compact />
          </li>
        )
      })}
    </ol>
  )
}

export default function Calendar() {
  const { tasks, loading } = useTasks()
  const { openNew } = useTaskSheet()
  const now = useNow()
  const tabletUp = useIsTabletUp()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState(null)
  const byDay = useTasksByDay(tasks)
  const selectedTasks = selected ? (byDay.get(dayKey(selected)) ?? []) : []
  const undated = tasks.filter((t) => !t.dueDate && !t.completed).length

  return (
    <>
      <PageHeader
        title="Your"
        emphasis="calendar"
        description={undated ? `${undated} open task${undated === 1 ? ' has' : 's have'} no due date.` : 'Every deadline, at a glance.'}
        actions={
          <Button onClick={() => openNew(selected ? { dueDate: new Date(selected.getFullYear(), selected.getMonth(), selected.getDate(), 23, 59) } : null)}>
            <Plus className="size-4" aria-hidden /> New task
          </Button>
        }
      />

      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-fg md:text-2xl" aria-live="polite">
          {formatMonth(month)}
        </h2>
        <div className="flex items-center gap-1">
          <IconButton label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}>
            <ChevronLeft className="size-5" aria-hidden />
          </IconButton>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setMonth(startOfMonth(new Date()))
              setSelected(new Date())
            }}
          >
            Today
          </Button>
          <IconButton label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}>
            <ChevronRight className="size-5" aria-hidden />
          </IconButton>
        </div>
      </div>

      {loading ? (
        <TaskListSkeleton rows={4} />
      ) : tabletUp ? (
        <>
          <MonthGrid month={month} byDay={byDay} now={now} selected={selected} onSelect={setSelected} />
          {selected && (
            <section className="mt-6" aria-live="polite">
              <h2 className="mb-3 text-xl font-semibold text-fg">
                {isSameDay(selected, now) ? 'Today' : formatWeekday(selected)},{' '}
                <span className="text-fg-muted">{formatDate(selected, { month: 'long' })}</span>
              </h2>
              {selectedTasks.length ? (
                <TaskList tasks={selectedTasks} now={now} />
              ) : (
                <p className="text-sm text-fg-muted">Nothing due on this day.</p>
              )}
            </section>
          )}
        </>
      ) : (
        <Agenda month={month} byDay={byDay} now={now} />
      )}
    </>
  )
}

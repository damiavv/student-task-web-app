import { cn } from './ui'

/** Page title with an italic burgundy emphasis phrase. */
export function PageHeader({ title, emphasis, after = '', description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="text-3xl leading-tight font-semibold text-fg md:text-4xl">
          {title} {emphasis && <em className="emph">{emphasis}</em>}
          {after}
        </h1>
        {description && <p className="mt-2 text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function SectionTitle({ children, count, action }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-fg">
        {children}
        {typeof count === 'number' && (
          <span className="rounded-full bg-soft px-2 py-0.5 font-sans text-xs font-bold text-accent">{count}</span>
        )}
      </h2>
      {action}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children, action, className, compact = false }) {
  return (
    <div className={cn('card flex flex-col items-center text-center', compact ? 'px-5 py-8' : 'px-6 py-12', className)}>
      {Icon && (
        <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-soft text-accent">
          <Icon className="size-7" aria-hidden />
        </span>
      )}
      <h3 className="text-lg font-semibold text-fg">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm text-fg-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-xl bg-soft', className)} aria-hidden />
}

export function TaskListSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading tasks">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="card flex items-center gap-4 p-4">
          <Skeleton className="size-6 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ProgressRing({ value, size = 120, stroke = 10, label }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={label || `${pct}% complete`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-soft" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          className="stroke-primary transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="absolute font-serif text-2xl font-semibold text-fg" aria-hidden>
        {pct}%
      </span>
    </div>
  )
}

export function ProgressBar({ value, label }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-soft"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
    </div>
  )
}

const STAT_TONES = {
  default: 'bg-soft text-accent',
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
}

export function StatCard({ icon: Icon, label, value, tone = 'default', hint }) {
  return (
    <div className="card flex flex-col gap-3 p-4 md:p-5">
      <span className={cn('grid size-10 place-items-center rounded-xl', STAT_TONES[tone])}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <p className="font-serif text-3xl leading-none font-semibold text-fg">{value}</p>
        <p className="mt-1.5 text-sm font-medium text-fg-muted">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-fg-muted">{hint}</p>}
      </div>
    </div>
  )
}

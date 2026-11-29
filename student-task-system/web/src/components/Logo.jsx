import { cn } from './ui'

export function LogoMark({ className, inverted = false }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('size-8 shrink-0', className)} aria-hidden>
      <rect width="64" height="64" rx="16" className={inverted ? 'fill-white dark:fill-burgundy-100' : 'fill-primary'} />
      <path
        d="M19 33.5l8.5 8.5L45 23"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={inverted ? 'stroke-burgundy-600' : 'stroke-burgundy-50 dark:stroke-[#0d0507]'}
      />
    </svg>
  )
}

export function Logo({ className, inverted = false, showText = true }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark inverted={inverted} />
      {showText && (
        <span className="font-serif text-lg font-semibold tracking-tight">
          Calm <span className="italic">Planner</span>
        </span>
      )}
    </span>
  )
}

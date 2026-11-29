import { forwardRef, useId } from 'react'
import { Check, Loader2 } from 'lucide-react'

export const cn = (...classes) => classes.filter(Boolean).join(' ')

const BUTTON_VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover shadow-sm',
  secondary: 'bg-card text-fg border border-line hover:bg-soft',
  ghost: 'text-fg hover:bg-soft',
  soft: 'bg-soft text-accent hover:bg-burgundy-100 dark:hover:bg-burgundy-900',
  danger: 'bg-card text-bad border border-line hover:bg-bad-soft',
}

const BUTTON_SIZES = {
  sm: 'min-h-10 px-3 text-sm',
  md: 'min-h-11 px-4 text-sm',
  lg: 'min-h-12 px-6 text-base',
}

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, className, children, disabled, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
})

export function IconButton({ label, className, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-xl text-fg-muted transition-colors duration-150 hover:bg-soft hover:text-fg',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

const PILL_TONES = {
  soft: 'bg-soft text-accent',
  neutral: 'bg-page text-fg-muted border border-line',
  ok: 'bg-ok-soft text-ok',
  bad: 'bg-bad-soft text-bad',
  warn: 'bg-warn-soft text-warn',
}

export function Pill({ tone = 'neutral', className, children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        PILL_TONES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}

/** Coloured subject tag. `tagClass` comes from subjectTag(). */
export function SubjectTag({ subject, tagClass, className }) {
  return (
    <span
      className={cn(
        tagClass,
        'inline-flex max-w-[12rem] items-center truncate rounded-full bg-[var(--tag-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--tag-fg)]',
        className,
      )}
    >
      {subject}
    </span>
  )
}

export function Card({ as: Tag = 'div', className, children, ...props }) {
  return (
    <Tag className={cn('card', className)} {...props}>
      {children}
    </Tag>
  )
}

/** Label + control + hint/error, wired up with ids for screen readers. */
export function Field({ label, hint, error, children, className, optional }) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
          {optional && <span className="ml-1 font-normal text-fg-muted">(optional)</span>}
        </label>
      )}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? 'true' : undefined })}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-bad">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-fg-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** Round checkbox with a 44px touch target. */
export function CheckButton({ checked, onChange, label, disabled, size = 'md' }) {
  const box = size === 'sm' ? 'size-5' : 'size-6'
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className="group -m-2 grid size-11 shrink-0 place-items-center rounded-full disabled:opacity-60"
    >
      <span
        className={cn(
          box,
          'grid place-items-center rounded-full border-2 transition-colors duration-150',
          checked
            ? 'border-primary bg-primary text-on-primary'
            : 'border-burgundy-300 bg-card group-hover:border-primary dark:border-burgundy-700',
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
      </span>
    </button>
  )
}

export function Spinner({ className }) {
  return <Loader2 className={cn('size-5 animate-spin text-accent', className)} aria-hidden />
}

export function SegmentedControl({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl border border-line bg-page p-1">
      {options.map((o) => {
        const Icon = o.icon
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors duration-150',
              active ? 'bg-card text-accent shadow-soft' : 'text-fg-muted hover:text-fg',
            )}
          >
            {Icon && <Icon className="size-4" aria-hidden />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

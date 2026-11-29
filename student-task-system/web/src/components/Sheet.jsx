import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn, IconButton } from './ui'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Accessible dialog: a bottom sheet on phones, a right-hand panel on tablet and desktop.
 * Closes on Escape or backdrop click, traps focus, and returns focus to where it was.
 */
export function Sheet({ open, onClose, title, description, children, footer, size = 'md' }) {
  const panel = useRef(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    if (!open) return undefined
    const previouslyFocused = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    const first = panel.current?.querySelector('[data-autofocus]') || panel.current?.querySelector(FOCUSABLE)
    first?.focus({ preventScroll: true })

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
      if (e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll(FOCUSABLE)]
        if (!items.length) return
        const firstEl = items[0]
        const lastEl = items[items.length - 1]
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault()
          lastEl.focus()
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault()
          firstEl.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <div className="animate-fade-in absolute inset-0 bg-burgundy-900/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={cn(
          'absolute flex flex-col bg-card shadow-lift',
          // phone: bottom sheet
          'animate-sheet-up inset-x-0 bottom-0 max-h-[92dvh] rounded-t-3xl',
          // tablet+: right panel
          'md:animate-sheet-left md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-full md:rounded-none md:rounded-l-3xl',
          size === 'sm' ? 'md:max-w-md' : 'md:max-w-xl',
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line md:hidden" aria-hidden />
        <header className="flex items-start gap-3 px-5 pt-4 pb-3 md:px-7 md:pt-7">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-2xl font-semibold text-fg">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-sm text-fg-muted">
                {description}
              </p>
            )}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mt-1 -mr-2">
            <X className="size-5" aria-hidden />
          </IconButton>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4 md:px-7">{children}</div>
        {footer && (
          <footer className="safe-bottom border-t border-line bg-card px-5 py-3 md:rounded-bl-3xl md:px-7 md:py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  )
}

import { useEffect, useId, useRef } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Modal dialog with a dark backdrop.
// Props: `open`, `onClose`, optional `title`, `children`.
// Behaves as a real dialog: labelled, focus moves in and is trapped, Escape and
// the backdrop close it, and focus returns to whatever opened it.
export default function Modal({ open, onClose, title, children }) {
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const opener = document.activeElement
    const focusable = () => [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)

    // Initial focus: an element marked autofocus, else the first control in
    // the body, else the dialog itself.
    const initial = panel.querySelector('[autofocus], [data-autofocus]') ||
      focusable().find((el) => !el.hasAttribute('data-modal-close')) || panel
    initial.focus({ preventScroll: true })

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        closeRef.current?.()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) { event.preventDefault(); panel.focus(); return }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || active === panel || !panel.contains(active))) {
        event.preventDefault(); last.focus()
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault(); first.focus()
      }
    }
    document.addEventListener('keydown', onKey, true)

    // Keep the page behind from scrolling while the dialog is open.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = previousOverflow
      if (opener instanceof HTMLElement && document.contains(opener)) opener.focus({ preventScroll: true })
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.() }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : 'Dialog'}
        tabIndex={-1}
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain bg-panel border border-line-strong rounded-t-2xl sm:rounded-2xl text-parchment"
      >
        {title && (
          <div className="flex items-center justify-between gap-3 pl-5 pr-2 py-1 border-b border-line sticky top-0 z-10 bg-panel">
            <h2 id={titleId} className="font-display text-lg font-bold text-gold">{title}</h2>
            <button
              type="button"
              data-modal-close
              onClick={onClose}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-2xl leading-none text-muted hover:text-parchment"
              aria-label="Close"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

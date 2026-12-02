import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

const WIDTH = 260 // popover width in px; shrinks on narrow screens
const EDGE = 12   // minimum gap to the viewport edge

// Reusable info popover. Hover or focus (desktop) or tap (mobile) the "i" for a
// plain-language explanation. Safe inside clickable cards: it stops click
// propagation. The visible mark is small, but the hit area is 44px.
export default function InfoTip({ title, children, ability, className = '' }) {
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [position, setPosition] = useState(null)
  const ref = useRef(null)
  const buttonRef = useRef(null)
  const id = useId()
  const open = hover || pinned

  useEffect(() => {
    if (!open) return
    const close = () => { setHover(false); setPinned(false) }
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) close() }
    const onKey = (e) => { if (e.key === 'Escape') close() }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  // Place the popover under the mark, clamped inside the viewport so it never
  // causes horizontal scrolling on a phone.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) { setPosition(null); return }
    const rect = buttonRef.current.getBoundingClientRect()
    const viewport = document.documentElement.clientWidth
    const width = Math.min(WIDTH, viewport - EDGE * 2)
    const left = Math.max(EDGE, Math.min(rect.left + rect.width / 2 - width / 2, viewport - width - EDGE))
    const below = rect.bottom - 6
    const flip = below + 160 > window.innerHeight && rect.top > 200
    setPosition({ left, width, ...(flip ? { bottom: window.innerHeight - rect.top - 6 } : { top: below }) })
  }, [open])

  if (!children && !title) return null

  return (
    <span ref={ref} className={`relative inline-flex align-middle ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={title ? `What is ${title}?` : 'More information'}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPinned((p) => !p); setHover(false) }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={(e) => { if (e.target.matches(':focus-visible')) setHover(true) }}
        onBlur={() => { setHover(false); setPinned(false) }}
        className="group -m-3 inline-flex h-11 w-11 cursor-help items-center justify-center rounded-full"
      >
        <span aria-hidden="true" className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-gold font-serif text-xs font-bold italic leading-none text-gold transition-colors group-hover:bg-gold group-hover:text-ink">
          i
        </span>
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          style={position ? { position: 'fixed', ...position } : { position: 'fixed', visibility: 'hidden' }}
          className="z-50 rounded-lg border border-line-strong bg-ink p-3 text-left text-sm font-normal normal-case leading-snug tracking-normal"
        >
          {title && <span className="mb-1 block font-display text-sm text-gold">{title}</span>}
          <span className="block text-parchment">{children}</span>
          {ability && <span className="mt-1 block text-xs uppercase tracking-wide text-muted">Uses {ability}</span>}
        </span>
      )}
    </span>
  )
}

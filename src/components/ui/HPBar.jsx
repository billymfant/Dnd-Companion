import { clamp } from '../../lib/dnd.js'

// Visual hit-point bar. Color shifts sage -> copper -> danger as HP drops;
// the numbers underneath carry the same information as text.
export default function HPBar({ current, max, showNumbers = true, className = '' }) {
  const safeMax = Math.max(1, Number(max) || 1)
  const cur = clamp(Number(current) || 0, 0, safeMax)
  const pct = Math.round((cur / safeMax) * 100)

  // Pick a fill color based on the percentage remaining.
  const color =
    pct > 50 ? 'var(--color-sage)' : pct > 25 ? 'var(--color-gold)' : 'var(--color-blood)'

  return (
    <div className={className}>
      <div
        role="progressbar"
        aria-label="Hit points"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={cur}
        aria-valuetext={`${cur} of ${safeMax} hit points`}
        className="h-3 w-full rounded-full bg-ink border border-line-strong overflow-hidden"
      >
        <div
          className="h-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      {showNumbers && (
        <div className="mt-1 text-xs text-muted">
          <span className="text-parchment font-semibold">{cur}</span> / {safeMax} HP
        </div>
      )}
    </div>
  )
}

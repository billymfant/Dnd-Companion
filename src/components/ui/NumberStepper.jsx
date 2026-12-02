import { useId } from 'react'

// A labelled number input with − / + buttons. Used for ability scores,
// HP, level, etc. Keeps everything as a controlled number.
export default function NumberStepper({
  label,
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  className = '',
}) {
  const id = useId()
  const set = (n) => onChange(Math.min(max, Math.max(min, n)))
  const current = Number(value)
  const name = label || 'value'
  const button = 'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center border border-line-strong bg-panel-2 text-lg text-parchment hover:border-gold hover:text-gold disabled:opacity-50 disabled:cursor-not-allowed'

  return (
    <div className={className}>
      {label && <label htmlFor={id} className="block text-xs text-muted mb-1">{label}</label>}
      <div className="flex items-stretch">
        <button
          type="button"
          aria-label={`Decrease ${name}`}
          disabled={current <= min}
          onClick={() => set(current - step)}
          className={`${button} rounded-l-lg`}
        >
          <span aria-hidden="true">−</span>
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          aria-label={label ? undefined : 'Value'}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => set(Number(e.target.value))}
          className="w-full min-w-0 min-h-11 text-center bg-ink text-parchment border-y border-line-strong py-1.5"
        />
        <button
          type="button"
          aria-label={`Increase ${name}`}
          disabled={current >= max}
          onClick={() => set(current + step)}
          className={`${button} rounded-r-lg`}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  )
}

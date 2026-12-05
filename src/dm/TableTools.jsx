import { useState } from 'react'
import { QUICK_DICE, rollD20, rollDie, rollExpression } from './dice.js'

const button = 'min-h-11 rounded border border-gold px-3 py-2 text-gold hover:bg-gold-soft disabled:opacity-50'
const small = 'min-h-11 min-w-11 rounded border border-panel-2 px-2 py-1 hover:border-gold disabled:opacity-50'
const field = 'min-h-11 rounded border border-panel-2 bg-ink px-2 py-1 text-parchment'
const panel = 'grid gap-3 rounded-lg border border-panel-2 bg-panel p-4'

export function DiceTray() {
  const [modifier, setModifier] = useState('0')
  const [mode, setMode] = useState('normal')
  const [expression, setExpression] = useState('')
  const [log, setLog] = useState([])
  const [error, setError] = useState('')
  const push = (label, total, detail) => setLog((all) => [{ id: crypto.randomUUID(), label, total, detail }, ...all].slice(0, 8))

  function d20() {
    const bonus = Number(modifier) || 0
    const result = rollD20({ modifier: bonus, mode })
    const note = result.natural20 ? ' · natural 20!' : result.natural1 ? ' · natural 1' : ''
    push(`d20${bonus ? (bonus > 0 ? ` + ${bonus}` : ` − ${-bonus}`) : ''}${mode === 'normal' ? '' : ` (${mode})`}`,
      result.total, `rolled ${result.rolls.join(' and ')}${result.rolls.length > 1 ? `, kept ${result.kept}` : ''}${note}`)
  }
  function custom(event) {
    event.preventDefault()
    const result = rollExpression(expression)
    if (!result) { setError('Write dice like 2d6+3 or d8.'); return }
    setError('')
    push(expression.replace(/\s+/g, ''), result.total, result.detail)
  }

  return <section className={panel} aria-labelledby="dice-tray">
    <h3 id="dice-tray" className="text-lg text-gold">Dice</h3>
    <div className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-sm">Modifier<input className={`${field} w-20`} type="number" value={modifier} onChange={(e) => setModifier(e.target.value)} /></label>
      <label className="grid gap-1 text-sm">Roll with<select className={field} value={mode} onChange={(e) => setMode(e.target.value)}>
        <option value="normal">Normal</option><option value="advantage">Advantage</option><option value="disadvantage">Disadvantage</option>
      </select></label>
      <button type="button" className={button} onClick={d20}>Roll d20</button>
    </div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Single dice">
      {QUICK_DICE.filter((sides) => sides !== 20).map((sides) => <button key={sides} type="button" className={small}
        onClick={() => { const value = rollDie(sides); push(`d${sides}`, value, `rolled ${value}`) }}>d{sides}</button>)}
    </div>
    <form className="flex flex-wrap items-end gap-2" onSubmit={custom}>
      <label className="grid gap-1 text-sm">Any dice<input className={`${field} w-32`} value={expression} placeholder="2d6+3" onChange={(e) => setExpression(e.target.value)} /></label>
      <button className={button}>Roll</button>
    </form>
    {error && <p role="alert">⚠ {error}</p>}
    <ol className="grid gap-1" aria-live="polite" aria-label="Recent rolls">
      {log.map((entry, index) => <li key={entry.id} className={index === 0 ? 'text-lg' : 'text-sm text-muted'}>
        <strong>{entry.total}</strong> · {entry.label} <span className="text-sm text-muted">({entry.detail})</span></li>)}
    </ol>
  </section>
}

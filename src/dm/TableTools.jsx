import { useState } from 'react'
import { QUICK_DICE, rollD20, rollDie, rollExpression } from './dice.js'
import {
  CONDITIONS, addCombatant, changeHp, missingInitiative, nextTurn, ordered, previousTurn,
  removeCombatant, rollInitiative, startCombat, toggleCondition, updateCombatant,
} from './combat.js'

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

function Row({ entry, active, combat, onCombat }) {
  const [amount, setAmount] = useState('')
  const [open, setOpen] = useState(false)
  const [removing, setRemoving] = useState(false)
  const value = Math.abs(Number(amount))
  const apply = (sign) => { if (value > 0) { onCombat(changeHp(combat, entry.id, sign * value)); setAmount('') } }
  const down = entry.hp === 0 && entry.maxHp !== null
  return <li className={`grid gap-2 rounded border p-3 ${active ? 'border-gold bg-gold-soft' : 'border-panel-2'}`} aria-current={active ? 'true' : undefined}>
    {entry.note && <details>
      <summary className="cursor-pointer text-sm text-gold">Tactics and loot for {entry.name}</summary>
      <p className="whitespace-pre-wrap pt-2 text-sm">{entry.note}</p>
    </details>}
    <div className="flex flex-wrap items-center gap-2">
      <label className="grid gap-1 text-sm">Init<input aria-label={`Initiative for ${entry.name}`} className={`${field} w-16`} type="number" value={entry.initiative ?? ''}
        onChange={(e) => onCombat(updateCombatant(combat, entry.id, { initiative: e.target.value }))} /></label>
      <button type="button" className={small} aria-label={`Roll for ${entry.name} with the app`} title="Roll with the app"
        onClick={() => onCombat(rollInitiative(combat, entry.id))}>🎲</button>
      <div className="grid min-w-32 flex-1">
        <strong className={down ? 'line-through' : ''}>{entry.name}</strong>
        <span className="text-sm text-muted">{entry.kind === 'player' ? 'Player character' : 'Creature'}{active && ' · acting now'}{down && ' · at 0 HP'}</span>
      </div>
      <label className="grid gap-1 text-sm">HP<input aria-label={`Hit points for ${entry.name}`} className={`${field} w-20`} type="number" min="0" value={entry.hp ?? ''}
        onChange={(e) => onCombat(updateCombatant(combat, entry.id, { hp: e.target.value, ...(entry.maxHp === null ? { maxHp: e.target.value } : {}) }))} /></label>
      {entry.maxHp !== null && <span className="text-sm text-muted">of {entry.maxHp}</span>}
      <label className="grid gap-1 text-sm">AC<input aria-label={`Armor class for ${entry.name}`} className={`${field} w-16`} type="number" min="0" value={entry.ac ?? ''}
        onChange={(e) => onCombat(updateCombatant(combat, entry.id, { ac: e.target.value }))} /></label>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <input aria-label={`Damage or healing amount for ${entry.name}`} className={`${field} w-24`} type="number" min="0" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <button type="button" className={small} disabled={!(value > 0)} onClick={() => apply(-1)}>Damage</button>
      <button type="button" className={small} disabled={!(value > 0)} onClick={() => apply(1)}>Heal</button>
      <button type="button" className={small} aria-expanded={open} onClick={() => setOpen(!open)}>Conditions{entry.conditions.length > 0 && ` (${entry.conditions.length})`}</button>
      {removing
        ? <><span>Remove {entry.name}?</span><button type="button" className={small} onClick={() => onCombat(removeCombatant(combat, entry.id))}>Remove</button><button type="button" className={small} onClick={() => setRemoving(false)}>Keep</button></>
        : <button type="button" className={small} onClick={() => setRemoving(true)}>Remove</button>}
    </div>
    {entry.conditions.length > 0 && <p className="text-sm"><strong>Conditions:</strong> {entry.conditions.join(', ')}</p>}
    {open && <div className="flex flex-wrap gap-2" role="group" aria-label={`Conditions for ${entry.name}`}>
      {CONDITIONS.map((condition) => <button key={condition} type="button" className={small} aria-pressed={entry.conditions.includes(condition)}
        onClick={() => onCombat(toggleCondition(combat, entry.id, condition))}>{entry.conditions.includes(condition) ? '✓ ' : ''}{condition}</button>)}
    </div>}
  </li>
}

export function CombatTracker({ combat, onCombat, party }) {
  const [name, setName] = useState('')
  const [hp, setHp] = useState('')
  const [ending, setEnding] = useState(false)

  if (!combat) return <section className={panel} aria-labelledby="combat-tracker">
    <h3 id="combat-tracker" className="text-lg text-gold">Combat</h3>
    <p>No fight is running. Press “Run this fight” on an encounter in the scene to load its creatures against your party, or start an empty fight and add creatures by hand.</p>
    <p className="text-sm text-muted">When a fight starts, everyone rolls initiative (a d20 plus their Dexterity modifier) and acts in order from highest to lowest.</p>
    <div><button type="button" className={button} onClick={() => onCombat(startCombat({ party }))}>Start an empty fight</button></div>
  </section>

  const order = ordered(combat)
  const missing = missingInitiative(combat)
  const current = order.find((entry) => entry.id === combat.turnId)
  function add(event) {
    event.preventDefault()
    if (!name.trim()) return
    onCombat(addCombatant(combat, { name, hp }))
    setName(''); setHp('')
  }

  return <section className={panel} aria-labelledby="combat-tracker">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 id="combat-tracker" className="text-lg text-gold">Combat · round {combat.round}</h3>{combat.name && <p className="text-sm text-muted">{combat.name}</p>}</div>
      {ending
        ? <div className="flex flex-wrap items-center gap-2"><span>End this fight and clear the tracker?</span>
          <button type="button" className={small} onClick={() => { setEnding(false); onCombat(null) }}>End fight</button>
          <button type="button" className={small} onClick={() => setEnding(false)}>Keep going</button></div>
        : <button type="button" className={small} onClick={() => setEnding(true)}>End fight</button>}
    </div>
    <p role="status" className="text-lg">{current ? <>It is <strong>{current.name}</strong>’s turn.</> :
      missing.length ? `Initiative still needed from: ${missing.join(', ')}. Type in what was rolled at the table, or let the app roll.` : 'Everyone has an initiative. Press “Begin first turn”.'}</p>
    {missing.length > 0 && <div className="flex flex-wrap gap-2" role="group" aria-label="Roll initiative with the app">
      {combat.combatants.some((c) => c.kind !== 'player' && c.initiative === null) &&
        <button type="button" className={small} onClick={() => onCombat(rollInitiative(combat, 'monster'))}>🎲 Roll for the creatures</button>}
      <button type="button" className={small} onClick={() => onCombat(rollInitiative(combat))}>🎲 Roll for everyone missing</button>
    </div>}
    <div className="flex flex-wrap gap-2">
      <button type="button" className={small} disabled={!current} onClick={() => onCombat(previousTurn(combat))}>Previous</button>
      <button type="button" className={button} disabled={!order.length} onClick={() => onCombat(nextTurn(combat))}>{current ? 'Next turn' : 'Begin first turn'}</button>
    </div>
    <ol className="grid gap-2" aria-label="Initiative order">
      {order.map((entry) => <Row key={entry.id} entry={entry} active={entry.id === combat.turnId} combat={combat} onCombat={onCombat} />)}
    </ol>
    <form className="flex flex-wrap items-end gap-2" onSubmit={add}>
      <label className="grid gap-1 text-sm">Add a creature<input className={field} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Goblin" /></label>
      <label className="grid gap-1 text-sm">HP<input className={`${field} w-20`} type="number" min="0" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
      <button className={small} disabled={!name.trim()}>Add</button>
    </form>
    <details className="rounded border border-panel-2 p-2">
      <summary className="cursor-pointer text-gold">🎲 App dice (when you are not rolling real ones)</summary>
      <div className="pt-2"><DiceTray /></div>
    </details>
    <p className="text-sm text-muted">Attack and damage rolls are made with real dice at the table: type the damage into “Amount”. Creature hit points and armor class come from the adventure.</p>
  </section>
}

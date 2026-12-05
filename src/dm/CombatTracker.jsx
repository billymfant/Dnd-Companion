import { cloneElement, useState } from 'react'
import CombatActions from './CombatActions.jsx'
import { CONDITIONS, addCombatant, changeHp, isDefeated, missingInitiative, moveAheadInTie, nextTurn, ordered,
  removeCombatant, rollInitiative, startCombat, toggleCondition, updateCombatant } from './combat.js'
import { undoCombatAction, withCombatLog } from './combat-actions.js'

const field = 'sr-input w-full'
const control = 'dm-control'

function hpText(entry) {
  return `${entry.hp ?? '—'}${entry.maxHp == null ? '' : ` / ${entry.maxHp}`} HP · AC ${entry.ac ?? '—'}`
}

function CombatantRow({ entry, active, selected, tied, combat, onCombat, onTarget }) {
  const [removing, setRemoving] = useState(false)
  const edit = (key, value) => onCombat(updateCombatant(combat, entry.id, { [key]: value,
    ...(key === 'hp' && entry.maxHp === null && value !== '' && { maxHp: value }) }))
  return <li className="dm-combat-row" aria-current={active ? 'true' : undefined}>
    <div className="flex flex-wrap items-center gap-2">
      <label className="grid gap-1 text-sm">Init<input className={`${field} w-16`} aria-label={`Initiative for ${entry.name}`} type="number" value={entry.initiative ?? ''} onChange={(event) => edit('initiative', event.target.value)} /></label>
      {entry.initiative == null && !isDefeated(entry) && <button className={control} type="button" aria-label={`Roll for ${entry.name} with the app`}
        onClick={() => onCombat(rollInitiative(combat, entry.id))}>Roll</button>}
      <button type="button" className="dm-combat-name" aria-pressed={selected} onClick={onTarget}>
        <strong>{entry.name}</strong><small>{hpText(entry)}{active ? ' · Acting now' : ''}{isDefeated(entry) ? ' · Down' : ''}</small>
      </button>
      {tied && <button type="button" className={control} aria-label={`Move ${entry.name} ahead in tie`} onClick={() => onCombat(moveAheadInTie(combat, entry.id))}>Move up</button>}
    </div>
    {entry.conditions.length > 0 && <p className="text-sm text-gold">{entry.conditions.join(', ')}</p>}
    <details><summary className="cursor-pointer text-sm text-muted">Stats, conditions{entry.note ? ', tactics and loot' : ''}</summary>
      <div className="grid gap-2 pt-2">
        {entry.note && <p className="whitespace-pre-wrap text-sm">{entry.note}</p>}
        <div className="flex flex-wrap gap-2">
          <label className="grid gap-1 text-sm">HP<input className={`${field} w-20`} aria-label={`Hit points for ${entry.name}`} type="number" min="0" value={entry.hp ?? ''} onChange={(event) => edit('hp', event.target.value)} /></label>
          <label className="grid gap-1 text-sm">AC<input className={`${field} w-20`} aria-label={`Armor class for ${entry.name}`} type="number" min="0" value={entry.ac ?? ''} onChange={(event) => edit('ac', event.target.value)} /></label>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={`Conditions for ${entry.name}`}>
          {CONDITIONS.map((condition) => <button key={condition} type="button" className={control} aria-pressed={entry.conditions.includes(condition)}
            onClick={() => onCombat(toggleCondition(combat, entry.id, condition))}>{condition}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          {removing && <span>Remove {entry.name}?</span>}
          <button type="button" className={control} onClick={() => removing ? onCombat(removeCombatant(combat, entry.id)) : setRemoving(true)}>Remove</button>
          {removing && <button type="button" className={control} onClick={() => setRemoving(false)}>Keep</button>}
        </div>
      </div>
    </details>
  </li>
}

export default function CombatTracker({ combat, onCombat, party, board, campaignId }) {
  const [selected, setSelected] = useState('')
  const [review, setReview] = useState(null)
  const [amount, setAmount] = useState('')
  const [actionNote, setActionNote] = useState('')
  const [ending, setEnding] = useState(false)
  const [warning, setWarning] = useState('')
  if (!combat) return <div className="grid gap-3">{board}<section className="dm-action-card" aria-label="Combat">
    <h3 className="text-lg text-gold">Combat</h3>
    <p>Start a fight from this scene’s encounters or add participants yourself.</p>
    <button type="button" className="sr-button justify-self-start" onClick={() => onCombat(startCombat({ party }))}>Start an empty fight</button>
  </section></div>

  const order = ordered(combat)
  const current = order.find((entry) => entry.id === combat.turnId)
  const next = nextTurn(combat)
  const upcoming = next !== combat && order.find((entry) => entry.id === next.turnId)
  const missing = missingInitiative(combat)
  const foesDown = Boolean(current && order.some(({ kind }) => kind === 'monster') && order.every((row) => row.kind !== 'monster' || isDefeated(row)))
  const target = order.find(({ id }) => id === selected) ?? order.find((entry) => current && entry.kind !== current.kind && !isDefeated(entry)) ?? order[0]
  const choose = (id) => { if (!review) { setSelected(id); setAmount('') } }
  const tokenParticipant = (token) => {
    if (token.combatantId) return order.find(({ id }) => id === token.combatantId)
    if (token.kind === 'hero') {
      const byId = order.find((entry) => entry.partyId && `hero:${entry.partyId}` === token.id)
      if (byId) return byId
    }
    if (token.kind === 'enemy' && !token.id.startsWith(`enemy:${combat.name}:`)) return undefined
    const matches = order.filter((entry) => entry.name === token.name && (token.kind === 'hero' ? entry.kind === 'player' && !entry.partyId : entry.kind !== 'player'))
    return matches.length === 1 ? matches[0] : undefined
  }

  function advance() {
    if (review || !upcoming) return
    const turn = next.round !== combat.round ? `Round ${next.round} · ${upcoming.name} is up.` : `${upcoming.name} is up.`
    const ended = current?.timedConditions?.length ? ` · ${current.name}: ${current.timedConditions.join(', ')} ended.` : ''
    onCombat(withCombatLog(combat, next, `${turn}${ended}`))
    setSelected(''); setAmount(''); setActionNote(''); setWarning('')
  }

  function undo() {
    const previous = undoCombatAction(combat)
    if (!previous) { setWarning('This result can’t be undone because initiative or a character’s stats have changed. Check the roster and adjust the current values.'); return }
    onCombat(previous)
    setReview(null); setSelected(''); setAmount(''); setWarning('')
  }

  function applyAmount(event) {
    event.preventDefault()
    const score = Number(amount)
    if (!target || target.hp == null || amount === '' || !Number.isInteger(score) || score < 0 || score > 999 || review) return
    const heal = event.nativeEvent.submitter?.value === 'heal'
    const after = changeHp(combat, target.id, heal ? score : -score)
    const hp = after.combatants.find(({ id }) => id === target.id).hp
    onCombat(withCombatLog(combat, after, `${heal ? 'Healing' : `${current.name} · damage`} · ${target.name} ${target.hp} → ${hp} HP`))
    setAmount(''); setWarning('')
  }

  const endControls = ending ? <><span>End this fight and clear the tracker?</span><button type="button" className={control} onClick={() => {
    setEnding(false); setSelected(''); setAmount(''); setActionNote(''); onCombat(null)
  }}>End fight</button><button type="button" className={control} onClick={() => setEnding(false)}>Keep going</button></> :
    <button type="button" className={foesDown ? 'sr-button' : control} disabled={Boolean(review)} onClick={() => setEnding(true)}>End fight</button>

  return <section className="dm-combat" aria-label="Combat tracker">
    <header className="dm-combat-turn">
      <div className="grid gap-1" role="status" aria-live="polite">
        <h3 className="text-lg font-semibold text-gold">Combat · {current ? `round ${combat.round}` : 'initiative setup'}</h3>
        {combat.name && <span className="text-sm text-muted">{combat.name}</span>}
        {current ? <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><span>Acting now <strong>{current.name}</strong></span>
          {upcoming && <small className="text-muted">Up next · {upcoming.name}{next.round !== combat.round && ` · Round ${next.round}`}</small>}</div> :
          <p className="text-sm">{missing.length ? `${missing.length} still need initiative. Enter the totals or roll missing scores.` : 'Initiative is ready.'}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="sr-button" disabled={!upcoming || Boolean(review)} onClick={advance}>{current ? 'End turn' : 'Begin first turn'}</button>
        <button type="button" className={control} disabled={!combat.undo || Boolean(review)} onClick={undo}>Undo last change</button>
      </div>
    </header>
    {warning && <p role="alert">{warning}</p>}
    {board && cloneElement(board, { onTokenSelect: (token) => { const match = tokenParticipant(token); if (match) choose(match.id) }, tokenState: (token) => {
      const participant = tokenParticipant(token)
      if (participant?.id === current?.id && current) return 'acting'
      return participant && participant.id === target?.id ? 'target' : undefined
    } })}
    {current && <div className="dm-action-card">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg text-gold">Resolve an action</h3>{target && <span>{hpText(target)}</span>}</div>
      <label className="grid gap-1">Target<select className={field} aria-label="Target" disabled={Boolean(review)} value={target?.id ?? ''} onChange={(event) => choose(event.target.value)}>
        {order.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
      </select></label>
      <form className="flex flex-wrap items-end gap-2" onSubmit={applyAmount}>
        <label className="grid gap-1 text-sm">Final amount<input className={`${field} w-28`} type="number" min="0" max="999" required disabled={Boolean(review)} value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
        <button type="submit" value="damage" className="sr-button" disabled={!amount || target?.hp == null || Boolean(review)}>Apply damage</button>
        <button type="submit" value="heal" className={control} disabled={!amount || target?.hp == null || Boolean(review)}>Heal</button>
      </form>
      {combat.log?.[0] && <p className="dm-action-review" role="status">{combat.log[0]}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">{review ? 'Apply or discard the roll before ending the turn.' : foesDown ? 'No enemies standing. End the fight when you’re ready.' : current.hp === 0 && current.kind === 'player' ? 'At 0 HP. Check whether a death save is due.' :
          `Record another result if needed, or end ${current.name}’s turn.${upcoming ? ` ${upcoming.name} is next.` : ''}`}</p>
        {foesDown ? endControls : <button type="button" className={control} disabled={!upcoming || Boolean(review)} onClick={advance}>End turn</button>}
      </div>
      <CombatActions key={`${combat.round}:${current.id}`} actor={current} combat={combat} party={party} target={target} onCombat={onCombat} review={review} onReview={setReview} campaignId={campaignId} />
      <details><summary className="cursor-pointer py-2">Record another kind of action</summary><form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
        event.preventDefault()
        if (!actionNote.trim() || review) return
        onCombat(withCombatLog(combat, combat, `${current.name} · ${actionNote.trim()}`)); setActionNote('')
      }}>
        <label className="grid gap-1">Action note<input className={field} maxLength={120} value={actionNote} onChange={(event) => setActionNote(event.target.value)} placeholder="Dodged or moved behind cover" /></label>
        <button className={control} disabled={!actionNote.trim() || Boolean(review)}>Record action</button>
      </form></details>
    </div>}
    <div className="dm-action-card">
      <h3 className="text-lg text-gold">{current ? 'Turn order' : 'Set initiative'}</h3>
      {missing.length > 0 && <div className="flex flex-wrap gap-2" role="group" aria-label="Roll initiative with the app">
        {order.some((entry) => entry.kind === 'monster' && entry.initiative == null && !isDefeated(entry)) &&
          <button type="button" className={control} onClick={() => onCombat(rollInitiative(combat, 'monster'))}>Roll for the creatures</button>}
        <button type="button" className={control} onClick={() => onCombat(rollInitiative(combat))}>Roll for everyone missing</button>
      </div>}
      <ol aria-label="Initiative order">{order.map((entry, index) => <CombatantRow key={entry.id} entry={entry} active={entry.id === current?.id}
        selected={entry.id === target?.id} tied={entry.initiative != null && order[index - 1]?.initiative === entry.initiative} combat={combat} onCombat={(nextCombat) => {
          setReview(null); onCombat(nextCombat)
        }} onTarget={() => choose(entry.id)} />)}</ol>
      <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
        event.preventDefault()
        const values = new FormData(event.currentTarget)
        const name = String(values.get('name')).trim()
        if (!name || review) return
        onCombat(addCombatant(combat, { name, hp: values.get('hp'), kind: values.get('kind') })); event.currentTarget.reset()
      }}>
        <label className="grid gap-1 text-sm">Add participant<input className={field} name="name" maxLength={80} required /></label>
        <label className="grid gap-1 text-sm">Side<select className={field} name="kind"><option value="monster">Creature</option><option value="ally">Ally NPC</option></select></label>
        <label className="grid gap-1 text-sm">HP<input className={`${field} w-20`} name="hp" type="number" min="0" /></label>
        <button className={control} disabled={Boolean(review)}>Add</button>
      </form>
    </div>
    {combat.log?.length > 0 && <details className="dm-action-card"><summary className="dm-action-summary">Recent activity</summary><ol className="grid gap-2">{combat.log.map((line, index) => <li className="text-sm" key={`${index}:${line}`}>{line}</li>)}</ol></details>}
    {!foesDown && <div className="flex flex-wrap items-center gap-2">{endControls}</div>}
  </section>
}

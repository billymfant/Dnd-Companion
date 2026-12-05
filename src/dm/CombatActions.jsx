import { useState } from 'react'
import { abilityModifier, proficiencyBonus } from '../lib/dnd.js'
import { CLASSES_BY_KEY } from '../data/srd/classes.js'
import { CONDITIONS, updateCombatant } from './combat.js'
import { applyCombatResults, combatActions, normalizeCombatAction, previewCombatAction, resolveCombatTarget, SAVE_ABILITIES, withCombatLog } from './combat-actions.js'
import { rollD20 } from './dice.js'

const field = 'sr-input w-full'
const control = 'dm-control'
const blank = { name: '', damage: '', calculation: 'attack', bonus: '', ability: 'Dexterity', dc: '', saveSuccess: 'full', condition: '', endsNextTurn: false }
const heroSheet = (combatant, party) => party.find(({ id }) => id === combatant.partyId)?.sheet

function saveBonus(target, ability, party) {
  const sheet = heroSheet(target, party)
  const key = ability?.toLowerCase()
  const score = sheet?.abilities?.scores?.[key]
  if (!Number.isFinite(score)) return null
  const proficient = CLASSES_BY_KEY[sheet.identity?.classKey]?.savingThrows?.includes(key)
  return abilityModifier(score) + (proficient ? proficiencyBonus(sheet.level) : 0)
}

function CustomAction({ draft, onChange }) {
  const change = (key, value) => onChange({ ...draft, [key]: value })
  return <div className="dm-action-fields">
    <label>Name<input className={field} maxLength={80} value={draft.name} onChange={(e) => change('name', e.target.value)} placeholder="Claw, breath weapon, or trap" /></label>
    <label>How it resolves<select className={field} value={draft.calculation} onChange={(e) => onChange({ ...draft, calculation: e.target.value, saveSuccess: e.target.value === 'attack' ? 'full' : 'half' })}>
      <option value="attack">Attack against AC</option><option value="save">Saving throw</option><option value="direct">Damage or effect only</option>
    </select></label>
    {draft.calculation === 'attack' && <label>Attack bonus<input className={field} type="number" value={draft.bonus} onChange={(e) => change('bonus', e.target.value)} placeholder="4" /></label>}
    <label>Damage dice or amount<input className={field} maxLength={80} value={draft.damage} onChange={(e) => change('damage', e.target.value)} placeholder="2d6+2 or 5" /></label>
    <label>Damage type<input className={field} maxLength={40} value={draft.damageType ?? ''} onChange={(e) => change('damageType', e.target.value)} placeholder="Optional" /></label>
    {draft.calculation !== 'direct' && <>
      <label>{draft.calculation === 'attack' ? 'Save DC on hit (optional)' : 'Save DC'}<input className={field} type="number" min="1" max="50" value={draft.dc} onChange={(e) => change('dc', e.target.value)} /></label>
      {draft.dc !== '' && <>
        <label>Saving throw<select className={field} value={draft.ability} onChange={(e) => change('ability', e.target.value)}>{SAVE_ABILITIES.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Damage on a successful save<select className={field} value={draft.saveSuccess} onChange={(e) => change('saveSuccess', e.target.value)}>
          <option value="half">Half damage</option><option value="none">No damage</option><option value="full">Full damage</option>
        </select></label>
      </>}
    </>}
    <label>Condition<select className={field} value={draft.condition} onChange={(e) => change('condition', e.target.value)}><option value="">None</option>
      {CONDITIONS.map((name) => <option key={name}>{name}</option>)}
    </select></label>
    {draft.condition && <label className="dm-action-check"><input type="checkbox" checked={draft.endsNextTurn} onChange={(e) => change('endsNextTurn', e.target.checked)} /> Clear at the end of the target’s next turn</label>}
  </div>
}

export default function CombatActions({ actor, combat, party, target, onCombat, onReview, review, campaignId }) {
  const list = combatActions(actor, heroSheet(actor, party), campaignId)
  const [picked, setPicked] = useState(list.length ? '0' : 'custom')
  const [draft, setDraft] = useState(blank)
  const [targetIds, setTargetIds] = useState([])
  const [entries, setEntries] = useState({})
  const [rollMode, setRollMode] = useState('normal')
  const [tableTotal, setTableTotal] = useState('')
  const [natural, setNatural] = useState('ordinary')
  const selected = picked === 'custom' ? normalizeCombatAction({ ...draft,
    bonus: draft.calculation === 'attack' ? draft.bonus : null, dc: draft.calculation !== 'direct' ? draft.dc : null,
  }) : list[Number(picked)]
  const customReady = picked !== 'custom' || (selected && (draft.calculation !== 'attack' || selected.bonus !== null) && (draft.calculation !== 'save' || selected.dc !== null))
  const isAttack = selected?.bonus != null
  const targets = isAttack ? (target ? [target] : []) : combat.combatants.filter(({ id }) => targetIds.includes(id))
  const ready = Boolean(selected && customReady && targets.length && (!isAttack || target.ac != null))
  const reviewTargets = review ? combat.combatants.filter(({ id }) => review.ids.includes(id)) : []
  const results = reviewTargets.map((entry) => {
    const identity = heroSheet(entry, party)?.identity
    const race = identity?.race ?? identity?.species ?? ''
    const exempt = review.roll.action.exemptElfUndead && /\b(?:elf|undead)\b/i.test(typeof race === 'string' ? race : '') && !/half[ -]elf/i.test(race)
    return resolveCombatTarget(review.roll, entry, { exempt, ...entries[entry.id] })
  })
  const update = (id, fields) => setEntries((records) => ({ ...records, [id]: { ...records[id], ...fields } }))

  function roll(fromTable = false) {
    if (!ready) return
    const total = fromTable ? (natural === 'ordinary' ? Number(tableTotal) : (natural === 'one' ? 1 : 20) + selected.bonus) : undefined
    if (fromTable && (tableTotal === '' && natural === 'ordinary' || !Number.isInteger(total))) return
    const result = previewCombatAction(selected, targets, { total, natural, mode: rollMode })
    if (!result) return
    setEntries({})
    onReview({ roll: result, ids: targets.map(({ id }) => id) })
  }

  function apply() {
    if (!review || results.length !== review.ids.length || results.some(({ ready: resolved }) => !resolved)) return
    const after = applyCombatResults(combat, results)
    if (after === combat) return
    const resultText = results.map(({ id, condition, hp }) => {
      const before = combat.combatants.find((entry) => entry.id === id)
      const next = after.combatants.find((entry) => entry.id === id)
      return review.roll.hit ? `${before.name} ${hp ?? '—'} → ${next.hp ?? '—'} HP${condition ? `, ${condition}` : ''}` : `missed ${before.name}`
    }).join(' / ')
    onCombat(withCombatLog(combat, after, `${actor.name} · ${review.roll.action.name} · ${resultText}`))
    setEntries({})
    onReview(null)
  }

  return <details className="dm-action-card" open={actor.kind !== 'player' || undefined}>
    <summary className="dm-action-summary">{actor.kind === 'player' ? 'Roll or check an attack' : 'Creature actions'}</summary>
    {actor.hp === 0 ? <p className="text-sm text-muted">This combatant is at 0 HP. Record a ruling or apply healing below.</p> : <div className="grid gap-3">
      {!review && <>
        <label className="grid gap-1">{actor.kind === 'player' ? 'Action' : 'Creature action'}<select className={field} aria-label={actor.kind === 'player' ? 'Action' : 'Creature action'} value={picked} onChange={(e) => setPicked(e.target.value)}>
          {list.map((action, index) => <option key={`${action.name}-${index}`} value={String(index)}>{action.name}</option>)}
          <option value="custom">Enter an action</option>
        </select></label>
        {picked === 'custom' && <CustomAction draft={draft} onChange={setDraft} />}
        {picked === 'custom' && customReady && selected && <button className={`${control} justify-self-start`} type="button" onClick={() => {
          onCombat(updateCombatant(combat, actor.id, { actions: [...(actor.actions ?? []), selected] }))
          setPicked(String(list.length))
        }}>Save action for this fight</button>}
        {selected?.notes && <p className="text-sm text-muted">{selected.notes}</p>}
        {isAttack ? <p className="text-sm text-muted">{selected.bonus >= 0 ? '+' : ''}{selected.bonus} to hit · {selected.damage} {selected.damageType} · {target ? `Target: ${target.name} (AC ${target.ac ?? 'unset'})` : 'Choose a target.'}</p> :
          selected && <fieldset className="grid gap-1"><legend>Choose every affected target</legend><div className="flex flex-wrap gap-2">
            {combat.combatants.filter((entry) => entry.id !== actor.id).map((entry) => <label className="dm-action-check" key={entry.id}>
              <input type="checkbox" checked={targetIds.includes(entry.id)} onChange={(e) => setTargetIds((ids) => e.target.checked ? [...ids, entry.id] : ids.filter((id) => id !== entry.id))} />{entry.name}
            </label>)}
          </div></fieldset>}
        <div className="flex flex-wrap items-end gap-2">
          {isAttack && <label className="grid gap-1 text-sm">Roll with<select className={field} value={rollMode} onChange={(e) => setRollMode(e.target.value)}>
            <option value="normal">Normal</option><option value="advantage">Advantage</option><option value="disadvantage">Disadvantage</option>
          </select></label>}
          <button type="button" className="sr-button" disabled={!ready} onClick={() => roll()}>{isAttack ? 'Roll attack and damage' : 'Roll damage and review'}</button>
        </div>
        {isAttack && <details><summary className="cursor-pointer py-2">Use a roll from the table</summary><div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm">Attack roll total<input className={`${field} w-24`} type="number" disabled={natural !== 'ordinary'} value={tableTotal} onChange={(e) => setTableTotal(e.target.value)} /></label>
          <label className="grid gap-1 text-sm">Natural roll<select className={field} value={natural} onChange={(e) => setNatural(e.target.value)}>
            <option value="ordinary">Ordinary roll</option><option value="one">Natural 1</option><option value="twenty">Natural 20</option>
          </select></label>
          <button type="button" className={control} disabled={!ready || (natural === 'ordinary' && tableTotal === '')} onClick={() => roll(true)}>Check hit and roll damage</button>
        </div></details>}
      </>}
      {review && <section className="dm-action-review" aria-label="Review action results">
        <p role="status"><strong>{review.roll.action.name}</strong>{review.roll.attack && ` · ${review.roll.attack.total} vs AC ${reviewTargets[0]?.ac ?? '—'} · ${review.roll.attack.natural20 ? 'Critical hit' : review.roll.hit ? 'Hit' : 'Miss'}`}
          {review.roll.hit && ` · ${review.roll.damage} ${review.roll.action.damageType || 'damage'}${review.roll.action.damageType ? ' damage' : ''}`}</p>
        {review.roll.detail && <small className="text-muted">{review.roll.detail}</small>}
        {reviewTargets.map((entry, index) => {
          const result = results[index]
          const bonus = saveBonus(entry, review.roll.action.ability, party)
          return <div className="grid gap-2 border-t border-panel-2 pt-2" key={entry.id}>
            <strong>{entry.name}</strong>
            <div className="flex flex-wrap items-end gap-2">
              {result.needsSave && <><label className="grid gap-1 text-sm">{review.roll.action.ability} save for {entry.name} (DC {review.roll.action.dc})
                <input className={`${field} w-24`} type="number" value={entries[entry.id]?.save ?? ''} onChange={(e) => update(entry.id, { save: e.target.value })} /></label>
                {bonus !== null && <button type="button" className={control} onClick={() => update(entry.id, { save: String(rollD20({ modifier: bonus }).total) })}>Roll save for {entry.name}</button>}</>}
              {review.roll.hit && <label className="grid gap-1 text-sm">Final damage to {entry.name}<input className={`${field} w-24`} type="number" min="0" max="999" placeholder={String(result.damage)} value={entries[entry.id]?.override ?? ''} onChange={(e) => update(entry.id, { override: e.target.value })} /></label>}
              {review.roll.hit && entry.hp == null && result.damage > 0 && <label className="grid gap-1 text-sm">Starting HP for {entry.name}<input className={`${field} w-24`}
                type="number" min="1" max="999" value={entries[entry.id]?.startingHp ?? ''} onChange={(e) => update(entry.id, { startingHp: e.target.value })} /></label>}
            </div>
            {review.roll.hit && review.roll.action.condition && !result.passed && (result.needsSave || review.roll.action.dc == null) && <label className="dm-action-check">
              <input type="checkbox" checked={entries[entry.id]?.applyCondition !== false} onChange={(e) => update(entry.id, { applyCondition: e.target.checked })} />Apply {review.roll.action.condition}
            </label>}
            {review.roll.hit && <p className="text-sm text-muted">{!result.ready && result.hp == null && result.damage > 0 ? 'Enter the HP this target had before the hit.' :
              result.needsSave && !entries[entry.id]?.save ? 'Waiting for the saving throw.' : `${result.needsSave ? result.passed ? 'Save passed. ' : 'Save failed. ' : ''}${result.hp ?? '—'} → ${result.hp == null ? '—' : Math.max(0, result.hp - result.damage)} HP`}</p>}
          </div>
        })}
        <div className="flex flex-wrap gap-2"><button type="button" className="sr-button" disabled={!results.length || results.some(({ ready: resolved }) => !resolved)} onClick={apply}>{review.roll.hit ? 'Apply results' : 'Record miss'}</button>
          <button type="button" className={control} onClick={() => onReview(null)}>Discard roll</button></div>
      </section>}
    </div>}
  </details>
}

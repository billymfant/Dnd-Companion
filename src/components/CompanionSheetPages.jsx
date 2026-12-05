import { useId, useState } from 'react'
import { ABILITIES, SKILLS, abilityModifier, formatModifier, proficiencyBonus } from '../lib/dnd.js'
import { CLASSES_BY_KEY } from '../data/srd/classes.js'
import { CONDITIONS } from '../data/srd/conditions.js'
import { characterArt } from '../data/character-art.js'
import {
  MAX_NOTES, applyDamage, applyHealing, longRest, setHitPoints, setNotes, setSlotsUsed, toggleCondition,
} from '../pages/companion-library.js'

function Panel({ title, children }) {
  return <section className="cs-panel"><h3>{title}</h3>{children}</section>
}

function Values({ entries, className = '' }) {
  return <dl className={`cs-values ${className}`}>
    {entries.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value ?? '—'}</dd></div>)}
  </dl>
}

function Text({ value }) {
  return <p className="cs-text">{value || '—'}</p>
}

const spellName = (spell) => typeof spell === 'string' ? spell : spell?.name
const capitalize = (word) => word ? word[0].toUpperCase() + word.slice(1) : word

// The printable, read-only sheet. Three pages on paper: core numbers,
// character details, and spellcasting (only for spellcasters).
export default function CompanionSheetPages({ sheet }) {
  const { identity, hp, spellcasting: magic } = sheet
  const art = characterArt(sheet.premadeId)
  const banner = identity.bannerUrl ?? art?.banner
  const klass = CLASSES_BY_KEY[identity.classKey]
  const scores = sheet.abilities.scores
  const proficiency = proficiencyBonus(sheet.level)
  const skills = new Set((sheet.skills ?? []).map((skill) => skill.toLowerCase().replaceAll(' ', '_')))
  const saves = new Set(klass?.savingThrows ?? [])
  const mod = (ability) => abilityModifier(scores[ability])
  const expertise = new Set(sheet.expertise ?? [])
  const skillBonus = ({ key, ability }) => mod(ability) + proficiency * (expertise.has(key) ? 2 : Number(skills.has(key)))
  const perception = SKILLS.find(({ key }) => key === 'perception')
  const attack = sheet.quickAttack
  const inventory = sheet.inventory ?? []
  const weapons = inventory.filter(({ type }) => type === 'weapon')
  const features = sheet.features ?? []
  const slots = Object.entries(magic?.slots ?? {})
  const conditions = sheet.conditions ?? []
  const fullAbility = (key) => ABILITIES.find((ability) => ability.key === key)?.label ?? key

  return <div className="cs-document" data-character-skin={art?.skin}>
    <article className="cs-page" aria-labelledby="cs-core">
      {banner && <img className="cs-banner" src={banner} alt="" />}
      <header className="cs-page-header">
        <div><h2 id="cs-core">{identity.name}</h2><p>Character sheet</p></div>
        <Values entries={[
          ['Class & level', [sheet.class, sheet.level, identity.subclass].filter(Boolean).join(' · ')],
          ['Species', identity.race],
          ['Background', identity.background],
          ['Alignment', identity.alignment],
        ]} />
      </header>
      <div className="cs-core">
        <div className="cs-stack">
          <Panel title="Ability scores">
            <dl className="cs-abilities">{ABILITIES.map(({ key, label }) => <div key={key}>
              <dt>{label}</dt><dd><strong>{formatModifier(mod(key))}</strong><span>{scores[key]}</span></dd>
            </div>)}</dl>
            <p className="cs-hint">The large number is the modifier you add to rolls. The small one is the score.</p>
          </Panel>
          <Panel title="Saving throws"><dl className="cs-rows">
            {ABILITIES.map(({ key }) => <div key={key}>
              <dt>{key}{saves.has(key) && <span aria-label="proficient"> ◆</span>}</dt>
              <dd>{formatModifier(mod(key) + (saves.has(key) ? proficiency : 0))}</dd>
            </div>)}
          </dl></Panel>
          <Panel title="Skills"><dl className="cs-rows">
            {SKILLS.map((skill) => <div key={skill.key}>
              <dt>{skill.label.replace(' Of ', ' of ')} <small>({fullAbility(skill.ability)})</small>
                {skills.has(skill.key) && <span aria-label={expertise.has(skill.key) ? 'expertise' : 'proficient'}>{expertise.has(skill.key) ? ' ◆◆' : ' ◆'}</span>}</dt>
              <dd>{formatModifier(skillBonus(skill))}</dd>
            </div>)}
          </dl><p className="cs-hint">◆ proficient · ◆◆ expertise</p></Panel>
        </div>
        <div className="cs-stack">
          <Panel title="Combat">
            <Values entries={[
              ['Armor Class', sheet.ac],
              ['Initiative', formatModifier(mod('dexterity') + (sheet.originFeat === 'Alert' ? proficiency : 0))],
              ['Speed', `${sheet.speed} ft.`],
              ['Current HP', hp.current], ['Maximum HP', hp.max], ['Temporary HP', hp.temp ?? 0],
              ['Hit Dice', klass ? `${sheet.level}d${klass.hitDie}` : null],
              ['Proficiency', formatModifier(proficiency)],
              ['Passive Perception', 10 + skillBonus(perception)],
            ]} />
            {conditions.length > 0 && <p className="cs-conditions"><strong>Conditions:</strong> {conditions.join(', ')}</p>}
          </Panel>
          <Panel title="Attacks and spellcasting">
            {attack
              ? <p>{attack.name} · {formatModifier(attack.bonus)} to hit · {attack.damage} {formatModifier(attack.modifier)}</p>
              : <Text value={weapons.map(({ name }) => name).join(', ')} />}
            {attack && <p className="cs-hint">Roll a d20 and add the “to hit” number. If the total equals or beats the target’s Armor Class, roll the damage.</p>}
            {magic && <p>Spell save DC {magic.dc} · Spell attack {formatModifier(magic.attack)}</p>}
          </Panel>
          {sheet.quickTurn && <Panel title="On your turn"><p>{sheet.quickTurn}</p></Panel>}
          {sheet.quickResources?.length > 0 && <Panel title="Resources to track">
            <ul className="cs-list">{sheet.quickResources.map((line) => <li key={line}>{line}</li>)}</ul>
          </Panel>}
          <Panel title="Equipment">
            <ul>{inventory.map(({ id, name, qty, equipped }) => <li key={id}>{name}{qty > 1 ? ` × ${qty}` : ''}{equipped ? ' · Equipped' : ''}</li>)}</ul>
            {sheet.currency && <p className="cs-currency">{Object.entries(sheet.currency).map(([type, value]) => `${value} ${type.toUpperCase()}`).join(' · ')}</p>}
          </Panel>
        </div>
        <div className="cs-stack">
          <Panel title="Features and traits">
            <dl className="cs-features">{features.map(({ name, desc }) => <div key={name}><dt>{name}</dt>{desc && <dd>{desc}</dd>}</div>)}</dl>
          </Panel>
          {sheet.languages?.length > 0 && <Panel title="Languages">
            <Text value={sheet.languages.join(', ')} />
          </Panel>}
        </div>
      </div>
    </article>
    <article className="cs-page" aria-labelledby="cs-details">
      <header className="cs-page-header"><div><h2 id="cs-details">Character details</h2><p>{identity.name}</p></div></header>
      <div className="cs-details">
        <Panel title="Concept"><Text value={identity.description} /></Panel>
        <Panel title="Backstory"><Text value={identity.backstory} /></Panel>
        <Panel title="Appearance">
          {identity.avatarUrl && <img className="cs-portrait" src={identity.avatarUrl} alt={`Portrait of ${identity.name}`} />}
          <Text value={identity.appearance} />
        </Panel>
        <Panel title="Allies and affiliations"><Text value={identity.allies} /></Panel>
        <Panel title="Notes"><Text value={sheet.notes} /><div className="cs-write-lines" aria-hidden="true" /></Panel>
      </div>
    </article>
    {magic && <article className="cs-page" aria-labelledby="cs-magic">
      <header className="cs-page-header"><div><h2 id="cs-magic">Spellcasting</h2><p>{identity.name} · {sheet.class}</p></div>
        <Values entries={[
          ['Spellcasting ability', capitalize(magic.ability)],
          ['Spell save DC', magic.dc],
          ['Spell attack', formatModifier(magic.attack)],
        ]} />
      </header>
      <div className="cs-details">
        <Panel title="Spell slots">
          <Values entries={slots.map(([level, slot]) => [`Level ${level}`, `${slot.total - (slot.used ?? 0)} of ${slot.total} left`])} />
          {magic.note && <p className="cs-hint">{magic.note}</p>}
        </Panel>
        {[['Cantrips', magic.cantrips], ['Spells', magic.spells], ['Spellbook', magic.spellbook], ['Rituals', magic.rituals]].map(([label, list]) =>
          list?.length > 0 && <Panel key={label} title={label}>
            <ul className="cs-spells">{list.map(spellName).filter(Boolean).map((name) => <li key={name}>{name}</li>)}</ul>
          </Panel>)}
      </div>
    </article>}
  </div>
}

// On-screen controls for what changes during a session: hit points,
// conditions, spell slots, and notes. `onChange` receives a function that
// maps the current sheet to the next one, so every edit is saved by the owner.
export function SheetTracker({ sheet, onChange, shared = false }) {
  const id = useId()
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [confirmRest, setConfirmRest] = useState(false)
  const { hp } = sheet
  const slots = Object.entries(sheet.spellcasting?.slots ?? {})
  const active = new Set(sheet.conditions ?? [])
  const points = Math.max(0, Math.trunc(Number(amount)) || 0)

  function change(update, describe) {
    const next = update(sheet)
    onChange(update)
    setMessage(describe(next))
  }

  function hurt(event) {
    event.preventDefault()
    if (!points) return
    change((current) => applyDamage(current, points), (next) =>
      `Took ${points} damage. ${next.hp.current} of ${next.hp.max} hit points left${next.hp.current === 0 ? '. At 0 hit points you fall Unconscious and start making death saving throws' : ''}.`)
    setAmount('')
  }

  function heal() {
    if (!points) return
    change((current) => applyHealing(current, points), (next) => `Healed ${points}. Now at ${next.hp.current} of ${next.hp.max} hit points.`)
    setAmount('')
  }

  return <section className="ct-tracker companion-screen-only" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>At the table</h2>
    <p className="ct-lede">{shared ? 'Changes here sync with your table as you play.' : 'Track what changes while you play. Everything here saves to this device as you go.'}</p>
    <p className="ct-status" role="status" aria-live="polite">{message}</p>

    <div className="ct-grid">
      <div className="ct-block">
        <h3>Hit points</h3>
        <p className="ct-hp"><strong>{hp.current}</strong> / {hp.max}{hp.temp > 0 && <span> + {hp.temp} temporary</span>}</p>
        <form className="ct-row" onSubmit={hurt}>
          <label htmlFor={`${id}-amount`}>Amount</label>
          <input id={`${id}-amount`} type="number" inputMode="numeric" min="0" max="999" value={amount}
            onChange={(event) => setAmount(event.target.value)} />
          <button type="submit" className="sr-secondary" disabled={!points}>Take damage</button>
          <button type="button" className="sr-secondary" disabled={!points} onClick={heal}>Heal</button>
        </form>
        <div className="ct-row">
          <label htmlFor={`${id}-current`}>Current HP</label>
          <input id={`${id}-current`} type="number" inputMode="numeric" min="0" max={hp.max} value={hp.current}
            onChange={(event) => change((current) => setHitPoints(current, { current: event.target.value }), (next) => `Current hit points set to ${next.hp.current}.`)} />
          <label htmlFor={`${id}-temp`}>Temporary HP</label>
          <input id={`${id}-temp`} type="number" inputMode="numeric" min="0" max="999" value={hp.temp ?? 0}
            onChange={(event) => change((current) => setHitPoints(current, { temp: event.target.value }), (next) => `Temporary hit points set to ${next.hp.temp}.`)} />
        </div>
        <p className="ct-hint">Damage comes off temporary hit points first. Healing never restores them.</p>
      </div>

      {slots.length > 0 && <div className="ct-block">
        <h3>Spell slots</h3>
        {slots.map(([level, slot]) => {
          const left = slot.total - (slot.used ?? 0)
          return <div className="ct-row" key={level}>
            <span className="ct-slot-label">Level {level}: <strong>{left} of {slot.total}</strong> left</span>
            <button type="button" className="sr-secondary" disabled={left === 0} aria-label={`Use a level ${level} spell slot`}
              onClick={() => change((current) => setSlotsUsed(current, level, (slot.used ?? 0) + 1), () => `Used a level ${level} slot. ${left - 1} of ${slot.total} left.`)}>Use a slot</button>
            <button type="button" className="sr-secondary" disabled={left === slot.total} aria-label={`Restore a level ${level} spell slot`}
              onClick={() => change((current) => setSlotsUsed(current, level, (slot.used ?? 0) - 1), () => `Restored a level ${level} slot. ${left + 1} of ${slot.total} left.`)}>Restore</button>
          </div>
        })}
        <p className="ct-hint">Casting a levelled spell uses one slot. Cantrips are free.</p>
      </div>}

      <fieldset className="ct-block ct-conditions">
        <legend>Conditions</legend>
        <div>{CONDITIONS.map((condition) => <label key={condition}>
          <input type="checkbox" checked={active.has(condition)}
            onChange={() => change((current) => toggleCondition(current, condition), (next) =>
              next.conditions.includes(condition) ? `${condition} added.` : `${condition} removed.`)} />
          {condition}
        </label>)}</div>
      </fieldset>

      <div className="ct-block">
        <h3><label htmlFor={`${id}-notes`}>Notes</label></h3>
        <textarea id={`${id}-notes`} rows={4} maxLength={MAX_NOTES} value={sheet.notes ?? ''}
          placeholder="Names, clues, promises, treasure…"
          onChange={(event) => onChange((current) => setNotes(current, event.target.value))} />
        <div className="ct-row">
          {confirmRest
            ? <>
              <span>Restore all hit points and spell slots?</span>
              <button type="button" className="sr-secondary" onClick={() => {
                change(longRest, (next) => `Long Rest finished. ${next.hp.current} of ${next.hp.max} hit points, spell slots restored.`)
                setConfirmRest(false)
              }}>Yes, finish the rest</button>
              <button type="button" className="sr-text-button" onClick={() => setConfirmRest(false)}>Cancel</button>
            </>
            : <button type="button" className="sr-secondary" onClick={() => setConfirmRest(true)}>Finish a Long Rest</button>}
        </div>
      </div>
    </div>
  </section>
}

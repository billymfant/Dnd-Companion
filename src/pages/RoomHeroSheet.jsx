import { useEffect, useRef, useState } from 'react'
import { CharacterSheet, EditCharacterProfile } from './Companion.jsx'
import { SheetTracker } from '../components/CompanionSheetPages.jsx'
import { ABILITIES } from '../lib/dnd.js'
import { CLASSES_BY_KEY } from '../data/srd/classes.js'
import { advanceCampaignSheet, saveCampaignCharacter } from '../dm/campaign-characters.js'

// One table hero's sheet. `row` is the snake_case room row ({ id, hero_id, sheet, revision, level_awarded }).
// Edits show at once and are saved in order against the row's revision; a failed save shows its message,
// drops the rest of that batch and asks the room to reload (`onSaved` runs after every save settles).
// `children` may be a function of the sheet on screen, for actions that need the latest edits.
export default function RoomHeroSheet({ row, readOnly = false, back, backLabel, onSaved, notice, landmark, children }) {
  if (readOnly) return <CharacterSheet sheet={row.sheet} back={back} backLabel={backLabel} notice={notice} landmark={landmark}>
    {typeof children === 'function' ? children(row.sheet) : children}
  </CharacterSheet>
  return <HeroEditor key={row.id} row={row} back={back} backLabel={backLabel} onSaved={onSaved} notice={notice}
    landmark={landmark}>{children}</HeroEditor>
}

function HeroEditor({ row: polled, back, backLabel, onSaved, notice, landmark, children }) {
  const [row, setRow] = useState(polled)
  const [error, setError] = useState('')
  const [optimistic, setOptimistic] = useState(null)
  const displayed = useRef(null)
  const current = useRef(polled)
  const queue = useRef(Promise.resolve())
  const pending = useRef(0)
  const failedBatch = useRef(0)
  const settled = useRef(onSaved)
  settled.current = onSaved

  function receive(next) {
    current.current = next
    setRow(next)
  }

  // The room keeps polling; a polled row is taken only between saves and never older than the one held.
  useEffect(() => {
    if (!pending.current && polled.revision >= current.current.revision) receive(polled)
  }, [polled])

  function save(update) {
    const visible = displayed.current ?? current.current?.sheet
    try {
      if (visible) {
        displayed.current = update(visible)
        setOptimistic(displayed.current)
      }
    } catch (failure) {
      setError(failure.message)
      return Promise.resolve(false)
    }
    pending.current++
    const batch = failedBatch.current
    const operation = queue.current.then(async () => {
      if (batch !== failedBatch.current) return false
      const saved = current.current
      const sheet = update(saved.sheet)
      const revision = await saveCampaignCharacter(saved, sheet)
      receive({ ...saved, revision, sheet, level_awarded: sheet.level === saved.sheet.level && saved.level_awarded })
      setError('')
      return true
    }).catch((failure) => {
      failedBatch.current++
      setError(failure.message)
      return false
    }).finally(() => {
      if (--pending.current === 0) {
        displayed.current = null
        setOptimistic(null)
      }
      settled.current?.()
    })
    queue.current = operation
    return operation
  }

  const sheet = optimistic ?? row.sheet
  return <CharacterSheet sheet={sheet} back={back} backLabel={backLabel} notice={notice} landmark={landmark}
    editor={<>
      <p>{row.campaign_title ? `${row.campaign_title} · ` : ''}Shared campaign character</p>
      {error && <p role="alert">{error}</p>}
      <EditCharacterProfile key={row.id} identity={sheet.identity}
        onSave={(patch) => save((sheet) => ({ ...sheet, identity: { ...sheet.identity, ...patch } }))} />
      {row.level_awarded && <Advancement key={row.sheet.level} sheet={row.sheet} onSave={save} />}
      {sheet.campaignAdvancement?.length > 0 && <details className="cl-card companion-screen-only">
        <summary>Advancement history</summary>
        <ol>{sheet.campaignAdvancement.map(({ level, notes }) => <li key={level}>Level {level}{notes && ` · ${notes}`}</li>)}</ol>
      </details>}
    </>}
    tracker={sheet.hp && <SheetTracker sheet={sheet} shared onChange={(update) => { void save(update) }} />}>
    {typeof children === 'function' ? children(sheet) : children}
  </CharacterSheet>
}

function Advancement({ sheet, onSave }) {
  const [saving, setSaving] = useState(false)
  const klass = CLASSES_BY_KEY[sheet.identity.classKey]
  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    data.scores = Object.fromEntries(ABILITIES.map(({ key }) => [key, data[key]]))
    if (sheet.spellcasting || klass?.spellcastingAbility) {
      data.slots = Object.fromEntries(Array.from({ length: 9 }, (_, i) => String(i + 1)).flatMap((key) => {
        const total = Number(data[`slot-${key}`])
        return total ? [[key, { total, used: Math.min(total, sheet.spellcasting?.slots?.[key]?.used ?? 0) }]] : []
      }))
    }
    setSaving(true)
    try { await onSave((current) => advanceCampaignSheet(current, data)) }
    finally { setSaving(false) }
  }
  return <form className="ct-tracker companion-screen-only" aria-label="Record level-up" onSubmit={submit}>
    <h2>Level {sheet.level + 1} awarded</h2>
    <p>Record the upgrades approved by your DM. Leave the hit die blank to use fixed HP. Use your class rules for feature, feat, and spell choices.</p>
    <div className="ct-grid">
      <label className="sr-field">Hit die roll<input name="hpRoll" type="number" min="1" max={klass?.hitDie} /></label>
      <label className="sr-field">Subclass<input name="subclass" maxLength={70} defaultValue={sheet.identity.subclass ?? ''} /></label>
      <label className="sr-field">Armor Class<input name="ac" type="number" min="1" max="40" defaultValue={sheet.ac} required /></label>
      {ABILITIES.map(({ key, label }) => <label className="sr-field" key={key}>{label}
        <input name={key} type="number" min="1" max="30" defaultValue={sheet.abilities.scores[key]} required />
      </label>)}
      <label className="sr-field">New skill proficiencies<input name="skills" placeholder="Separate skills with commas" /></label>
      <label className="sr-field">New expertise<input name="expertise" placeholder="Separate skills with commas" /></label>
    </div>
    <label className="sr-field">Features and feats
      <textarea name="features" rows={3} maxLength={6000} placeholder="One per line. Use name | description." />
    </label>
    {(sheet.spellcasting || klass?.spellcastingAbility) && <>
      <div className="ct-grid">
        <label className="sr-field">New cantrips<input name="cantrips" placeholder="Separate spells with commas" /></label>
        <label className="sr-field">New spells<input name="spells" placeholder="Separate spells with commas" /></label>
      </div>
      <fieldset className="ct-block">
        <legend>Spell slot totals after leveling</legend>
        <div className="flex flex-wrap gap-2">{Array.from({ length: 9 }, (_, i) => i + 1).map((level) =>
          <label className="sr-field" key={level}>Level {level}
            <input className="w-16" name={`slot-${level}`} type="number" min="0" max="9" defaultValue={sheet.spellcasting?.slots?.[level]?.total ?? 0} />
          </label>)}</div>
      </fieldset>
    </>}
    <label className="sr-field">Advancement notes<textarea name="notes" rows={2} maxLength={2000} /></label>
    <button className="sr-button justify-self-start" disabled={saving}>Save level-up</button>
  </form>
}

import { useEffect, useState } from 'react'
import { getSheet, saveSheet } from '../../lib/characters.js'
import { applyLevelUp, levelUpOptions } from '../../lib/rules.js'
import { classFeaturesAtLevel } from '../../data/srd/index.js'
import { getSpellNote } from '../../data/srd/spellNotes.js'
import { spellsByClass } from '../../lib/open5e.js'
import { ABILITIES, MAX_LEVEL, formatModifier } from '../../lib/dnd.js'
import Modal from '../ui/Modal.jsx'
import Button from '../ui/Button.jsx'

const ORDINAL = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th']
const inputClass =
  'w-full rounded-lg bg-ink border border-panel-2 px-3 py-2 text-parchment focus:outline-none focus:border-gold'

// Guided level-up. All rules come from lib/rules.js: levelUpOptions says what
// this level offers and applyLevelUp re-derives the sheet, so HP, AC, features,
// proficiency bonus, subclass, spells and spell slots advance consistently.
export default function LevelUpWizard({ character, open, onClose }) {
  if (!open) return null
  const sheet = getSheet(character)
  const options = levelUpOptions(sheet)

  if (!options.canLevelUp) {
    const atCap = options.level >= MAX_LEVEL
    return (
      <Modal open={open} onClose={onClose} title="Level Up">
        <p className="text-muted" data-testid="levelup-unavailable">
          {atCap
            ? `This character is level ${MAX_LEVEL}, the highest level in the game. There is no further level to gain.`
            : 'Guided level-up is available for characters created with the new builder.'}
        </p>
      </Modal>
    )
  }
  // Keyed by the level being gained, so every level-up starts from a clean form.
  return <LevelUpForm key={options.newLevel} character={character} sheet={sheet} onClose={onClose} />
}

function LevelUpForm({ character, sheet, onClose }) {
  const build = sheet.build
  const [hpMode, setHpMode] = useState('avg')
  const [hpRoll, setHpRoll] = useState(null)
  const [asiKind, setAsiKind] = useState('one') // 'one' (+2) | 'two' (+1/+1) | 'feat'
  const [asiOne, setAsiOne] = useState('')
  const [asiTwoA, setAsiTwoA] = useState('')
  const [asiTwoB, setAsiTwoB] = useState('')
  const [featKey, setFeatKey] = useState('')
  const [featAbility, setFeatAbility] = useState('')
  const [subclassKey, setSubclassKey] = useState('')
  const [pickedCantrips, setPickedCantrips] = useState([])
  const [pickedSpells, setPickedSpells] = useState([])
  const [manualSpells, setManualSpells] = useState('')
  const [spellData, setSpellData] = useState({ status: 'idle', cantrips: [], spells: [], error: '' })
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const base = levelUpOptions(sheet)
  const { newLevel, hitDie, average, abilityScores, abilityRoom } = base
  const className = sheet.identity?.class || sheet.class || ''

  // ---- This level's ASI / feat choice ---------------------------------
  const feat = base.feats.find((f) => f.key === featKey) || null
  let asi = null
  let chosenFeat = null
  let asiValid = true
  if (base.asi) {
    if (asiKind === 'one') {
      asiValid = Boolean(asiOne) && abilityRoom[asiOne] >= 2
      if (asiValid) asi = { changes: { [asiOne]: 2 } }
    } else if (asiKind === 'two') {
      asiValid = Boolean(asiTwoA && asiTwoB) && asiTwoA !== asiTwoB && abilityRoom[asiTwoA] >= 1 && abilityRoom[asiTwoB] >= 1
      if (asiValid) asi = { changes: { [asiTwoA]: 1, [asiTwoB]: 1 } }
    } else {
      const abilityOk = !feat?.abilityChoices || (feat.abilityChoices.includes(featAbility) && abilityRoom[featAbility] >= 1)
      asiValid = Boolean(feat) && abilityOk
      if (asiValid) chosenFeat = { ...feat, ...(feat.abilityChoices ? { ability: featAbility } : {}) }
    }
  }

  // Re-read the options with that choice applied: a prepared caster's spell
  // count and the CON modifier both depend on this level's ability increase.
  const options = levelUpOptions(sheet, { asi, feat: chosenFeat })
  const plan = options.spells
  const wantCantrips = plan?.cantrips || 0
  const wantSpells = plan?.spells || 0
  const maxSpellLevel = plan?.maxSpellLevel || 0
  const needsSpellStep = wantCantrips > 0 || wantSpells > 0
  const needsCantripList = (base.spells?.cantrips || 0) > 0
  const needsSpellList = (base.spells?.spells || 0) > 0 || wantSpells > 0

  // Same spell source as the creation wizard's Spells step (Open5e SRD lists).
  useEffect(() => {
    if (!needsCantripList && !needsSpellList) return undefined
    let live = true
    setSpellData((d) => ({ ...d, status: 'loading', error: '' }))
    const levels = needsSpellList ? Array.from({ length: maxSpellLevel }, (_, i) => i + 1) : []
    Promise.all([
      needsCantripList ? spellsByClass(className, 0) : Promise.resolve([]),
      Promise.all(levels.map((lvl) => spellsByClass(className, lvl).then((list) => list.map((s) => ({ ...s, spellLevel: lvl }))))),
    ])
      .then(([cantrips, byLevel]) => {
        if (live) setSpellData({ status: 'ready', cantrips, spells: byLevel.flat(), error: '' })
      })
      .catch((e) => {
        if (live) setSpellData({ status: 'error', cantrips: [], spells: [], error: e.message || 'Could not load spells.' })
      })
    return () => { live = false }
  }, [className, needsCantripList, needsSpellList, maxSpellLevel, loadAttempt])

  const known = build.spellSelections || { cantrips: [], spells: [] }
  const listFailed = spellData.status === 'error'
  // If the spell list cannot be loaded, the player types names instead.
  const typed = manualSpells.split(',').map((n) => n.trim()).filter(Boolean)
  const addedCantrips = pickedCantrips.slice(0, wantCantrips)
  const addedSpells = (listFailed ? typed : pickedSpells).slice(0, wantSpells)

  // ---- Preview: the engine is the only place HP is computed ------------
  const opts = {
    hpMode,
    hpRoll,
    ...(asi ? { asi } : {}),
    ...(chosenFeat ? { feat: chosenFeat } : {}),
    ...(base.needsSubclass && subclassKey ? { subclassKey } : {}),
    addedCantrips,
    addedSpells,
  }
  const hpValid = hpMode === 'avg' || hpRoll != null
  let preview = null
  let previewError = ''
  if (hpValid) {
    try { preview = applyLevelUp(sheet, opts) } catch (e) { previewError = e.message }
  }
  const oldMax = Number(sheet.hp?.max) || 0
  const dieValue = hpMode === 'roll' ? hpRoll : average
  // Anything beyond this level's own die + CON comes from bonuses that count
  // for every level (a Constitution increase is retroactive; Tough; etc.).
  const hpGain = preview ? preview.hp.max - oldMax : 0
  const hpExtra = preview ? hpGain - Math.max(1, dieValue + options.conMod) : 0

  const subclassValid = !base.needsSubclass || Boolean(subclassKey)
  const spellsValid =
    !needsSpellStep || plan.optional || listFailed ||
    (spellData.status === 'ready' && addedCantrips.length === wantCantrips && addedSpells.length === wantSpells)
  const canConfirm = asiValid && subclassValid && hpValid && spellsValid && Boolean(preview)

  async function confirm() {
    setError('')
    let next
    try {
      next = applyLevelUp(sheet, opts)
    } catch (e) {
      setError(e.message)
      return
    }
    setSaving(true)
    const err = await saveSheet(character.id, next)
    setSaving(false)
    if (err) { setError(err.message || 'Could not save.'); return }
    onClose?.()
  }

  const toggle = (list, setList, name, max) => {
    if (list.includes(name)) setList(list.filter((n) => n !== name))
    else if (list.length < max) setList([...list, name])
  }

  return (
    <Modal open onClose={onClose} title={`Level Up → ${newLevel}`}>
      <div className="space-y-5">
        {/* HP */}
        <section>
          <h3 className="font-display text-lg text-gold mb-2">Hit Points</h3>
          <div className="flex gap-2 mb-2">
            <ModeBtn on={hpMode === 'avg'} onClick={() => setHpMode('avg')}>Average ({average})</ModeBtn>
            <ModeBtn on={hpMode === 'roll'} onClick={() => setHpMode('roll')}>Roll d{hitDie}</ModeBtn>
          </div>
          {hpMode === 'roll' && (
            <button
              type="button"
              onClick={() => setHpRoll(Math.floor(Math.random() * hitDie) + 1)}
              className="text-sm text-gold hover:underline mb-2"
            >
              🎲 {hpRoll != null ? `Rolled ${hpRoll} — reroll` : 'Roll the die'}
            </button>
          )}
          {preview ? (
            <p className="text-sm text-muted" data-testid="hp-gain">
              You gain <span className="text-parchment font-semibold">+{hpGain} HP</span>{' '}
              ({dieValue} {formatModifier(options.conMod)} CON for this level
              {hpExtra > 0 ? `, plus ${hpExtra} from bonuses that count for every level, such as a higher Constitution modifier or Tough` : ''}).
              Maximum HP {oldMax} → {preview.hp.max}.
            </p>
          ) : (
            <p className="text-sm text-muted" data-testid="hp-gain">
              {hpValid ? 'Finish the choices below to see your new hit points.' : `Roll the d${hitDie} to see your new hit points.`}
            </p>
          )}
        </section>

        {/* Subclass */}
        {base.needsSubclass && (
          <section>
            <h3 className="font-display text-lg text-gold mb-2">{base.subclass.label}</h3>
            <select
              value={subclassKey}
              onChange={(e) => setSubclassKey(e.target.value)}
              data-testid="levelup-subclass"
              aria-label={base.subclass.label}
              className={inputClass}
            >
              <option value="">— Choose —</option>
              {base.subclass.options.map((o) => <option key={o.key} value={o.key}>{o.name}</option>)}
            </select>
            {subclassKey && (
              <p className="text-sm text-muted mt-1">{base.subclass.options.find((o) => o.key === subclassKey)?.desc}</p>
            )}
          </section>
        )}

        {/* ASI / Feat */}
        {base.asi && (
          <section>
            <h3 className="font-display text-lg text-gold mb-2">Ability Score Improvement</h3>
            <div className="flex gap-2 mb-2 flex-wrap">
              <ModeBtn on={asiKind === 'one'} onClick={() => setAsiKind('one')}>+2 to one</ModeBtn>
              <ModeBtn on={asiKind === 'two'} onClick={() => setAsiKind('two')}>+1 to two</ModeBtn>
              <ModeBtn on={asiKind === 'feat'} onClick={() => setAsiKind('feat')}>Take a Feat</ModeBtn>
            </div>
            {asiKind === 'one' && (
              <AbilitySelect value={asiOne} onChange={setAsiOne} scores={abilityScores} room={abilityRoom} amount={2} testId="asi-one" />
            )}
            {asiKind === 'two' && (
              <div className="grid grid-cols-2 gap-2">
                <AbilitySelect value={asiTwoA} onChange={setAsiTwoA} scores={abilityScores} room={abilityRoom} amount={1} exclude={asiTwoB} testId="asi-two-a" />
                <AbilitySelect value={asiTwoB} onChange={setAsiTwoB} scores={abilityScores} room={abilityRoom} amount={1} exclude={asiTwoA} testId="asi-two-b" />
              </div>
            )}
            {asiKind === 'feat' && (
              <>
                <select
                  value={featKey}
                  onChange={(e) => { setFeatKey(e.target.value); setFeatAbility('') }}
                  data-testid="levelup-feat"
                  aria-label="Feat"
                  className={inputClass}
                >
                  <option value="">— Choose a feat —</option>
                  {base.feats.map((f) => <option key={f.key} value={f.key}>{f.name}</option>)}
                </select>
                {feat && <p className="text-sm text-muted mt-1">{feat.desc}</p>}
                {feat?.abilityChoices && (
                  <div className="mt-2">
                    <AbilitySelect
                      value={featAbility} onChange={setFeatAbility} scores={abilityScores} room={abilityRoom}
                      amount={1} only={feat.abilityChoices} testId="feat-ability"
                    />
                  </div>
                )}
              </>
            )}
            {asiKind !== 'feat' && (
              <p className="text-xs text-muted mt-2" data-testid="asi-cap-note">
                An ability score cannot go above 20, so abilities without enough room are greyed out.
                {asiKind === 'one' && ABILITIES.some((a) => abilityRoom[a.key] === 1) && ' A score of 19 can still take +1 — use “+1 to two”.'}
              </p>
            )}
          </section>
        )}

        {/* Spells */}
        {needsSpellStep && (
          <section data-testid="levelup-spells">
            <h3 className="font-display text-lg text-gold mb-1">New Spells</h3>
            <p className="text-sm text-muted mb-2">{spellIntro(plan, wantCantrips, wantSpells, maxSpellLevel)}</p>
            {spellData.status === 'loading' && <p className="text-muted text-sm py-2">Consulting the grimoire…</p>}
            {listFailed && (
              <div className="space-y-2">
                <p className="text-blood text-sm" role="alert">
                  The spell list could not be loaded ({spellData.error}).
                </p>
                <button type="button" onClick={() => setLoadAttempt((n) => n + 1)} className="text-sm text-gold hover:underline">
                  Try again
                </button>
                {wantSpells > 0 && (
                  <label className="block text-sm text-muted">
                    Or type up to {wantSpells} spell name{wantSpells === 1 ? '' : 's'}, separated by commas
                    <input
                      type="text" value={manualSpells} onChange={(e) => setManualSpells(e.target.value)}
                      data-testid="levelup-spells-manual" className={`${inputClass} mt-1`}
                    />
                  </label>
                )}
                <p className="text-xs text-muted">You can also confirm now and add the spells to your sheet later.</p>
              </div>
            )}
            {spellData.status === 'ready' && (
              <div className="space-y-3">
                {wantCantrips > 0 && (
                  <SpellGroup
                    testId="levelup-cantrips"
                    title={`Cantrips (${addedCantrips.length}/${wantCantrips})`}
                    spells={spellData.cantrips.filter((s) => !known.cantrips?.includes(s.name))}
                    chosen={addedCantrips}
                    full={addedCantrips.length >= wantCantrips}
                    onToggle={(name) => toggle(addedCantrips, setPickedCantrips, name, wantCantrips)}
                  />
                )}
                {wantSpells > 0 && Array.from({ length: maxSpellLevel }, (_, i) => i + 1).map((lvl) => (
                  <SpellGroup
                    key={lvl}
                    testId={`levelup-spells-${lvl}`}
                    title={`${ORDINAL[lvl]}-level spells${lvl === 1 ? ` (${addedSpells.length}/${wantSpells} chosen)` : ''}`}
                    spells={spellData.spells.filter((s) => s.spellLevel === lvl && !known.spells?.includes(s.name))}
                    chosen={addedSpells}
                    full={addedSpells.length >= wantSpells}
                    onToggle={(name) => toggle(addedSpells, setPickedSpells, name, wantSpells)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* New features preview */}
        <section>
          <h3 className="font-display text-lg text-gold mb-1">New at Level {newLevel}</h3>
          <NewFeatures classKey={build.classKey} level={newLevel} />
        </section>

        {(error || (previewError && asiValid && subclassValid)) && (
          <p className="text-blood text-sm" role="alert">{error || previewError}</p>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={confirm} disabled={!canConfirm || saving} data-testid="confirm-levelup">
            {saving ? 'Leveling…' : `Confirm Level ${newLevel}`}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function spellIntro(plan, cantrips, spells, maxLevel) {
  const parts = []
  if (cantrips > 0) parts.push(`${cantrips} new cantrip${cantrips === 1 ? '' : 's'}`)
  if (spells > 0) parts.push(`${spells} new spell${spells === 1 ? '' : 's'} of ${maxLevel > 1 ? `1st to ${ORDINAL[maxLevel]}` : '1st'} level`)
  const what = parts.join(' and ')
  if (plan.prepType === 'spellbook') return `Add ${what} to your spellbook.`
  if (plan.prepType === 'prepared') {
    return `You can prepare ${what}. This is optional — you may change your prepared spells after any long rest.`
  }
  return `Learn ${what}.`
}

function ModeBtn({ on, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
        on ? 'bg-gold text-ink' : 'bg-panel-2 text-parchment hover:brightness-125'
      }`}
    >
      {children}
    </button>
  )
}

// Ability picker that shows the current score and greys out abilities that
// cannot take `amount` more points without passing 20.
function AbilitySelect({ value, onChange, scores, room, amount, exclude, only, testId }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      data-testid={testId}
      aria-label={`Ability to raise by ${amount}`}
      className={inputClass}
    >
      <option value="">— Ability —</option>
      {ABILITIES.filter((a) => !only || only.includes(a.key)).map((a) => {
        const blocked = room[a.key] < amount
        return (
          <option key={a.key} value={a.key} disabled={blocked || a.key === exclude}>
            {a.label} {scores[a.key]}{blocked ? (room[a.key] === 0 ? ' (already 20)' : ' (would pass 20)') : ` → ${scores[a.key] + amount}`}
          </option>
        )
      })}
    </select>
  )
}

function SpellGroup({ title, spells, chosen, full, onToggle, testId }) {
  return (
    <div data-testid={testId}>
      <h4 className="text-sm font-semibold text-parchment mb-1">{title}</h4>
      {spells.length === 0 ? (
        <p className="text-xs text-muted">No more spells to choose here.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
          {spells.map((s) => {
            const on = chosen.includes(s.name)
            return (
              <button
                key={s.slug || s.name}
                type="button"
                aria-pressed={on}
                disabled={!on && full}
                title={getSpellNote(s.slug) || undefined}
                data-testid={`levelup-spell-${s.slug || s.name}`}
                onClick={() => onToggle(s.name)}
                className={`text-left rounded-lg px-3 py-2 text-sm transition disabled:opacity-40 ${
                  on ? 'bg-gold text-ink font-semibold' : 'bg-panel-2 text-parchment hover:brightness-125'
                }`}
              >
                {s.name}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function NewFeatures({ classKey, level }) {
  const feats = classFeaturesAtLevel(classKey, level)
  if (!feats.length) return <p className="text-sm text-muted">A stronger version of your abilities.</p>
  return (
    <ul className="text-sm text-muted list-disc pl-5 space-y-0.5">
      {feats.map((f) => <li key={f.name}><span className="text-parchment">{f.name}</span> — {f.desc}</li>)}
    </ul>
  )
}

// ---------------------------------------------------------------
// Rules engine — the single, pure derivation layer used by BOTH
// character creation and level-up so the two never drift.
// No React, no Supabase. Reads SRD data from src/data/srd/*.
//
// Main exports:
//   effectiveAbilities(base, raceKey, subraceKey, improvements, raceChoiceBonuses)
//   deriveSheet(choices)        -> the canonical `sheet` jsonb document
//   computeAC(sheet)            -> AC from equipped armor / class features
//   maxHpForBuild(build)        -> max HP from level, hit dice and CURRENT CON
//   levelUpOptions(sheet)       -> what the next level offers (for the wizard)
//   applyLevelUp(sheet, opts)   -> the next level's sheet
// ---------------------------------------------------------------
import { abilityModifier, proficiencyBonus, armorClassFor, clampLevel, ABILITIES, MAX_LEVEL } from './dnd.js'
import {
  getRace, getSubrace, getClass, getBackground,
  getSubclassInfo, getSubclassOption,
  castsByLevel, buildSpellcasting, classFeaturesUpTo,
  levelUpSpellPicks, isAsiLevel, FEATS, getFeat,
} from '../data/srd/index.js'

const ABILITY_KEYS = ABILITIES.map((a) => a.key)
const ABILITY_LABEL = Object.fromEntries(ABILITIES.map((a) => [a.key, a.label]))
const SCHEMA_VERSION = 1
const ABILITY_HARD_CAP = 20

// Merge a {ability:+n} bonus map onto a running totals object (mutates+returns).
function addBonuses(into, bonuses) {
  if (!bonuses) return into
  for (const [k, v] of Object.entries(bonuses)) {
    into[k] = (into[k] || 0) + v
  }
  return into
}

// Sum all ability improvements (ASIs/feats) logged on the character.
// `improvements` is an array of { changes: {ability:+n} }.
function sumImprovements(improvements) {
  const total = {}
  for (const imp of improvements || []) addBonuses(total, imp?.changes)
  return total
}

// Effective ability scores = base + race + subrace + chosen race bonuses + improvements.
// Returns a {strength,dexterity,...} map, each capped at 20.
export function effectiveAbilities(base, raceKey, subraceKey, improvements = [], raceChoiceBonuses = null) {
  const race = getRace(raceKey)
  const subrace = getSubrace(raceKey, subraceKey)

  const out = {}
  for (const k of ABILITY_KEYS) out[k] = Number(base?.[k] ?? 10)

  addBonuses(out, race?.abilityBonuses)
  addBonuses(out, subrace?.abilityBonuses)
  addBonuses(out, raceChoiceBonuses) // e.g. Half-Elf's +1/+1
  addBonuses(out, sumImprovements(improvements))

  for (const k of ABILITY_KEYS) out[k] = Math.min(ABILITY_HARD_CAP, out[k])
  return out
}

// Ability scores for a stored build at a given level, including the one class
// feature that changes scores: Barbarian 20 "Primal Champion" (+4 STR and CON,
// and their maximum becomes 24).
function abilitiesForBuild(build, level = build.level, improvements = build.improvements) {
  const scores = effectiveAbilities(build.abilities?.base || {}, build.raceKey, build.subraceKey, improvements || [], build.raceChoiceBonuses)
  if (build.classKey === 'barbarian' && clampLevel(level || 1) >= 20) {
    for (const k of ['strength', 'constitution']) scores[k] = Math.min(24, scores[k] + 4)
  }
  return scores
}

// Feats recorded on a build (build.extraFeatures), resolved to their data.
// Older sheets stored only the feat's name, so fall back to matching on it.
function featsOnBuild(build) {
  const out = []
  for (const f of build?.extraFeatures || []) {
    if (f?.source && f.source !== 'Feat') continue
    const feat = getFeat(f?.key) || FEATS.find((x) => x.name === f?.name)
    if (feat) out.push(feat)
  }
  return out
}

// Unarmored AC (WITHOUT any shield bonus), accounting for class features:
// Barbarian 10+DEX+CON, Monk 10+DEX+WIS (lost while holding a shield),
// Draconic sorcerer 13+DEX.
export function unarmoredAC(classKey, abilities, { hasShield = false, subclassKey = null } = {}) {
  return armorClassFor({ classKey, subclassKey, scores: abilities, body: null, shield: hasShield }) - (hasShield ? 2 : 0)
}

// Full AC from a sheet: equipped armor (+ DEX within its cap) + shield, or the
// class's unarmored AC when no body armor is worn. Used by the inventory panel
// to recompute AC live when armor is equipped/removed, and by level-up. The
// formula itself is lib/dnd.js armorClassFor (shared with the 2024 model).
export function computeAC(sheet) {
  const inv = Array.isArray(sheet?.inventory) ? sheet.inventory : []
  const bodyItem = inv.find((i) => i?.equipped && i.armor && i.armor.category !== 'shield')
  const hasShield = inv.some((i) => i?.equipped && i.armor?.category === 'shield')
  const a = bodyItem?.armor
  return armorClassFor({
    classKey: sheet?.identity?.classKey,
    subclassKey: sheet?.build?.subclassKey ?? sheet?.identity?.subclass,
    scores: sheet?.abilities?.scores || {},
    body: a ? { base: a.baseAC, dexCap: a.addDex ? (a.dexMax ?? null) : 0 } : null,
    shield: hasShield,
  })
}

// Average HP gained per level for a hit die (PHB: half the die, plus 1).
export function averageHpForDie(hitDie) {
  return Math.floor(hitDie / 2) + 1
}

// The hit-die result (roll or average, WITHOUT Constitution) a progression
// entry stands for. New entries store it as `hpDie`. Entries saved before that
// only have `hpGain` (die + the CON modifier of the time), so recover the die
// from the CON the character had just before reaching that level.
function hpDieForEntry(entry, build, klass) {
  if (Number.isFinite(entry?.hpDie)) return entry.hpDie
  const average = averageHpForDie(klass.hitDie)
  if (!entry || entry.hpGain == null || entry.choices?.hpMode === 'avg') return average
  const earlier = (build.improvements || []).filter((i) => (i?.level ?? 0) < entry.level)
  const conThen = abilityModifier(abilitiesForBuild(build, entry.level - 1, earlier).constitution)
  return Math.min(klass.hitDie, Math.max(1, entry.hpGain - conThen))
}

// Max HP, recomputed from scratch every time so a Constitution change applies
// to every level already gained (PHB: +1 CON modifier = +1 HP per level):
//   level 1      hit die maximum + CON modifier
//   each level   that level's die result (stored roll, else the average) + CON
//                modifier, minimum 1
//   per level    Hill Dwarf +1, Tough feat +2, Draconic Bloodline sorcerer +1
export function maxHpForBuild(build) {
  const klass = getClass(build?.classKey)
  if (!klass) return 1
  const level = clampLevel(build.level || 1)
  const conMod = abilityModifier(abilitiesForBuild(build, level).constitution)

  const byLevel = {}
  ;(build.progression || []).forEach((entry, i) => { byLevel[entry?.level ?? i + 2] = entry })

  let hp = klass.hitDie + conMod
  for (let l = 2; l <= level; l++) {
    hp += Math.max(1, hpDieForEntry(byLevel[l], build, klass) + conMod)
  }

  let perLevel = getSubrace(build.raceKey, build.subraceKey)?.hpPerLevel || 0
  for (const feat of featsOnBuild(build)) perLevel += feat.hpPerLevel || 0
  if (klass.key === 'sorcerer' && build.subclassKey === 'draconic') perLevel += 1 // Draconic Resilience
  hp += perLevel * level
  return Math.max(1, hp)
}

// Union helper that preserves order and de-dupes (case-sensitive on strings).
function uniq(arr) {
  return [...new Set((arr || []).filter(Boolean))]
}

// ---------------------------------------------------------------
// deriveSheet — turn a wizard's `choices` into the canonical sheet.
//
// choices = {
//   identity: { name, alignment, description, personality, backstory },
//   raceKey, subraceKey, classKey, subclassKey, backgroundKey,
//   level (default 1),
//   abilities: { method, base: {strength,...} },
//   raceChoiceBonuses: {ability:+1,...} | null,   // Half-Elf, variant human
//   classSkills: [skillKey],                       // chosen from class list
//   raceSkills:  [skillKey],                       // Half-Elf Skill Versatility
//   avatarUrl?,
//   improvements?: [{level,source,changes}],       // carried from progression
//   progression?: [...],                           // carried on level-up
// }
// ---------------------------------------------------------------
export function deriveSheet(choices) {
  const level = clampLevel(choices.level || 1)
  const klass = getClass(choices.classKey)
  const race = getRace(choices.raceKey)
  const subrace = getSubrace(choices.raceKey, choices.subraceKey)
  const background = getBackground(choices.backgroundKey)
  if (!klass) throw new Error(`Unknown class: ${choices.classKey}`)
  if (!race) throw new Error(`Unknown race: ${choices.raceKey}`)

  const base = choices.abilities?.base || {}
  const improvements = choices.improvements || []
  const abilities = abilitiesForBuild(choices, level, improvements)

  // ---- Proficiencies -------------------------------------------------
  const skillMap = {}
  const grantSkills = (keys) => (keys || []).forEach((k) => { skillMap[k] = skillMap[k] || 'prof' })
  grantSkills(race?.proficiencies?.skills)              // fixed racial (Elf perception, Half-Orc intimidation)
  grantSkills(subrace?.proficiencies?.skills)
  grantSkills(choices.raceSkills)                       // Half-Elf chosen two
  grantSkills(klass.skillChoices ? choices.classSkills : [])
  grantSkills(background?.skills)                       // background's two

  const armor = uniq([
    ...(race?.proficiencies?.armor || []),
    ...(subrace?.proficiencies?.armor || []),
    ...(klass.proficiencies?.armor || []),
  ])
  const weapons = uniq([
    ...(race?.proficiencies?.weapons || []),
    ...(subrace?.proficiencies?.weapons || []),
    ...(klass.proficiencies?.weapons || []),
  ])
  const tools = uniq([
    ...(race?.proficiencies?.tools || []),
    ...(subrace?.proficiencies?.tools || []),
    ...(klass.proficiencies?.tools || []),
    ...(background?.tools || []),
  ])
  const languages = uniq([
    ...(race?.languages || []),
    ...(subrace?.languages || []),
  ])

  // ---- Features ------------------------------------------------------
  const features = []
  for (const t of race?.traits || []) features.push({ name: t.name, source: race.name, level: 1, desc: t.desc })
  for (const t of subrace?.traits || []) features.push({ name: t.name, source: subrace.name, level: 1, desc: t.desc })
  for (const f of classFeaturesUpTo(klass.key, level)) {
    features.push({ name: f.name, source: klass.name, level: f.level, desc: f.desc })
  }
  if (background?.feature) {
    features.push({ name: background.feature.name, source: background.name, level: 1, desc: background.feature.desc })
  }
  // Subclass (if chosen) — recorded as a feature; detailed subclass features layer in later.
  const subclassInfo = getSubclassInfo(klass.key)
  const subclassOpt = getSubclassOption(klass.key, choices.subclassKey)
  if (subclassOpt && level >= (subclassInfo?.level || 99)) {
    features.push({ name: subclassOpt.name, source: `${klass.name} (${subclassInfo.label})`, level: subclassInfo.level, desc: subclassOpt.desc })
  }
  // Feats and other choices logged during level-up.
  for (const f of choices.extraFeatures || []) {
    features.push({ name: f.name, source: f.source || 'Feat', level: f.level || level, desc: f.desc || '' })
  }

  // ---- Saving throws ------------------------------------------------
  // Class saves, plus saves from feats (Resilient) and the two class features
  // that grant them: Rogue 15 Slippery Mind (WIS), Monk 14 Diamond Soul (all).
  const saves = uniq([
    ...(klass.savingThrows || []),
    ...(choices.extraSaves || []),
    ...(klass.key === 'rogue' && level >= 15 ? ['wisdom'] : []),
    ...(klass.key === 'monk' && level >= 14 ? ABILITY_KEYS : []),
  ])

  // ---- HP / speed (AC is computed once the sheet exists) -------------
  const feats = featsOnBuild(choices)
  const maxHp = maxHpForBuild({ ...choices, level })
  const speed = (subrace?.speed ?? race?.speed ?? 30) + feats.reduce((n, f) => n + (f.speedBonus || 0), 0)

  // ---- Equipment & currency -----------------------------------------
  const inventory = [
    ...(klass.startingEquipment || []),
    ...(background?.equipment || []),
  ].map((name, i) => ({
    id: `start-${i}`,
    name,
    qty: 1,
    weight: 0,
    type: 'gear',
    equipped: false,
    attuned: false,
    desc: '',
  }))
  const currency = { cp: 0, sp: 0, ep: 0, gp: background?.startingGold || 0, pp: 0 }

  // ---- Spellcasting (level-aware; half casters start at level 2) ----
  const spellcasting = castsByLevel(klass.key, level)
    ? buildSpellcasting(klass.key, level, abilities[klass.spellcastingAbility], choices.spellSelections)
    : null

  const sheet = {
    identity: {
      name: choices.identity?.name || '',
      alignment: choices.identity?.alignment || '',
      background: background?.name || '',
      race: race.name,
      subrace: subrace?.name || '',
      class: klass.name,
      classKey: klass.key,
      subclass: choices.subclassKey || '',
      avatarUrl: choices.avatarUrl || '',
      description: choices.identity?.description || '',
      personality: choices.identity?.personality || { traits: '', ideals: '', bonds: '', flaws: '' },
      backstory: choices.identity?.backstory || '',
    },
    abilities: {
      base: { ...base },
      scores: abilities, // effective, for convenient rendering
      improvements,
      method: choices.abilities?.method || 'standard',
    },
    hp: { max: maxHp, current: maxHp, temp: 0, hitDice: { total: level, spent: 0, die: klass.hitDie } },
    proficiencies: {
      skills: skillMap,
      saves,
      armor,
      weapons,
      tools,
      languages,
    },
    features,
    spellcasting,
    inventory,
    currency,
    ac: 10, // set below from computeAC, the single AC path
    speed,
    combatState: { conditions: [], exhaustion: 0, deathSaves: { successes: 0, failures: 0 } },
    progression: choices.progression || [],
    meta: { createdAt: new Date().toISOString(), schemaVersion: SCHEMA_VERSION },
    // The choices used to build this sheet — the source of truth for re-derivation
    // on level-up (so the engine never drifts from creation).
    build: choices.level === level ? choices : { ...choices, level },
    // top-level mirrors read by lib/characters.js flatColumnsFromSheet:
    level,
    class: klass.name,
  }
  sheet.ac = computeAC(sheet)
  return sheet
}

// ---------------------------------------------------------------
// Level-up
// ---------------------------------------------------------------

// Names of feats a build already has (a feat can be taken only once).
function featKeysOnBuild(build) {
  return new Set(featsOnBuild(build).map((f) => f.key))
}

// Apply this level's ASI / feat ability increase to a score map (for previews).
function scoresWithPending(scores, pending) {
  const out = { ...scores }
  for (const [k, v] of Object.entries(pending?.asi?.changes || {})) {
    if (k in out) out[k] = Math.min(ABILITY_HARD_CAP, out[k] + (Number(v) || 0))
  }
  const featAbility = pending?.feat?.ability
  if (featAbility && featAbility in out) out[featAbility] = Math.min(ABILITY_HARD_CAP, out[featAbility] + 1)
  return out
}

// What the NEXT level offers this character — everything the level-up wizard
// needs to build its form without re-implementing rules. `pending` may carry
// the ASI/feat being considered, so prepared casters see the right count.
//   canLevelUp / reason     false at level 20 or without build data
//   hitDie, average, conMod for the Hit Points step
//   asi                     this level grants an ASI or feat
//   abilityScores           current effective scores
//   abilityRoom             points each score can still gain before 20
//   feats                   feats not already taken
//   needsSubclass, subclass this level (or an earlier one) owes a subclass pick
//   spells                  null, or { cantrips, spells, maxSpellLevel, prepType, optional }
export function levelUpOptions(sheet, pending = {}) {
  const build = sheet?.build
  const klass = getClass(build?.classKey)
  if (!build || !klass) return { canLevelUp: false, reason: 'This character has no builder data to level up from.' }
  const level = clampLevel(build.level || 1)
  if (level >= MAX_LEVEL) {
    return { canLevelUp: false, reason: `Level ${MAX_LEVEL} is the highest level a character can reach.`, level, newLevel: level }
  }
  const newLevel = level + 1
  const abilityScores = abilitiesForBuild(build, level)
  const abilityRoom = Object.fromEntries(ABILITY_KEYS.map((k) => [k, Math.max(0, ABILITY_HARD_CAP - abilityScores[k])]))
  const subclassInfo = getSubclassInfo(klass.key)
  const taken = featKeysOnBuild(build)
  const after = scoresWithPending(abilityScores, pending)
  return {
    canLevelUp: true,
    level,
    newLevel,
    hitDie: klass.hitDie,
    average: averageHpForDie(klass.hitDie),
    conMod: abilityModifier(after.constitution),
    asi: isAsiLevel(klass.key, newLevel),
    abilityScores,
    abilityRoom,
    feats: FEATS.filter((f) => !taken.has(f.key)),
    needsSubclass: Boolean(subclassInfo && newLevel >= subclassInfo.level && !build.subclassKey),
    subclass: subclassInfo,
    spells: levelUpSpellPicks(klass.key, level, newLevel, after[klass.spellcastingAbility], build.spellSelections),
  }
}

// Trimmed, de-duplicated new picks that are not already on the build.
function newPicks(added, existing) {
  const have = new Set(existing || [])
  return [...new Set((added || []).map((n) => String(n ?? '').trim()).filter(Boolean))].filter((n) => !have.has(n))
}

// ---------------------------------------------------------------
// applyLevelUp — derive the next level's sheet from the current one and the
// player's level-up choices. Re-derives via deriveSheet from the stored build
// so features/slots/profs stay consistent, while preserving live state
// (inventory + the AC it gives, currency, combat state, edited identity,
// toggled skills, spent slots and hit dice). Throws an Error with a
// player-readable message when a choice is not legal; never mutates `sheet`.
//
// opts = {
//   hpMode: 'avg' | 'roll',  hpRoll?: number (the die result if rolling),
//   asi?: { changes: {ability:+n} },        // ASI choice: +2 one or +1 two
//   feat?: { key, name, desc, ability? },    // OR a feat (ability for Resilient/Observant)
//   subclassKey?: string,                     // if this level grants the subclass
//   addedCantrips?: string[], addedSpells?: string[],
// }
// ---------------------------------------------------------------
export function applyLevelUp(sheet, opts = {}) {
  const build = JSON.parse(JSON.stringify(sheet.build || {}))
  const klass = getClass(build.classKey)
  if (!klass) throw new Error('Cannot level up: missing build/class data.')

  const level = clampLevel(build.level || 1)
  if (level >= MAX_LEVEL) {
    throw new Error(`Level ${MAX_LEVEL} is the highest level; this character cannot level up further.`)
  }
  const newLevel = level + 1
  const scoresBefore = abilitiesForBuild(build, level)

  // ---- Hit die for this level (Constitution is added at derivation) ----
  let hpDie = averageHpForDie(klass.hitDie)
  if (opts.hpMode === 'roll') {
    const roll = opts.hpRoll
    if (!Number.isInteger(roll) || roll < 1 || roll > klass.hitDie) {
      throw new Error(`Roll the d${klass.hitDie} first (a whole number from 1 to ${klass.hitDie}).`)
    }
    hpDie = roll
  }

  // ---- Ability Score Improvement or feat ------------------------------
  const asiChanges = opts.asi?.changes ? Object.entries(opts.asi.changes).filter(([, v]) => v) : null
  if (asiChanges && opts.feat) throw new Error('Choose either an Ability Score Improvement or a feat, not both.')
  if ((asiChanges || opts.feat) && !isAsiLevel(klass.key, newLevel)) {
    throw new Error(`${klass.name} level ${newLevel} does not grant an Ability Score Improvement or feat.`)
  }
  const overCap = (ability, amount) => new Error(
    `${ABILITY_LABEL[ability]} is ${scoresBefore[ability]} and cannot be raised above ${ABILITY_HARD_CAP}` +
    (amount === 2 && scoresBefore[ability] === ABILITY_HARD_CAP - 1 ? '; use +1 to two abilities instead.' : '; choose another ability.')
  )
  if (asiChanges) {
    const total = asiChanges.reduce((n, [, v]) => n + v, 0)
    const legal = asiChanges.every(([k, v]) => ABILITY_KEYS.includes(k) && (v === 1 || v === 2))
    if (!legal || total !== 2) {
      throw new Error('An Ability Score Improvement is +2 to one ability or +1 to two different abilities (two points in total).')
    }
    for (const [k, v] of asiChanges) if (scoresBefore[k] + v > ABILITY_HARD_CAP) throw overCap(k, v)
    build.improvements = [...(build.improvements || []), { level: newLevel, source: 'ASI', changes: Object.fromEntries(asiChanges) }]
  }
  if (opts.feat) {
    const feat = getFeat(opts.feat.key) || FEATS.find((f) => f.name === opts.feat.name) || opts.feat
    if (!feat?.name) throw new Error('Choose a feat.')
    const already = (build.extraFeatures || []).some((f) => (feat.key && f.key === feat.key) || f.name === feat.name)
    if (already) throw new Error(`This character already has the ${feat.name} feat.`)
    const entry = { key: feat.key, name: feat.name, source: 'Feat', level: newLevel, desc: feat.desc || opts.feat.desc || '' }
    if (feat.abilityChoices) {
      const ability = opts.feat.ability
      if (!feat.abilityChoices.includes(ability)) {
        throw new Error(`Choose which ability the ${feat.name} feat improves (${feat.abilityChoices.map((k) => ABILITY_LABEL[k]).join(', ')}).`)
      }
      if (scoresBefore[ability] + 1 > ABILITY_HARD_CAP) throw overCap(ability, 1)
      entry.ability = ability
      entry.name = `${feat.name} (${ABILITY_LABEL[ability]})`
      build.improvements = [...(build.improvements || []), { level: newLevel, source: `Feat: ${feat.name}`, changes: { [ability]: 1 } }]
      if (feat.grantsSave) build.extraSaves = [...new Set([...(build.extraSaves || []), ability])]
    }
    build.extraFeatures = [...(build.extraFeatures || []), entry]
  }

  // ---- Subclass --------------------------------------------------------
  if (opts.subclassKey) {
    const info = getSubclassInfo(klass.key)
    if (!getSubclassOption(klass.key, opts.subclassKey)) throw new Error(`Unknown ${klass.name} subclass: ${opts.subclassKey}.`)
    if (newLevel < info.level) throw new Error(`A ${klass.name} chooses a subclass at level ${info.level}.`)
    if (build.subclassKey && build.subclassKey !== opts.subclassKey) throw new Error('This character already has a subclass.')
    build.subclassKey = opts.subclassKey
  }

  build.level = newLevel
  const scoresAfter = abilitiesForBuild(build, newLevel)

  // ---- Spells ----------------------------------------------------------
  const sel = build.spellSelections || { cantrips: [], spells: [] }
  const addCantrips = newPicks(opts.addedCantrips, sel.cantrips)
  const addSpells = newPicks(opts.addedSpells, sel.spells)
  if (addCantrips.length || addSpells.length) {
    const allowed = levelUpSpellPicks(klass.key, level, newLevel, scoresAfter[klass.spellcastingAbility], sel)
    if (!allowed) throw new Error(`A level ${newLevel} ${klass.name} does not learn spells.`)
    if (addCantrips.length > allowed.cantrips) {
      throw new Error(`You can add at most ${allowed.cantrips} cantrip${allowed.cantrips === 1 ? '' : 's'} at this level (got ${addCantrips.length}).`)
    }
    if (addSpells.length > allowed.spells) {
      throw new Error(`You can add at most ${allowed.spells} spell${allowed.spells === 1 ? '' : 's'} at this level (got ${addSpells.length}).`)
    }
    build.spellSelections = {
      cantrips: [...(sel.cantrips || []), ...addCantrips],
      spells: [...(sel.spells || []), ...addSpells],
    }
  }

  build.progression = [
    ...(build.progression || []),
    {
      level: newLevel,
      hpDie, // die result only; CON is applied (retroactively) in maxHpForBuild
      hpGain: Math.max(1, hpDie + abilityModifier(scoresAfter.constitution)),
      choices: {
        hpMode: opts.hpMode === 'roll' ? 'roll' : 'avg',
        asi: asiChanges ? { changes: Object.fromEntries(asiChanges) } : null,
        feat: opts.feat ? { key: opts.feat.key || null, name: opts.feat.name, ability: opts.feat.ability || null } : null,
        subclassKey: opts.subclassKey || null,
        addedCantrips: addCantrips,
        addedSpells: addSpells,
      },
    },
  ]

  const next = deriveSheet(build)

  // ---- Preserve live state deriveSheet would reset to defaults --------
  // Identity: keep what the player edited (name, alignment, avatar, text…),
  // but class/race/subclass/background always come from the new derivation.
  const d = next.identity
  next.identity = {
    ...d,
    ...(sheet.identity || {}),
    background: d.background, race: d.race, subrace: d.subrace,
    class: d.class, classKey: d.classKey, subclass: d.subclass,
  }
  if (Array.isArray(sheet.inventory)) next.inventory = sheet.inventory
  next.currency = sheet.currency || next.currency
  next.combatState = sheet.combatState || next.combatState
  if (sheet.meta) next.meta = { ...next.meta, ...sheet.meta }
  if (sheet.proficiencies?.skills && typeof sheet.proficiencies.skills === 'object') {
    next.proficiencies.skills = { ...sheet.proficiencies.skills } // toggles + expertise set on the sheet
  }
  for (const [lvl, slot] of Object.entries(next.spellcasting?.slots || {})) {
    slot.used = Math.min(slot.total, Math.max(0, Number(sheet.spellcasting?.slots?.[lvl]?.used) || 0))
  }
  for (const key of Object.keys(sheet)) if (!(key in next)) next[key] = sheet[key]

  // AC from whatever armor is equipped (deriveSheet only knew starting gear).
  next.ac = computeAC(next)

  // HP: current rises by exactly what the maximum rose by (level gain plus
  // any retroactive Constitution / Tough increase).
  const oldMax = Number.isFinite(Number(sheet.hp?.max)) ? Number(sheet.hp.max) : maxHpForBuild(sheet.build)
  const oldCurrent = Number.isFinite(Number(sheet.hp?.current)) ? Number(sheet.hp.current) : oldMax
  next.hp.temp = sheet.hp?.temp || 0
  next.hp.current = Math.min(next.hp.max, oldCurrent + Math.max(0, next.hp.max - oldMax))
  next.hp.hitDice.spent = Math.min(next.hp.hitDice.total, Math.max(0, Number(sheet.hp?.hitDice?.spent) || 0))
  return next
}

// Convenience: proficiency bonus for a sheet's level (re-export wrapper).
export function sheetProficiencyBonus(sheet) {
  return proficiencyBonus(sheet?.level || 1)
}

// ---------------------------------------------------------------
// Spellcasting profiles + builders. Slot counts, cantrips, and spells-known
// scale by level via progression.js, so this supports both creation (level 1)
// and the level-up wizard (2–20).
//   prepType: 'known' | 'prepared' | 'spellbook'
//   casterType: 'full' | 'half' | 'pact'
// ---------------------------------------------------------------
import { abilityModifier, proficiencyBonus } from '../../lib/dnd.js'
import { spellSlotMap, cantripsKnown, spellsKnown } from './progression.js'

export const SPELLCASTING = {
  bard:     { ability: 'charisma',     prepType: 'known',    casterType: 'full' },
  cleric:   { ability: 'wisdom',       prepType: 'prepared', casterType: 'full' },
  druid:    { ability: 'wisdom',       prepType: 'prepared', casterType: 'full' },
  sorcerer: { ability: 'charisma',     prepType: 'known',    casterType: 'full' },
  warlock:  { ability: 'charisma',     prepType: 'known',    casterType: 'pact', pact: true },
  wizard:   { ability: 'intelligence', prepType: 'spellbook', casterType: 'full' },
  paladin:  { ability: 'charisma',     prepType: 'prepared', casterType: 'half' },
  ranger:   { ability: 'wisdom',       prepType: 'known',    casterType: 'half' },
}

// Does this class cast at the given level? Half casters start at level 2.
export function castsByLevel(classKey, level) {
  const cfg = SPELLCASTING[classKey]
  if (!cfg) return false
  return cfg.casterType === 'half' ? level >= 2 : level >= 1
}

// Convenience: casts at level 1 (used to gate the creation Spells step).
export function castsAtLevel1(classKey) {
  return castsByLevel(classKey, 1)
}

// How many cantrips this class knows at a level.
export function cantripCount(classKey, level) {
  return cantripsKnown(classKey, level)
}

// How many leveled spells to select at a level.
//   known     -> spellsKnown table
//   spellbook -> 6 + 2 per level after 1 (wizard adds 2 to spellbook each level)
//   prepared  -> ability mod + caster level (half casters use level/2), min 1
export function spellsToChoose(classKey, level, abilityScore) {
  const cfg = SPELLCASTING[classKey]
  if (!cfg || !castsByLevel(classKey, level)) return 0
  if (cfg.prepType === 'known') return spellsKnown(classKey, level)
  if (cfg.prepType === 'spellbook') return 6 + Math.max(0, level - 1) * 2
  const effLevel = cfg.casterType === 'half' ? Math.floor(level / 2) : level
  return Math.max(1, abilityModifier(abilityScore) + effLevel)
}

// Highest spell level this class can cast (and so learn/prepare) at a level:
// the top slot it has. Pact Magic slots are all one level, capped at 5th.
// 0 means "no spells yet" (non-casters, half casters at level 1).
export function maxSpellLevel(classKey, level) {
  const cfg = SPELLCASTING[classKey]
  if (!cfg || !castsByLevel(classKey, level)) return 0
  return Math.max(0, ...Object.keys(spellSlotMap(cfg.casterType, level)).map(Number))
}

// How many spells a prepared/spellbook caster may have prepared at once
// (ability mod + level, half casters use half level, minimum 1). null for
// casters who simply know their spells.
export function prepareLimit(classKey, level, abilityScore) {
  const cfg = SPELLCASTING[classKey]
  if (!cfg || !castsByLevel(classKey, level) || cfg.prepType === 'known') return null
  const effLevel = cfg.casterType === 'half' ? Math.floor(level / 2) : level
  return Math.max(1, abilityModifier(abilityScore) + effLevel)
}

// What a character may pick when going from `fromLevel` to `toLevel`, given
// the picks already on the build ({ cantrips:[], spells:[] }):
//   known     -> up to the class's Spells Known for the new level
//   spellbook -> a wizard copies 2 new spells into the book per level
//   prepared  -> up to the new prepare limit (optional: prepared casters can
//                change their list after any long rest)
// abilityScore is the spellcasting ability AFTER this level's ASI.
// Returns null for classes that do not cast at toLevel.
export function levelUpSpellPicks(classKey, fromLevel, toLevel, abilityScore, current) {
  const cfg = SPELLCASTING[classKey]
  if (!cfg || !castsByLevel(classKey, toLevel)) return null
  const haveCantrips = current?.cantrips?.length || 0
  const haveSpells = current?.spells?.length || 0
  let spells
  if (cfg.prepType === 'spellbook') spells = Math.max(0, toLevel - fromLevel) * 2
  else spells = Math.max(0, spellsToChoose(classKey, toLevel, abilityScore) - haveSpells)
  return {
    cantrips: Math.max(0, cantripsKnown(classKey, toLevel) - haveCantrips),
    spells,
    maxSpellLevel: maxSpellLevel(classKey, toLevel),
    prepType: cfg.prepType,
    optional: cfg.prepType === 'prepared',
  }
}

// Back-compat alias used by the creation wizard (always level 1).
export function levelOneSpellPicks(classKey, abilityScore, level = 1) {
  return spellsToChoose(classKey, level, abilityScore)
}

// Build the canonical sheet.spellcasting object from the player's picks.
export function buildSpellcasting(classKey, level, abilityScore, picks) {
  const cfg = SPELLCASTING[classKey]
  if (!cfg || !castsByLevel(classKey, level)) return null
  const mod = abilityModifier(abilityScore)
  const spells = picks?.spells || []
  const slotMap = spellSlotMap(cfg.casterType, level)
  const slots = {}
  for (const [lvl, total] of Object.entries(slotMap)) slots[lvl] = { total, used: 0 }
  return {
    ability: cfg.ability,
    prepType: cfg.prepType,
    pact: Boolean(cfg.pact),
    dc: 8 + proficiencyBonus(level) + mod,
    attack: proficiencyBonus(level) + mod,
    cantrips: picks?.cantrips || [],
    known: cfg.prepType === 'prepared' ? [] : spells,
    prepared: spells,
    // How many spells may be prepared at once (null for known-spell casters).
    prepareLimit: prepareLimit(classKey, level, abilityScore),
    slots,
  }
}

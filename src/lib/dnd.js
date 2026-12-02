// ---------------------------------------------------------------
// Pure D&D 5e rules helpers. No React, no Supabase — just math and
// reference data so the rest of the app can stay simple.
// ---------------------------------------------------------------

// The six core ability scores, in the canonical order.
export const ABILITIES = [
  { key: 'strength', label: 'STR' },
  { key: 'dexterity', label: 'DEX' },
  { key: 'constitution', label: 'CON' },
  { key: 'intelligence', label: 'INT' },
  { key: 'wisdom', label: 'WIS' },
  { key: 'charisma', label: 'CHA' },
]

// Ability modifier = floor((score - 10) / 2).  e.g. 16 -> +3, 8 -> -1
export function abilityModifier(score) {
  return Math.floor((Number(score) - 10) / 2)
}

// Format a modifier with an explicit sign, e.g. 3 -> "+3", -1 -> "-1".
export function formatModifier(mod) {
  return (mod >= 0 ? '+' : '') + mod
}

// Characters advance from level 1 to level 20; there is no level 21.
export const MIN_LEVEL = 1
export const MAX_LEVEL = 20

// Force any stored/typed level into the legal 1–20 range.
export function clampLevel(level) {
  const n = Math.floor(Number(level))
  if (!Number.isFinite(n)) return MIN_LEVEL
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, n))
}

// Proficiency bonus scales with level (PHB table): +2 at 1–4, +3 at 5–8,
// +4 at 9–12, +5 at 13–16, +6 at 17–20.
export function proficiencyBonus(level) {
  return Math.floor((clampLevel(level) - 1) / 4) + 2
}

// Bonus for one skill (or any ability check that can take proficiency).
//   rank: 'expertise' doubles the proficiency bonus; 'prof' / true adds it once;
//         anything falsy is untrained.
//   jackOfAllTrades (Bard 2+): half proficiency, rounded down, on untrained checks.
export function skillBonus(score, level, rank, { jackOfAllTrades = false } = {}) {
  const prof = proficiencyBonus(level)
  const mod = abilityModifier(score)
  if (rank === 'expertise') return mod + prof * 2
  if (rank) return mod + prof
  return mod + (jackOfAllTrades ? Math.floor(prof / 2) : 0)
}

// The ONE armor class formula, shared by the 2014 engine (lib/rules.js) and
// the 2024/story model (realm/character.js). Callers translate their own
// inventory shape into:
//   body:   null when no body armor is worn, else { base, dexCap }
//           dexCap null = full DEX (light), 2 = medium, 0 = no DEX (heavy)
//   shield: true when a shield is actually wielded (+2)
// Unarmored: 10 + DEX, plus CON for a Barbarian (shield allowed), plus WIS for
// a Monk (only with no shield); a Draconic Bloodline sorcerer uses 13 + DEX.
export function armorClassFor({ classKey, subclassKey, scores, body = null, shield = false }) {
  const mod = (key) => abilityModifier(scores?.[key] ?? 10)
  const dex = mod('dexterity')
  let base
  if (body) {
    const cap = body.dexCap
    base = Number(body.base) + (cap === null || cap === undefined ? dex : cap === 0 ? 0 : Math.min(cap, dex))
  } else if (classKey === 'barbarian') {
    base = 10 + dex + mod('constitution')
  } else if (classKey === 'monk' && !shield) {
    base = 10 + dex + mod('wisdom')
  } else if (classKey === 'sorcerer' && subclassKey === 'draconic') {
    base = 13 + dex
  } else {
    base = 10 + dex
  }
  return base + (shield ? 2 : 0)
}

// The 18 skills and the ability each one uses.
export const SKILLS = [
  { key: 'acrobatics', label: 'Acrobatics', ability: 'dexterity' },
  { key: 'animal_handling', label: 'Animal Handling', ability: 'wisdom' },
  { key: 'arcana', label: 'Arcana', ability: 'intelligence' },
  { key: 'athletics', label: 'Athletics', ability: 'strength' },
  { key: 'deception', label: 'Deception', ability: 'charisma' },
  { key: 'history', label: 'History', ability: 'intelligence' },
  { key: 'insight', label: 'Insight', ability: 'wisdom' },
  { key: 'intimidation', label: 'Intimidation', ability: 'charisma' },
  { key: 'investigation', label: 'Investigation', ability: 'intelligence' },
  { key: 'medicine', label: 'Medicine', ability: 'wisdom' },
  { key: 'nature', label: 'Nature', ability: 'intelligence' },
  { key: 'perception', label: 'Perception', ability: 'wisdom' },
  { key: 'performance', label: 'Performance', ability: 'charisma' },
  { key: 'persuasion', label: 'Persuasion', ability: 'charisma' },
  { key: 'religion', label: 'Religion', ability: 'intelligence' },
  { key: 'sleight_of_hand', label: 'Sleight of Hand', ability: 'dexterity' },
  { key: 'stealth', label: 'Stealth', ability: 'dexterity' },
  { key: 'survival', label: 'Survival', ability: 'wisdom' },
]

// All the dice types we offer in the roller.
export const DICE_TYPES = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100']

// Roll one die with the given number of sides (e.g. sidesFromType('d20') = 20).
export function sidesFromType(type) {
  return parseInt(String(type).replace('d', ''), 10) || 20
}

// Roll `count` dice of `type`, returning { rolls: [...], total }.
export function rollDice(type, count = 1) {
  const sides = sidesFromType(type)
  const rolls = []
  for (let i = 0; i < Math.max(1, count); i++) {
    rolls.push(Math.floor(Math.random() * sides) + 1)
  }
  return { rolls, total: rolls.reduce((a, b) => a + b, 0) }
}

// Clamp a number into a range — handy for HP edits.
export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

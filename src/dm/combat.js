// Initiative tracker state for the DM Helper. Pure functions over a plain
// object so the state can be saved with the session and unit-tested.
//
// combat = { round, turnId, combatants: [{ id, name, kind, initiative, hp,
//            maxHp, ac, conditions, note }] }
import { rollDie } from './dice.js'

export const CONDITIONS = [
  'Blinded', 'Charmed', 'Deafened', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible',
  'Paralyzed', 'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious', 'Concentrating',
]

const newId = () => crypto.randomUUID()
const number = (value) => (value === '' || value === null || value === undefined || Number.isNaN(Number(value)) ? null : Number(value))

// "3 giant eels, a hag and 1d4 wolves" -> [{count: 3, name: 'giant eels'}, ...]
// Counts given as dice ("1d4 wolves") cannot be known here: one entry is made
// and the dice stay in the name so the DM rolls and adds the rest.
export function parseCreatures(text) {
  return String(text || '')
    .split(/,|;|\band\b|\bplus\b|\n/i)
    .map((part) => part.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((part) => {
      const counted = part.match(/^(\d{1,2})\s*[x×]?\s+(.+)$/i)
      if (counted) return { count: Math.min(Number(counted[1]), 20), name: counted[2].trim() }
      const words = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }
      const worded = part.match(/^([a-z]+)\s+(.+)$/i)
      if (worded && words[worded[1].toLowerCase()]) return { count: words[worded[1].toLowerCase()], name: worded[2].trim() }
      return { count: 1, name: part }
    })
}

export function combatant({ name, kind = 'monster', initiative = null, hp = null, maxHp = null, ac = null, note = '' }) {
  const max = number(maxHp) ?? number(hp)
  return { id: newId(), name: String(name).trim().slice(0, 80) || 'Creature', kind, initiative: number(initiative), hp: number(hp) ?? max, maxHp: max, ac: number(ac), conditions: [], note }
}

// Starts a fight: every party member, plus the creatures of an encounter.
// Monsters get a rolled initiative; players tell the DM theirs.
export function startCombat({ party = [], creatures = '', roster = [], random = Math.random } = {}) {
  const heroes = party.map((hero) => combatant({ name: hero.name, kind: 'player', hp: hero.hp, maxHp: hero.maxHp, ac: hero.ac }))
  const groups = roster.length ? roster : parseCreatures(creatures)
  const monsters = groups.flatMap(({ count, name, hp, ac, initiativeModifier, tactics, traits, loot, page }) => {
    const size = Number.isInteger(count) ? Math.min(Math.max(count, 0), 20) : 1
    const note = [tactics, traits, loot && `Loot: ${loot}`, page > 0 && `PDF p. ${page}`].filter(Boolean).join('\n')
    return Array.from({ length: size }, (_, i) => combatant({
      name: size > 1 ? `${name} ${i + 1}` : name, hp, ac, note,
      initiative: rollDie(20, random) + (number(initiativeModifier) ?? 0),
    }))
  })
  return { round: 1, turnId: null, combatants: [...heroes, ...monsters] }
}

// Highest initiative first; players win ties; unset initiative goes last.
export function ordered(combat) {
  return [...combat.combatants].sort((a, b) =>
    (b.initiative ?? -Infinity) - (a.initiative ?? -Infinity) ||
    (a.kind === b.kind ? 0 : a.kind === 'player' ? -1 : 1) ||
    a.name.localeCompare(b.name))
}

export function addCombatant(combat, fields) {
  return { ...combat, combatants: [...combat.combatants, combatant(fields)] }
}

export function updateCombatant(combat, id, changes) {
  return {
    ...combat,
    combatants: combat.combatants.map((entry) => {
      if (entry.id !== id) return entry
      const next = { ...entry, ...changes }
      for (const key of ['initiative', 'hp', 'maxHp', 'ac']) if (key in changes) next[key] = number(changes[key])
      return next
    }),
  }
}

// Positive amount heals, negative damages. HP stays within 0..maxHp when a
// maximum is known.
export function changeHp(combat, id, amount) {
  return updateCombatant(combat, id, (() => {
    const entry = combat.combatants.find((c) => c.id === id)
    if (!entry || !Number.isFinite(amount)) return {}
    const raw = (entry.hp ?? 0) + amount
    return { hp: Math.max(0, entry.maxHp === null ? raw : Math.min(entry.maxHp, raw)) }
  })())
}

export function toggleCondition(combat, id, condition) {
  const entry = combat.combatants.find((c) => c.id === id)
  if (!entry) return combat
  const has = entry.conditions.includes(condition)
  return updateCombatant(combat, id, { conditions: has ? entry.conditions.filter((c) => c !== condition) : [...entry.conditions, condition] })
}

export function removeCombatant(combat, id) {
  const order = ordered(combat)
  let turnId = combat.turnId
  if (turnId === id) {
    const index = order.findIndex((c) => c.id === id)
    turnId = order.length > 1 ? order[(index + 1) % order.length].id : null
  }
  return { ...combat, turnId, combatants: combat.combatants.filter((c) => c.id !== id) }
}

// Moves to the next creature; passing the end of the order starts a new round.
export function nextTurn(combat) {
  const order = ordered(combat)
  if (!order.length) return combat
  const index = order.findIndex((c) => c.id === combat.turnId)
  if (index === -1) return { ...combat, turnId: order[0].id }
  const wraps = index === order.length - 1
  return { ...combat, turnId: order[wraps ? 0 : index + 1].id, round: combat.round + (wraps ? 1 : 0) }
}

export function previousTurn(combat) {
  const order = ordered(combat)
  const index = order.findIndex((c) => c.id === combat.turnId)
  if (index === -1) return combat
  if (index === 0) return combat.round > 1 ? { ...combat, turnId: order.at(-1).id, round: combat.round - 1 } : combat
  return { ...combat, turnId: order[index - 1].id }
}

// Everyone needs an initiative before the first turn can be called.
export const missingInitiative = (combat) => combat.combatants.filter((c) => c.initiative === null).map((c) => c.name)

export function restoreCombat(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.combatants)) return null
  const combatants = value.combatants.filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
    .map((c) => ({ ...c, conditions: Array.isArray(c.conditions) ? c.conditions.filter((x) => typeof x === 'string') : [], note: typeof c.note === 'string' ? c.note : '' }))
  return { round: Number.isInteger(value.round) && value.round > 0 ? value.round : 1, turnId: combatants.some((c) => c.id === value.turnId) ? value.turnId : null, combatants }
}

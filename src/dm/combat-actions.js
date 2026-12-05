import { CONDITIONS, updateCombatant } from './combat.js'
import { parseDice, rollD20, rollExpression } from './dice.js'
import { encounterActions } from '../data/encounter-actions.js'

export const SAVE_ABILITIES = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma']

function whole(value, min, max) {
  if (value == null || String(value).trim() === '') return null
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : null
}

export function normalizeCombatAction(source) {
  const name = typeof source?.name === 'string' ? source.name.trim().slice(0, 80) : ''
  const damage = String(source?.damage ?? '').trim().slice(0, 80)
  const bonus = whole(source?.bonus, -99, 99)
  const dc = whole(source?.dc, 1, 50)
  const ability = SAVE_ABILITIES.includes(source?.ability) ? source.ability : null
  if (!name || (whole(damage, 0, 999) === null && !parseDice(damage)) || (dc !== null && !ability)) return null
  const condition = CONDITIONS.includes(source.condition) ? source.condition : null
  return { name, damage, bonus, dc, ability, condition,
    damageType: typeof source.damageType === 'string' ? source.damageType.trim().slice(0, 40) : '',
    saveSuccess: ['half', 'none', 'full'].includes(source.saveSuccess) ? source.saveSuccess : 'none',
    endsNextTurn: Boolean(source.endsNextTurn), exemptElfUndead: Boolean(source.exemptElfUndead),
    notes: typeof source.notes === 'string' ? source.notes.slice(0, 450) : '' }
}

export function combatActions(entry, sheet, campaignId) {
  const attack = sheet?.quickAttack
  const damage = typeof attack?.damage === 'string' ? /^([\dd+\-]+)(?:\s+([a-z]+))?$/i.exec(attack.damage.trim()) : null
  const quick = damage && Number.isInteger(attack.modifier) && {
    ...attack, damage: `${damage[1]}${attack.modifier < 0 ? '' : '+'}${attack.modifier}`, damageType: damage[2] ?? '',
  }
  const actions = Array.isArray(entry?.actions) ? entry.actions : []
  const builtIn = entry?.kind === 'monster' ? encounterActions(campaignId, entry.name) : []
  return [quick, ...builtIn, ...actions].filter(Boolean).map(normalizeCombatAction).filter(Boolean)
}

export function previewCombatAction(action, targets, { random = Math.random, total, natural, mode = 'normal' } = {}) {
  action = normalizeCombatAction(action)
  if (!action || !targets.length || (action.bonus !== null && (targets.length !== 1 || !Number.isFinite(targets[0].ac)))) return null
  const attack = action.bonus === null ? null : total == null
    ? rollD20({ modifier: action.bonus, mode }, random)
    : { total, natural1: natural === 'one', natural20: natural === 'twenty', rolls: [] }
  const hit = !attack || attack.natural20 || (!attack.natural1 && attack.total >= targets[0].ac)
  const flat = whole(action.damage, 0, 999)
  const rolled = hit && flat === null ? rollExpression(action.damage, random, attack?.natural20) : null
  return { action, attack, hit, damage: hit ? Math.max(0, rolled?.total ?? flat ?? 0) : 0, detail: rolled?.detail ?? '' }
}

export function resolveCombatTarget(preview, target, { save, override, startingHp, applyCondition = true, exempt = false } = {}) {
  const { action, hit } = preview
  const needsSave = Boolean(hit && action.dc !== null && !exempt)
  const saveTotal = whole(save, -99, 150)
  const overrideDamage = whole(override, 0, 999)
  const passed = needsSave && saveTotal !== null && saveTotal >= action.dc
  const base = !passed || action.saveSuccess === 'full' ? preview.damage : action.saveSuccess === 'half' ? Math.floor(preview.damage / 2) : 0
  const damage = !hit ? 0 : overrideDamage ?? base
  const condition = hit && !exempt && !passed && applyCondition ? action.condition : null
  const hp = target.hp ?? whole(startingHp, 1, 999)
  return { id: target.id, damage, condition, needsSave, passed, hp, timed: action.endsNextTurn, ready:
    (!needsSave || saveTotal !== null) && (override == null || override === '' || overrideDamage !== null) && (damage === 0 || hp != null) }
}

export function applyCombatResults(combat, results) {
  if (!results.length || new Set(results.map(({ id }) => id)).size !== results.length ||
      !results.every((result) => result.ready && combat.combatants.some(({ id }) => id === result.id))) return combat
  return results.reduce((next, { id, damage, condition, timed, hp }) => {
    const target = next.combatants.find((entry) => entry.id === id)
    const addCondition = condition && !target.conditions.includes(condition)
    return updateCombatant(next, id, {
      ...(damage > 0 && { hp: Math.max(0, hp - damage), ...(target.maxHp == null && target.hp == null && { maxHp: hp }) }),
      ...(addCondition && { conditions: [...target.conditions, condition] }),
      ...(addCondition && timed && { timedConditions: [...(target.timedConditions ?? []), condition] }),
    })
  }, combat)
}

const vitals = (entry) => ({ hp: entry.hp ?? null, maxHp: entry.maxHp ?? null, conditions: entry.conditions ?? [], timedConditions: entry.timedConditions ?? [] })
const position = ({ turnId, round }) => ({ turnId, round })
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right)

export function withCombatLog(before, after, message) {
  const changes = before.combatants.flatMap((entry) => {
    const target = after.combatants.find(({ id }) => id === entry.id)
    if (!target) return []
    const old = vitals(entry)
    const current = vitals(target)
    const fields = Object.keys(old).filter((key) => !same(old[key], current[key]))
    return fields.length ? [{ id: entry.id, fields, old, current }] : []
  })
  return { ...after, log: [String(message).slice(0, 900), ...(before.log ?? [])].slice(0, 12),
    undo: { rows: changes, from: position(before), to: position(after) } }
}

export function undoCombatAction(combat) {
  const undo = combat.undo
  if (!undo || !same(position(combat), undo.to)) return null
  if (!Number.isInteger(undo.from?.round) || undo.from.round < 1 ||
      (undo.from.turnId !== null && !combat.combatants.some(({ id }) => id === undo.from.turnId))) return null
  let next = combat
  for (const { id, fields, old, current } of undo.rows) {
    const entry = next.combatants.find((participant) => participant.id === id)
    if (!entry || !old || !Array.isArray(fields) || !fields.every((field) => Object.hasOwn(old, field) && Object.hasOwn(vitals(entry), field) && same(vitals(entry)[field], current?.[field]))) return null
    const restoredMaximum = fields.includes('maxHp') ? old.maxHp : entry.maxHp
    if (fields.includes('hp') && old.hp > restoredMaximum && restoredMaximum != null) return null
    next = updateCombatant(next, id, Object.fromEntries(fields.map((field) => [field, old[field]])))
  }
  const { undo: _used, ...result } = next
  return { ...result, round: undo.from.round, turnId: undo.from.turnId, log: (combat.log ?? []).slice(1) }
}

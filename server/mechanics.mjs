import { randomUUID, randomInt } from 'node:crypto'
import { abilityModifier, SKILLS } from '../src/lib/dnd.js'
import { MONSTERS } from './protocol.mjs'
import { requireThat } from './errors.mjs'

export const rollDie = sides => randomInt(1, sides + 1)
export const characters = state => state.members.flatMap(m => m.character ? [m.character] : [])
export function event(stage, type, who, text) {
  stage.events.push({ id: randomUUID(), type, who, text, at: new Date().toISOString() })
}
export function checkRoll(stage, character, check, die) {
  const skill = SKILLS.find(s => s.key === check.skill)
  const prof = character.sheet.proficiencies.skills[skill.key]
  const bonus = abilityModifier(character.sheet.abilities.scores[skill.ability]) + (prof === 'expertise' ? 4 : prof ? 2 : 0)
  const rolled = die(20), total = rolled + bonus
  const result = `${skill.label}: d20 ${rolled} ${bonus < 0 ? '−' : '+'} ${Math.abs(bonus)} = ${total} vs DC ${check.dc} — ${total >= check.dc ? 'success' : 'failure'}.`
  event(stage, 'roll', character.name, result)
  stage.pending = null
  return result
}
export function startCombat(stage, templates, die) {
  requireThat(!stage.combat, 'An encounter is already active.')
  const order = characters(stage).filter(c => c.sheet.hp.current > 0).map(c => ({ id: c.id, name: c.name, enemy: false, initiative: die(20) + abilityModifier(c.sheet.abilities.scores.dexterity) }))
  for (const [i, key] of templates.entries()) {
    const m = MONSTERS[key]
    order.push({ id: randomUUID(), name: `${m.name} ${i + 1}`, enemy: true, template: key, hp: m.hp, maxHp: m.hp, ac: m.ac, initiative: die(20) + m.dex })
  }
  stage.combat = { order: order.sort((a,b) => b.initiative - a.initiative), turn: 0, round: 1 }
  event(stage, 'combat', 'Initiative', stage.combat.order.map(c => `${c.name} ${c.initiative}`).join(' · '))
  runEnemies(stage, die)
}
function living(stage, entry) { return entry.enemy ? entry.hp > 0 : characters(stage).find(c => c.id === entry.id)?.sheet.hp.current > 0 }
function finishIfOver(stage) {
  const combat = stage.combat
  if (!combat) return true
  const enemies = combat.order.some(c => c.enemy && living(stage, c))
  const players = combat.order.some(c => !c.enemy && living(stage, c))
  if (enemies && players) return false
  event(stage, 'combat', 'Encounter', players ? 'The last enemy falls. Combat ends.' : 'The party is down. The encounter ends in defeat; regroup and take a recovery rest when the scene allows.')
  stage.combat = null
  return true
}
function advance(stage) {
  const c = stage.combat
  c.turn++
  if (c.turn >= c.order.length) { c.turn = 0; c.round++ }
}
export function runEnemies(stage, die) {
  if (finishIfOver(stage)) return
  for (let step = 0; step < 32; step++) {
    const combat = stage.combat, current = combat.order[combat.turn]
    if (living(stage, current)) {
      if (!current.enemy) return
      const target = characters(stage).find(c => c.sheet.hp.current > 0)
      const m = MONSTERS[current.template]
      attack(stage, current.name, target.name, m.attack, m.damageDie, m.damageBonus, m.damageCount || 1, target.sheet.ac, die, damage => { target.sheet.hp.current = Math.max(0, target.sheet.hp.current - damage) })
      if (finishIfOver(stage)) return
    }
    advance(stage)
  }
  throw new Error('Unable to advance combat.')
}
function attack(stage, name, target, bonus, damageDie, damageBonus, count, ac, die, apply) {
  const d20 = die(20), total = d20 + bonus
  const hit = d20 === 20 || (d20 !== 1 && total >= ac)
  let damage = 0
  if (hit) {
    for (let i = 0; i < count * (d20 === 20 ? 2 : 1); i++) damage += die(damageDie)
    damage = Math.max(0, damage + damageBonus)
    apply(damage)
  }
  event(stage, 'combat', name, `${hit ? 'hits' : 'misses'} ${target}: d20 ${d20} + ${bonus} = ${total} vs AC ${ac}${hit ? `; ${damage} damage${d20 === 20 ? ' (critical)' : ''}` : ''}.`)
}
export function playerTurn(stage, character) {
  requireThat(stage.combat && stage.combat.order[stage.combat.turn]?.id === character.id, 'It is not your turn.', 409)
  requireThat(character.sheet.hp.current > 0, 'Your character is down.', 409)
}
export function playerAttack(stage, character, targetId, die) {
  playerTurn(stage, character)
  const target = stage.combat.order.find(c => c.id === targetId && c.enemy && c.hp > 0)
  requireThat(target, 'Choose a living enemy target.')
  // One basic attack profile per class; equipment/spell features are not silently applied.
  const job = character.sheet.build.classKey
  const ranged = ['rogue', 'ranger', 'monk'].includes(job)
  const ability = ranged ? 'dexterity' : 'strength'
  const modifier = abilityModifier(character.sheet.abilities.scores[ability])
  const damageDie = ['barbarian'].includes(job) ? 12 : ['fighter', 'paladin', 'ranger', 'rogue'].includes(job) ? 8 : 6
  attack(stage, character.name, target.name, modifier + 2, damageDie, modifier, 1, target.ac, die, damage => { target.hp = Math.max(0, target.hp - damage) })
  endTurn(stage, character, die)
}
export function endTurn(stage, character, die) {
  playerTurn(stage, character)
  if (finishIfOver(stage)) return
  advance(stage)
  runEnemies(stage, die)
}

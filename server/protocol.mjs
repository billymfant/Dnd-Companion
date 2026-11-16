import { SKILLS } from '../src/lib/dnd.js'
import { requireThat, text } from './errors.mjs'

export const MONSTERS = {
  bandit: { name: 'Bandit', hp: 11, ac: 12, dex: 1, attack: 3, damageDie: 6, damageBonus: 1 },
  goblin: { name: 'Goblin', hp: 7, ac: 15, dex: 2, attack: 4, damageDie: 6, damageBonus: 2 },
  wolf: { name: 'Wolf', hp: 11, ac: 13, dex: 2, attack: 4, damageDie: 4, damageCount: 2, damageBonus: 2 },
  skeleton: { name: 'Skeleton', hp: 13, ac: 13, dex: 2, attack: 4, damageDie: 6, damageBonus: 2 },
}
const object = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })
const string = { type: 'string' }
export const PROPOSAL_SCHEMA = object({
  narration: string, world: string, memory: string,
  check: { anyOf: [{ type: 'null' }, object({ characterId: string, skill: { type: 'string', enum: SKILLS.map(s => s.key) }, dc: { type: 'integer' }, reason: string })] },
  encounter: { type: 'array', items: { type: 'string', enum: Object.keys(MONSTERS) } },
  rewards: { type: 'array', items: object({ characterId: string, gold: { type: 'integer' }, item: string }) },
  quests: { type: 'array', items: object({ title: string, status: { type: 'string', enum: ['active', 'done'] }, description: string }) },
})
function fields(value, keys) {
  requireThat(value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k)), 'AI returned an invalid field set.')
}
export function validateProposal(p) {
  fields(p, ['narration', 'world', 'memory', 'check', 'encounter', 'rewards', 'quests'])
  text(p.narration, 'AI narration', 6000)
  requireThat(typeof p.world === 'string' && p.world.length <= 4000, 'Invalid world brief.')
  requireThat(typeof p.memory === 'string' && p.memory.length <= 6000, 'Invalid AI memory.')
  if (p.check !== null) {
    fields(p.check, ['characterId', 'skill', 'dc', 'reason'])
    text(p.check.characterId, 'Check character', 80)
    requireThat(SKILLS.some(s => s.key === p.check.skill) && Number.isInteger(p.check.dc) && p.check.dc >= 5 && p.check.dc <= 25, 'Invalid check difficulty or skill.')
    text(p.check.reason, 'Check reason', 200)
  }
  requireThat(Array.isArray(p.encounter) && p.encounter.length <= 4 && p.encounter.every(k => Object.hasOwn(MONSTERS, k)), 'Invalid encounter. Use supported enemies.')
  requireThat(!(p.check && p.encounter.length), 'AI cannot start an encounter and request a check together.')
  requireThat(Array.isArray(p.rewards) && p.rewards.length <= 8, 'Invalid rewards.')
  for (const r of p.rewards) {
    fields(r, ['characterId', 'gold', 'item'])
    text(r.characterId, 'Reward character', 80)
    requireThat(Number.isInteger(r.gold) && r.gold >= 0 && r.gold <= 100, 'Invalid gold reward.')
    requireThat(typeof r.item === 'string' && r.item.length <= 80, 'Invalid item reward.')
  }
  requireThat(Array.isArray(p.quests) && p.quests.length <= 4, 'Invalid quests.')
  for (const q of p.quests) {
    fields(q, ['title', 'status', 'description'])
    text(q.title, 'Quest title', 80)
    requireThat(['active', 'done'].includes(q.status) && typeof q.description === 'string' && q.description.length <= 500, 'Invalid quest.')
  }
  return p
}

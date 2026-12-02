// DM Helper table tools: dice, initiative tracker and party import. Pure logic.
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseDice, rollExpression, rollD20, rollDie } from '../src/dm/dice.js'
import {
  parseCreatures, startCombat, ordered, nextTurn, previousTurn, changeHp, toggleCondition,
  removeCombatant, addCombatant, updateCombatant, missingInitiative, restoreCombat,
} from '../src/dm/combat.js'
import { savedCharacters, partyMemberFromSheet } from '../src/dm/party.js'
import { toggleFound } from '../src/dm/runs.js'

// A fake random source that returns the given die faces in order.
const faces = (sides, ...values) => { let i = 0; return () => (values[i++ % values.length] - 0.5) / sides }

test('dice: every face is reachable and expressions add up', () => {
  assert.equal(rollDie(20, () => 0), 1)
  assert.equal(rollDie(20, () => 0.999), 20)
  assert.deepEqual(rollExpression('2d6+3', faces(6, 4, 5)), { total: 12, detail: '2d6 [4, 5] +3' })
  assert.equal(rollExpression('d8 - 1', faces(8, 3)).total, 2)
  assert.equal(rollExpression('1d8+2d6-1', faces(8, 8)).total > 0, true)
  for (const bad of ['', 'hello', '2d', 'd', '5', '2d6++3', '0d6', '101d6', 'd1']) assert.equal(parseDice(bad), null, bad)
})

test('d20: advantage keeps the higher die, disadvantage the lower, naturals are flagged', () => {
  assert.deepEqual(rollD20({ modifier: 3, mode: 'advantage' }, faces(20, 4, 17)), { total: 20, kept: 17, rolls: [4, 17], natural20: false, natural1: false })
  assert.equal(rollD20({ modifier: 3, mode: 'disadvantage' }, faces(20, 4, 17)).total, 7)
  assert.equal(rollD20({}, faces(20, 20)).natural20, true)
  assert.equal(rollD20({ modifier: 5 }, faces(20, 1)).natural1, true)
})

test('creature text from an encounter becomes individual combatants', () => {
  assert.deepEqual(parseCreatures('3 giant eels, a hag and two wolves'), [
    { count: 3, name: 'giant eels' }, { count: 1, name: 'hag' }, { count: 2, name: 'wolves' }])
  assert.deepEqual(parseCreatures('1d6 + 1 owlbears'), [{ count: 1, name: '1d6 + 1 owlbears' }], 'dice counts are left for the DM')
  assert.deepEqual(parseCreatures(''), [])
  assert.equal(parseCreatures('99 rats')[0].count, 20, 'capped so a typo cannot flood the tracker')
})

test('combat: order, turns, rounds, hit points and conditions', () => {
  let combat = startCombat({ party: [{ name: 'Mira', hp: 20, maxHp: 24, ac: 15 }, { name: 'Bram' }], creatures: '2 goblins', random: faces(20, 12, 12) })
  assert.deepEqual(missingInitiative(combat), ['Mira', 'Bram'], 'players report their own initiative')
  const [mira, bram, g1] = combat.combatants
  assert.equal(mira.hp, 20); assert.equal(mira.maxHp, 24); assert.equal(g1.initiative, 12); assert.equal(g1.name, 'goblins 1')
  combat = updateCombatant(combat, mira.id, { initiative: '12' })
  combat = updateCombatant(combat, bram.id, { initiative: 3 })
  assert.deepEqual(ordered(combat).map((c) => c.name), ['Mira', 'goblins 1', 'goblins 2', 'Bram'], 'players win ties')

  combat = nextTurn(combat)
  assert.equal(combat.turnId, mira.id)
  combat = nextTurn(nextTurn(nextTurn(combat)))
  assert.equal(combat.turnId, bram.id); assert.equal(combat.round, 1)
  combat = nextTurn(combat)
  assert.equal(combat.turnId, mira.id); assert.equal(combat.round, 2)
  combat = previousTurn(combat)
  assert.equal(combat.turnId, bram.id); assert.equal(combat.round, 1)
  assert.equal(previousTurn(nextTurn({ ...combat, turnId: null })).round, 1, 'cannot go before round 1')

  combat = changeHp(combat, mira.id, -50)
  assert.equal(combat.combatants[0].hp, 0, 'never below zero')
  combat = changeHp(combat, mira.id, 100)
  assert.equal(combat.combatants[0].hp, 24, 'never above the maximum')
  combat = changeHp(combat, g1.id, -4)
  assert.equal(combat.combatants[2].hp, 0, 'unknown HP starts from zero rather than inventing a number')
  combat = toggleCondition(combat, mira.id, 'Prone')
  assert.deepEqual(combat.combatants[0].conditions, ['Prone'])
  assert.deepEqual(toggleCondition(combat, mira.id, 'Prone').combatants[0].conditions, [])

  combat = removeCombatant(combat, bram.id)
  assert.equal(combat.turnId, mira.id, 'removing the acting creature passes the turn on')
  combat = addCombatant(combat, { name: 'Late wolf', hp: '11', initiative: 30 })
  assert.equal(ordered(combat)[0].name, 'Late wolf')
  assert.equal(ordered(combat)[0].maxHp, 11)
})

test('saved combat survives a reload and rejects damaged data', () => {
  const combat = nextTurn(updateCombatant(startCombat({ party: [{ name: 'Mira' }] }), 'nope', {}))
  assert.deepEqual(restoreCombat(JSON.parse(JSON.stringify(combat))), combat)
  assert.equal(restoreCombat(null), null)
  assert.equal(restoreCombat({ combatants: 'x' }), null)
  assert.equal(restoreCombat({ round: -2, turnId: 'gone', combatants: [{ id: 'a', name: 'A' }, { bad: true }] }).round, 1)
  assert.equal(restoreCombat({ round: 2, turnId: 'gone', combatants: [{ id: 'a', name: 'A' }] }).turnId, null)
})

test('party members come from saved character sheets without changing them', () => {
  const sheet = { id: 'abc', level: 3, class: 'Rogue', identity: { name: ' Mira ' }, hp: { max: 24, current: 20 }, ac: 15 }
  const frozen = JSON.stringify(sheet)
  const member = partyMemberFromSheet(sheet)
  assert.deepEqual({ ...member, id: 'x' }, { id: 'x', sourceId: 'abc', name: 'Mira', className: 'Rogue', level: 3, maxHp: 24, hp: 20, ac: 15 })
  assert.equal(JSON.stringify(sheet), frozen)
  assert.equal(savedCharacters(JSON.stringify([sheet, { identity: {} }, null, { name: 'Story hero' }])).length, 2)
  const stored = savedCharacters(JSON.stringify([{ id: 'lib-1', sheet, createdAt: 'x' }]))
  assert.deepEqual({ ...stored[0], id: 'x' }, { id: 'x', sourceId: 'lib-1', name: 'Mira', className: 'Rogue', level: 3, maxHp: 24, hp: 20, ac: 15 }, 'library entries wrap the sheet')
  assert.deepEqual(savedCharacters('not json'), [])
  assert.equal(partyMemberFromSheet({ identity: { name: 'X' }, level: 99, hp: { max: -4 } }).level, 1)
})

test('found clues toggle per scene', () => {
  const once = toggleFound({}, 'c1-s1', 'clues:0')
  assert.deepEqual(once, { 'c1-s1': ['clues:0'] })
  assert.deepEqual(toggleFound(once, 'c1-s1', 'clues:0'), { 'c1-s1': [] })
  assert.deepEqual(toggleFound(once, 'c2-s1', 'rewards:1'), { 'c1-s1': ['clues:0'], 'c2-s1': ['rewards:1'] })
})

// DM Helper table tools: dice, initiative tracker and party import. Pure logic.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applyCombatResults, combatActions, previewCombatAction, resolveCombatTarget, undoCombatAction, withCombatLog } from '../src/dm/combat-actions.js'
import { parseDice, rollExpression, rollD20, rollDie } from '../src/dm/dice.js'
import {
  parseCreatures, startCombat, ordered, nextTurn, previousTurn, changeHp, toggleCondition,
  removeCombatant, addCombatant, updateCombatant, missingInitiative, restoreCombat, rollInitiative, baselineParty, scaleRoster,
} from '../src/dm/combat.js'
import { savedCharacters, partyMemberFromSheet } from '../src/dm/party.js'
import { updatePartyState } from '../src/dm/party.js'

test('party cards and combat share vitals across encounters, even with duplicate names', () => {
  const party = [
    { id: 'a', name: 'Alex', hp: 12, maxHp: 12, ac: 15 },
    { id: 'b', name: 'Alex', hp: 8, maxHp: 8, ac: 12 },
  ]
  const run = { party, combat: startCombat({ party }) }
  const wounded = changeHp(run.combat, run.combat.combatants[1].id, -5)
  const after = updatePartyState(run, { combat: wounded })
  assert.deepEqual(after.party.map(({ hp }) => hp), [12, 3])
  const edited = updatePartyState(after, { heroUpdate: { id: 'b', ac: 14, maxHp: 6 } })
  assert.equal(edited.combat.combatants[1].ac, 14)
  assert.equal(edited.combat.combatants[1].maxHp, 6)
  const ended = updatePartyState(edited, { combat: null })
  const next = startCombat({ party: ended.party })
  assert.deepEqual(next.combatants.map(({ hp, ac }) => [hp, ac]), [[12, 15], [3, 14]])
})

test('party updates recover an unambiguous player from a legacy fight', () => {
  const party = [{ id: 'a', name: 'Alex' }]
  const combat = startCombat({ party: [{ name: 'Alex' }] })
  const state = updatePartyState({ party, combat }, { heroUpdate: { id: 'a', hp: 10, maxHp: 10, ac: 13 } })
  assert.equal(state.combat.combatants[0].partyId, 'a')
  assert.equal(state.combat.combatants[0].hp, 10)
  assert.equal(state.party[0].ac, 13)
})
import { restoreImportedRuns, startImportedRun, toggleFound, updateImportedRun } from '../src/dm/runs.js'
import { wintersCrest } from '../src/data/winters-crest.js'

test('guided combat waits for initiative, skips defeated monsters and keeps downed heroes', () => {
  let fight = startCombat({ party: [{ name: 'Asha', hp: 0 }], roster: [{ name: 'A', hp: 7 }, { name: 'B', hp: 7 }] })
  const [hero, first, second] = fight.combatants
  fight = updateCombatant(fight, hero.id, { initiative: 18 })
  assert.equal(nextTurn(fight), fight)
  fight = updateCombatant(fight, first.id, { initiative: 13, hp: 0 })
  fight = updateCombatant(fight, second.id, { initiative: 12 })
  fight = nextTurn(fight)
  assert.equal(fight.turnId, hero.id)
  assert.equal(nextTurn(fight).turnId, second.id)
  const late = addCombatant(fight, { name: 'Late arrival' })
  assert.equal(nextTurn(nextTurn(late)).turnId, hero.id)
})

test('creature actions roll one area damage total and resolve each save independently', () => {
  const fight = startCombat({ party: [{ name: 'Asha', hp: 12, ac: 13 }, { name: 'Corin', hp: 12, ac: 12 }],
    roster: [{ name: 'Mage', hp: 20, actions: [{ name: 'Flame', damage: '2d6', dc: 13, ability: 'Dexterity', saveSuccess: 'half' }] }] })
  const [asha, corin, mage] = fight.combatants
  const [action] = combatActions(mage)
  const preview = previewCombatAction(action, [asha, corin], { random: faces(6, 5, 2) })
  const saved = resolveCombatTarget(preview, asha, { save: '13' })
  const failed = resolveCombatTarget(preview, corin, { save: '11' })
  assert.deepEqual([saved.damage, failed.damage], [3, 7])
  const next = applyCombatResults(fight, [saved, failed])
  assert.deepEqual(next.combatants.map(({ hp }) => hp), [9, 5, 20])
  const recorded = withCombatLog(fight, next, 'Flame hit two heroes')
  assert.deepEqual(undoCombatAction(restoreCombat(JSON.parse(JSON.stringify(recorded)))).combatants.map(({ hp }) => hp), [12, 12, 20])
  assert.equal(undoCombatAction(updateCombatant(recorded, asha.id, { hp: 8 })), null, 'undo must preserve a newer shared-sheet change')
})

test('campaign variants and player sheet attacks keep their own dice and effects', () => {
  const attack = combatActions({ kind: 'player' }, { quickAttack: { name: 'Longsword', damage: '1d8 slashing', modifier: 2, bonus: 4 } })[0]
  assert.equal(attack.damage, '1d8+2')
  assert.equal(attack.damageType, 'slashing')
  const ghoul = combatActions({ kind: 'monster', name: 'Ghoul 1' }, null, 'dues-for-the-dead').find(({ name }) => name === 'Claws')
  assert.equal(ghoul.damage, '2d4+2')
  assert.equal(ghoul.dc, 10)
  assert.equal(ghoul.endsNextTurn, false, 'the original encounter uses the original paralysis duration')
  const winter = combatActions({ kind: 'monster', name: 'The Winter King' }, null, 'winters-crest').find(({ name }) => name.includes('Judgement'))
  assert.equal(winter.dc, 16)
  assert.equal(winter.condition, 'Stunned')
})

test('a roll can initialize a creature’s missing HP at confirmation and undo restores the unknown values', () => {
  const fight = startCombat({ creatures: 'wolf' })
  const [wolf] = fight.combatants
  const preview = previewCombatAction({ name: 'Falling stone', damage: '3' }, [wolf])
  assert.equal(resolveCombatTarget(preview, wolf).ready, false)
  const result = resolveCombatTarget(preview, wolf, { startingHp: '8' })
  const after = applyCombatResults(fight, [result])
  assert.deepEqual([after.combatants[0].hp, after.combatants[0].maxHp], [5, 8])
  const restored = undoCombatAction(withCombatLog(fight, after, 'Falling stone'))
  assert.deepEqual([restored.combatants[0].hp, restored.combatants[0].maxHp], [null, null])
})

test('a scene NPC can be placed and moved without adding a combatant', () => {
  const npc = { id: 'cassyt', name: 'Cassyt' }
  const placed = addNpc(emptyBoard(), npc, 16 / 9)
  assert.equal(placed.tokens[0].kind, 'npc')
  assert.equal(addNpc(placed, npc, 16 / 9), placed)
  const moved = moveToken(placed, placed.tokens[0].id, 0.8, 0.65, 16 / 9)
  assert.notEqual(moved.tokens[0].x, placed.tokens[0].x)
  assert.deepEqual(restoreBoard(JSON.parse(JSON.stringify(moved))), moved)
  const fight = startCombat()
  const withAlly = addCombatant(fight, { name: 'Sentry', kind: 'ally', hp: 5 })
  const withTokens = placeMissingCombatants(moved, withAlly, [], 16 / 9)
  assert.deepEqual(withTokens.tokens[0], moved.tokens[0])
  assert.equal(withTokens.tokens[1].combatantId, withAlly.combatants[0].id)
  assert.deepEqual(placeMissingCombatants(withTokens, withAlly, [], 16 / 9), withTokens)
})
import { makeWinterPremade, winterPremades } from '../src/data/winter-party.js'
import { makeSessionBackup, readSessionBackup } from '../src/dm/session-backup.js'

// A fake random source that returns the given die faces in order.
const faces = (sides, ...values) => { let i = 0; return () => (values[i++ % values.length] - 0.5) / sides }

test('Winter’s Crest branches, NPCs, and encounter rosters resolve', () => {
  const sceneIds = new Set(wintersCrest.scenes.map(({ id }) => id))
  const npcIds = new Set(wintersCrest.npcs.map(({ id }) => id))
  const decisionIds = new Set([
    ...wintersCrest.npcs.flatMap(({ interactions }) => interactions.map(({ id }) => id)),
    ...wintersCrest.scenes.flatMap(({ decisions }) => (decisions ?? []).map(({ id }) => id)),
  ])
  for (const scene of wintersCrest.scenes) {
    for (const npc of scene.npcIds) assert.ok(npcIds.has(npc))
    for (const lead of scene.leads_to) {
      assert.ok(sceneIds.has(lead.sceneId))
      if (lead.requires) assert.ok(decisionIds.has(lead.requires))
    }
    for (const entry of scene.encounters) assert.ok(entry.roster.every((creature) => creature.loot && creature.hp > 0 && creature.ac > 0))
  }
  const fight = wintersCrest.scenes.find(({ id }) => id === 'last-stand').encounters[0]
  const combat = startCombat({ roster: fight.roster, random: faces(20, 10), rollCreatures: true })
  const [king] = combat.combatants
  assert.deepEqual([king.hp, king.ac, king.initiative], [161, 13, 11])
  assert.match(king.note, /does not|lists no reward/)
})

test('campaign decisions and the siege clock survive reloading a session', () => {
  const run = startImportedRun(wintersCrest, [{ name: 'Kestrel', level: 5 }])
  const revised = updateImportedRun(run, {
    sceneId: 'well', decisions: { 'tunnel-known': true },
    siege: { minutes: 25, ultimatum: 0, hostage: 20 },
  }, wintersCrest)
  assert.deepEqual(restoreImportedRuns(JSON.stringify([revised])), [revised])
})

test('Winter’s Crest party has independent level-five sheets and usable combat stats', () => {
  assert.equal(winterPremades.length, 5)
  for (const preset of winterPremades) {
    const sheet = makeWinterPremade(preset)
    const member = partyMemberFromSheet({ id: preset.id, sheet })
    assert.equal(member.level, 5)
    assert.equal(member.hp, sheet.hp.max)
    assert.ok(member.hp >= 20 && member.ac >= 10)
    assert.equal(sheet.identity.subclass, preset.subclass)
    if (sheet.spellcasting) assert.equal(sheet.spellcasting.slots[3].total, 2)
    sheet.hp.current = 0
    assert.ok(makeWinterPremade(preset).hp.current > 0)
  }
})

test('portable session creates a new copy and retains external campaign breakdown when needed', () => {
  const party = [{ name: 'Kestrel', level: 5 }]
  const initial = startImportedRun(wintersCrest, party)
  const changed = updateImportedRun(initial, {
    sceneId: 'well', notes: 'Follow the ladder', decisions: { 'tunnel-known': true },
    siege: { minutes: 25, ultimatum: 0, hostage: 20 },
  }, wintersCrest)
  const restored = readSessionBackup(JSON.stringify(makeSessionBackup(changed))).run
  assert.notEqual(restored.id, changed.id)
  assert.deepEqual(restored, { ...changed, id: restored.id })
  const external = { ...wintersCrest, id: 'my-import' }
  const externalRun = startImportedRun(external, party)
  assert.throws(() => makeSessionBackup(externalRun), /breakdown/)
  const snapshot = readSessionBackup(JSON.stringify(makeSessionBackup(externalRun, external)))
  assert.equal(snapshot.run.packageSnapshot.scenes[0].title, external.scenes[0].title)
  assert.throws(() => readSessionBackup(JSON.stringify({ version: 1, sheet: {} })), /session backup/)
})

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
  let combat = startCombat({ party: [{ name: 'Mira', hp: 20, maxHp: 24, ac: 15 }, { name: 'Bram' }], creatures: '2 goblins', random: faces(20, 12, 12), rollCreatures: true })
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

// ---- Battle boards and campaign art ----
import { addFight, addNpc, addParty, clearEnemies, emptyBoard, moveToken, nudgeToken, placeMissingCombatants, removeToken, restoreBoard, setColumns, setUpFight, snap } from '../src/dm/board.js'
import { artSummary, findArt, findPortrait } from '../src/dm/campaign-art.js'
import { listArt } from './build-art-manifest.mjs'
import { mkdtempSync, mkdirSync as makeDir, writeFileSync as writeFile } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as joinPath } from 'node:path'

test('board tokens snap to squares, never stack, and survive a reload', () => {
  const aspect = 16 / 9
  assert.deepEqual(snap(0, 0, 24, aspect), { x: 0.5 / 24, y: 0.5 / 14 })
  assert.deepEqual(snap(2, 2, 24, aspect), { x: 23.5 / 24, y: 13.5 / 14 })
  const party = [{ id: 'a', name: 'Ana Brightblade' }, { id: 'b', name: 'Bo' }]
  let board = addParty(emptyBoard(), party, aspect)
  assert.deepEqual(board.tokens.map(({ label, kind }) => [label, kind]), [['AB', 'hero'], ['B', 'hero']])
  assert.equal(addParty(board, party, aspect).tokens.length, 2, 'placing the party twice adds nobody')
  board = addFight(board, { name: 'Goblins', roster: [{ name: 'Goblin', count: 5 }, { name: 'Bugbear', count: 1 }] }, aspect)
  assert.deepEqual(board.tokens.slice(2).map(({ label }) => label), ['G1', 'G2', 'G3', 'G4', 'G5', 'B'])
  const squares = new Set(board.tokens.map(({ x, y }) => `${x.toFixed(4)}:${y.toFixed(4)}`))
  assert.equal(squares.size, board.tokens.length, 'no two tokens share a square')
  const hero = board.tokens[0]
  const moved = nudgeToken(board, hero.id, 1, 0, aspect).tokens[0]
  assert.ok(Math.abs(moved.x - (hero.x + 1 / 24)) < 1e-9 && moved.y === hero.y)
  assert.deepEqual(moveToken(board, hero.id, 0.5, 0.5, aspect).tokens[0].x, 12.5 / 24)
  assert.equal(removeToken(board, hero.id).tokens.length, 7)
  assert.equal(clearEnemies(board).tokens.length, 2)
  assert.equal(setColumns(board, 500).cols, 48)
  assert.deepEqual(restoreBoard(JSON.parse(JSON.stringify(board))), board)
  assert.deepEqual(restoreBoard({ cols: 'x', tokens: [{ id: 1 }, null] }), emptyBoard())
})

test('campaign art is listed from disk and looked up per scene', () => {
  const root = mkdtempSync(joinPath(tmpdir(), 'art-'))
  makeDir(joinPath(root, 'delian-tomb', 'boards'), { recursive: true })
  makeDir(joinPath(root, 'delian-tomb', 'npcs'), { recursive: true })
  for (const file of ['delian-tomb/road.jpg', 'delian-tomb/notes.txt', 'delian-tomb/boards/prayer.png', 'delian-tomb/npcs/peter.jpg']) writeFile(joinPath(root, file), '')
  const art = listArt(root)
  assert.deepEqual(art, { 'delian-tomb': { scenes: { road: 'road.jpg' }, boards: { prayer: 'prayer.png' }, npcs: { peter: 'peter.jpg' } } })
  assert.equal(findPortrait(art, 'delian-tomb', 'peter'), '/campaign-art/delian-tomb/npcs/peter.jpg')
  assert.equal(findPortrait(art, 'delian-tomb', 'nobody'), null)
  assert.deepEqual(artSummary(art, 'delian-tomb'), { pictures: 1, boards: 1, portraits: 1, built: true })
  assert.deepEqual(artSummary(art, 'death-house'), { pictures: 0, boards: 0, portraits: 0, built: false })
  assert.deepEqual(findArt(art, 'delian-tomb', 'road'), { picture: '/campaign-art/delian-tomb/road.jpg', board: null })
  // "rescued" happens in the prayer room, so it reuses that board and its tokens.
  assert.deepEqual(findArt(art, 'delian-tomb', 'rescued').board, { id: 'prayer', url: '/campaign-art/delian-tomb/boards/prayer.png' })
  assert.deepEqual(findArt(art, 'death-house', 'door'), { picture: null, board: null })
  assert.deepEqual(findArt(null, 'delian-tomb', 'road'), { picture: null, board: null })
})

test('real dice come first: nobody has initiative until it is typed in or the app is asked to roll', () => {
  const start = startCombat({ party: [{ name: 'Mira' }], roster: [{ name: 'Goblin', count: 2, hp: 7, ac: 15, initiativeModifier: 2 }], name: 'Goblin patrol' })
  assert.equal(start.name, 'Goblin patrol')
  assert.deepEqual(missingInitiative(start), ['Mira', 'Goblin 1', 'Goblin 2'])
  const creatures = rollInitiative(start, 'monster', () => 0.5)
  assert.deepEqual(creatures.combatants.map((c) => c.initiative), [null, 13, 13], 'd20 (11) plus the goblin modifier')
  const typed = updateCombatant(creatures, creatures.combatants[0].id, { initiative: 17 })
  assert.deepEqual(rollInitiative(typed, undefined, () => 0).combatants.map((c) => c.initiative), [17, 13, 13], 'numbers from the table are never overwritten')
  const one = rollInitiative(typed, typed.combatants[1].id, () => 0)
  assert.deepEqual(one.combatants.map((c) => c.initiative), [17, 3, 13], 'the dice button on one row re-rolls only that row')
})

test('starting a fight puts the party and that fight on the board once', () => {
  const fight = { name: 'Goblin patrol', roster: [{ name: 'Goblin', count: 2 }] }
  const party = [{ id: 'a', name: 'Ana' }]
  const once = setUpFight(undefined, party, fight)
  assert.deepEqual(once.tokens.map((token) => token.label), ['A', 'G1', 'G2'])
  assert.equal(setUpFight(once, party, fight).tokens.length, 3)
  assert.equal(setUpFight(once, party, { name: 'Empty', roster: [] }).tokens.length, 3)
})

test('enemy numbers can follow the size of the party', () => {
  const sizes = { '3–5 characters': 4, '3–7 (tuned for five level-2 characters)': 5, '': 4, '2 by default': 2, 'Written for two characters; scale up for more': 2,
    '4': 4, 'Four characters (written for the four Rat Queens)': 4, '3–7 characters, tuned for 4': 4, '3–7 characters (written for five 6th-level characters)': 5 }
  for (const [text, expected] of Object.entries(sizes)) assert.equal(baselineParty(text), expected, text)
  const roster = [{ name: 'Goblin', count: 5 }, { name: 'Bugbear', count: 1 }]
  assert.deepEqual(scaleRoster(roster, 7, 4).map((c) => c.count), [9, 1], 'the group grows, the lone bugbear stays alone')
  assert.deepEqual(scaleRoster(roster, 2, 4).map((c) => c.count), [3, 1])
  assert.equal(scaleRoster(roster, 4, 4), roster)
  assert.deepEqual(scaleRoster([{ name: 'Rat', count: 15 }], 7, 2).map((c) => c.count), [20], 'never more than twenty of one creature')
})

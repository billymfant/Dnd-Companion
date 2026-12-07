import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { listArt } from './build-art-manifest.mjs'
import { findArt, findPortrait } from '../src/dm/campaign-art.js'
import { localCampaigns } from '../src/data/local-campaigns.js'
import { continueWorldAdventure, restoreImportedRuns, setArchived, splitArchived, startImportedRun, updateImportedRun } from '../src/dm/runs.js'
import { makeSessionBackup, readSessionBackup } from '../src/dm/session-backup.js'
import { fitsParty, isWorldRun, worldDestinations, worldStops } from '../src/data/connected-world.js'

test('every built-in adventure is a place in the world and the party travels freely once one is finished', () => {
  assert.deepEqual(worldStops.map(({ id }) => id).sort(), localCampaigns.map(({ id }) => id).sort())
  assert.equal(worldStops[0].id, 'legends-of-faleroun')
  for (const { spot: [x, y], place, lead } of worldStops) assert.ok(x > 0 && x < 1200 && y > 0 && y < 805 && place && lead)
  const delian = localCampaigns.find(({ id }) => id === 'delian-tomb')
  const hero = { id: 'hero', name: 'Sera', level: 2, hp: 6, maxHp: 14, ac: 15, sheet: { inventory: ['Edict Blade'] } }
  const run = { ...startImportedRun(delian, [hero]), roomId: 'original-room' }
  assert.equal(worldDestinations(run).length, worldStops.length - 2)
  assert.ok(!worldDestinations(run).some(({ id }) => id === 'delian-tomb'))
  assert.equal(fitsParty(worldStops.find(({ id }) => id === 'dues-for-the-dead'), run.party), true)
  assert.equal(fitsParty(worldStops.find(({ id }) => id === 'tyranny-in-phlan'), run.party), false)
  assert.equal(isWorldRun({ campaignId: 'an-imported-pdf' }), false)
  assert.deepEqual(worldDestinations({ campaignId: 'an-imported-pdf' }), [])
  assert.throws(() => continueWorldAdventure(run, 'dues-for-the-dead'), /finish/i)
  const finished = updateImportedRun(run, {
    sceneId: 'home', finished: true, notes: 'Peter made it home.', decisions: { 'delian-oath': true },
    found: { home: ['rewards:0'] }, npcNotes: { peter: 'Promises to write.' }, boards: { prayer: { tokens: [] } },
  }, delian)
  assert.throws(() => continueWorldAdventure({ ...finished, combat: {} }, 'dues-for-the-dead'), /fight/i)
  assert.throws(() => continueWorldAdventure(finished, 'delian-tomb'), /route/i)
  assert.throws(() => continueWorldAdventure(finished, 'an-imported-pdf'), /route/i)

  const next = continueWorldAdventure(finished, 'the-scroll-thief')
  assert.equal(next.id, run.id)
  assert.equal(next.roomId, run.roomId)
  assert.deepEqual(next.party, [hero])
  assert.equal(next.sceneId, 'cracked-crown')
  assert.deepEqual(next.visited, ['cracked-crown'])
  assert.equal(next.finished, false)
  assert.equal(next.notes, '')
  assert.deepEqual(next.decisions, {})
  assert.deepEqual(next.boards ?? {}, {})
  assert.equal(next.worldHistory[0].notes, 'Peter made it home.')
  assert.deepEqual(next.worldHistory[0].decisions, { 'delian-oath': true })
  assert.deepEqual(next.worldHistory[0].found, { home: ['rewards:0'] })
  assert.deepEqual(next.worldHistory[0].npcNotes, { peter: 'Promises to write.' })
  assert.deepEqual(next.worldHistory[0].boards, { prayer: { tokens: [] } })

  const restored = restoreImportedRuns(JSON.stringify([next]))[0]
  assert.deepEqual(restored.worldHistory, next.worldHistory)
  assert.deepEqual(readSessionBackup(JSON.stringify(makeSessionBackup(next))).run.worldHistory, next.worldHistory)
  const dues = continueWorldAdventure({ ...restored, finished: true }, 'dues-for-the-dead')
  assert.equal(dues.id, run.id)
  assert.equal(dues.roomId, run.roomId)
  assert.deepEqual(dues.worldHistory.map(({ campaignId }) => campaignId), ['delian-tomb', 'the-scroll-thief'])
  assert.equal(worldDestinations(dues).length, worldStops.length - 4)
  assert.throws(() => continueWorldAdventure({ ...dues, finished: true }, 'the-scroll-thief'), /route/i)
  assert.equal(worldDestinations(startImportedRun(localCampaigns.find(({ id }) => id === 'dues-for-the-dead'), [hero])).length, worldStops.length - 2)
})

test('Faleroun opens the world campaign and teleports the same party to the Delian Tomb', () => {
  const { campaign } = worldStops[0]
  const hero = { id: 'hero', name: 'Sera', level: 1, hp: 6, maxHp: 10 }
  const opening = { ...startImportedRun(campaign, [hero]), roomId: 'faleroun-room' }
  assert.equal(opening.sceneId, 'panagitsa')
  assert.equal(isWorldRun(opening), true)
  assert.throws(() => continueWorldAdventure(opening, 'delian-tomb'), /finish/i)
  const finished = updateImportedRun(opening, { sceneId: 'perasma', finished: true }, campaign)
  assert.deepEqual(worldDestinations(finished).map(({ id }) => id), ['delian-tomb'])
  const next = continueWorldAdventure(finished, 'delian-tomb')
  assert.equal(next.sceneId, 'road')
  assert.equal(next.id, opening.id)
  assert.equal(next.roomId, opening.roomId)
  assert.deepEqual(next.party, [hero])
  assert.equal(next.worldHistory[0].sceneId, 'perasma')
  assert.ok(worldDestinations(next).some(({ id }) => id === 'the-scroll-thief'))
  assert.ok(!worldDestinations(next).some(({ id }) => id === campaign.id))
})

test('each local campaign can start, navigate and restore', () => {
  assert.deepEqual(localCampaigns.map(({ id }) => id), [
    'winters-crest', 'dues-for-the-dead', 'death-house', 'frog-idol', 'clam-island',
    'delian-tomb', 'temple-of-the-dragonknights', 'gribbits-detective-agency', 'talisman-of-the-dark-sorrow',
    'forest-of-forgotten-dragons', 'the-hangover', 'tournament-of-tokens', 'the-scroll-thief',
    'hoard-dragon-queen-encounters', 'winters-splendor', 'crypts-of-kelemvor', 'barber-of-silverymoon', 'tyranny-in-phlan',
    'legends-of-faleroun',
  ])
  for (const pkg of localCampaigns) {
    const ids = new Set(pkg.scenes.map(({ id }) => id))
    assert.equal(ids.size, pkg.scenes.length, pkg.title)
    assert.deepEqual(pkg.chapters.flatMap(({ sceneIds }) => sceneIds), [...ids])
    for (const scene of pkg.scenes) {
      assert.ok(scene.read_aloud && scene.dm_notes && (scene.page_start > 0 || pkg.id === 'legends-of-faleroun'), scene.title)
      assert.ok(scene.npcIds.every((id) => pkg.npcs.some((npc) => npc.id === id)))
      assert.ok(scene.leads_to.every(({ sceneId }) => ids.has(sceneId)))
    }
    const run = startImportedRun(pkg, [{ id: 'hero', name: 'Hero', level: pkg.level_min }])
    assert.equal(run.sceneId, pkg.scenes[0].id)
    const advanced = updateImportedRun(run, { sceneId: pkg.scenes.at(-1).id, notes: 'Next session' }, pkg)
    const restored = readSessionBackup(JSON.stringify(makeSessionBackup(advanced))).run
    assert.equal(restored.sceneId, pkg.scenes.at(-1).id)
    assert.equal(restored.notes, 'Next session')
    assert.deepEqual(restored.visited, [pkg.scenes[0].id, pkg.scenes.at(-1).id])
  }
})

test('a saved session can be archived and restored without losing progress', () => {
  const [pkg] = localCampaigns
  const hero = [{ id: 'hero', name: 'Hero', level: pkg.level_min }]
  const first = updateImportedRun(startImportedRun(pkg, hero), { notes: 'Keep me' }, pkg)
  const second = startImportedRun(pkg, hero)
  const archived = setArchived([first, second], first.id, true)
  assert.deepEqual(splitArchived(archived).archived.map(({ id }) => id), [first.id])
  assert.deepEqual(splitArchived(archived).current.map(({ id }) => id), [second.id])
  // Survives a save and reload, and playing on does not un-archive or lose it.
  const reloaded = restoreImportedRuns(JSON.stringify(archived))
  assert.equal(reloaded[0].archived, true)
  assert.equal(updateImportedRun(reloaded[0], { notes: 'More' }, pkg).archived, true)
  assert.equal(reloaded[0].notes, 'Keep me')
  const back = setArchived(reloaded, first.id, false)
  assert.equal(splitArchived(back).archived.length, 0)
  assert.equal(readSessionBackup(JSON.stringify(makeSessionBackup(reloaded[0]))).run.notes, 'Keep me')
})

test('Dues for the Dead has shareable art and a playable investigation through the debrief', () => {
  const campaign = localCampaigns.find(({ id }) => id === 'dues-for-the-dead')
  const art = listArt(fileURLToPath(new URL('../public/campaign-art', import.meta.url)))
  for (const scene of campaign.scenes) {
    const { picture, board } = findArt(art, campaign.id, scene.id)
    assert.ok(picture, `Missing scene illustration: ${scene.id}`)
    if (scene.encounters.length) assert.ok(board, `Missing encounter board: ${scene.id}`)
  }
  for (const npc of campaign.npcs) assert.ok(findPortrait(art, campaign.id, npc.id), `Missing portrait: ${npc.id}`)

  const scenes = new Map(campaign.scenes.map((scene) => [scene.id, scene]))
  assert.ok(scenes.get('crime').clues.length, 'Give the investigation clues the DM can check off')
  assert.ok(scenes.get('sentinel').decisions.some(({ id }) => id === 'dues-alarm'), 'Record whether the wizard was warned')
  assert.ok(scenes.get('wizard').leads_to.some(({ sceneId }) => sceneId === 'report'), 'The party can debrief even if the wizard escapes')
  assert.equal(scenes.get('report').ending, true)
})

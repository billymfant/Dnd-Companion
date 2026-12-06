import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { listArt } from './build-art-manifest.mjs'
import { findArt, findPortrait } from '../src/dm/campaign-art.js'
import { localCampaigns } from '../src/data/local-campaigns.js'
import { continueWorldAdventure, restoreImportedRuns, setArchived, splitArchived, startImportedRun, updateImportedRun } from '../src/dm/runs.js'
import { makeSessionBackup, readSessionBackup } from '../src/dm/session-backup.js'
import { worldDestinations } from '../src/data/connected-world.js'

test('the connected world starts at Mabbet Farm and opens both Phlan leads after the ending', () => {
  const delian = localCampaigns.find(({ id }) => id === 'delian-tomb')
  const hero = { id: 'hero', name: 'Sera', level: 2, hp: 6, maxHp: 14, ac: 15, sheet: { inventory: ['Edict Blade'] } }
  const run = { ...startImportedRun(delian, [hero]), roomId: 'original-room' }
  assert.deepEqual(worldDestinations(run).map(({ id }) => id), ['dues-for-the-dead', 'the-scroll-thief'])
  assert.throws(() => continueWorldAdventure(run, 'dues-for-the-dead'), /finish/i)
  const finished = updateImportedRun(run, {
    sceneId: 'home', finished: true, notes: 'Peter made it home.', decisions: { 'delian-oath': true },
    found: { home: ['rewards:0'] }, npcNotes: { peter: 'Promises to write.' }, boards: { prayer: { tokens: [] } },
  }, delian)
  assert.throws(() => continueWorldAdventure({ ...finished, combat: {} }, 'dues-for-the-dead'), /fight/i)
  assert.throws(() => continueWorldAdventure(finished, 'death-house'), /route/i)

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
  assert.deepEqual(worldDestinations(dues), [])
  assert.throws(() => continueWorldAdventure({ ...dues, finished: true }, 'the-scroll-thief'), /route/i)
  assert.deepEqual(worldDestinations(startImportedRun(localCampaigns.find(({ id }) => id === 'dues-for-the-dead'), [hero])), [])
})

test('each local campaign can start, navigate and restore', () => {
  assert.deepEqual(localCampaigns.map(({ id }) => id), [
    'winters-crest', 'dues-for-the-dead', 'death-house', 'frog-idol', 'clam-island',
    'delian-tomb', 'temple-of-the-dragonknights', 'gribbits-detective-agency', 'talisman-of-the-dark-sorrow',
    'forest-of-forgotten-dragons', 'the-hangover', 'tournament-of-tokens', 'the-scroll-thief',
    'hoard-dragon-queen-encounters', 'winters-splendor', 'crypts-of-kelemvor', 'barber-of-silverymoon', 'tyranny-in-phlan',
  ])
  for (const pkg of localCampaigns) {
    const ids = new Set(pkg.scenes.map(({ id }) => id))
    assert.equal(ids.size, pkg.scenes.length, pkg.title)
    assert.deepEqual(pkg.chapters.flatMap(({ sceneIds }) => sceneIds), [...ids])
    for (const scene of pkg.scenes) {
      assert.ok(scene.read_aloud && scene.dm_notes && scene.page_start > 0, scene.title)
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

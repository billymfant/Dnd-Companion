import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localCampaigns } from '../src/data/local-campaigns.js'
import { startImportedRun, updateImportedRun } from '../src/dm/runs.js'
import { makeSessionBackup, readSessionBackup } from '../src/dm/session-backup.js'

test('each local campaign can start, navigate and restore', () => {
  assert.deepEqual(localCampaigns.map(({ id }) => id), [
    'winters-crest', 'dues-for-the-dead', 'death-house', 'frog-idol', 'clam-island',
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

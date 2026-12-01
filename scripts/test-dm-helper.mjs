import test from 'node:test'
import assert from 'node:assert/strict'
import { campaign, startRun, updateRun, restoreRuns } from '../src/data/high-forest.js'

test('campaign scene links resolve and ending is reachable', () => {
  const ids = new Set(campaign.scenes.map(({ id }) => id))
  assert.equal(ids.size, campaign.scenes.length)
  for (const scene of campaign.scenes) for (const next of scene.next) assert.ok(ids.has(next))
  const reachable = new Set()
  function visit(id) {
    if (reachable.has(id)) return
    reachable.add(id)
    campaign.scenes.find(scene => scene.id === id).next.forEach(visit)
  }
  visit(campaign.scenes[0].id)
  assert.deepEqual(reachable, ids)
})

test('runs snapshot a party and preserve scene and notes through reload', () => {
  const party = [{ name: 'Mira', className: 'Fighter', level: 6 }]
  const run = startRun(party)
  party[0].name = 'Changed outside session'
  const updated = updateRun(run, { sceneId: 'deep', notes: 'Found the trail' })
  assert.equal(updated.party[0].name, 'Mira')
  assert.deepEqual(restoreRuns(JSON.stringify([updated])), [updated])
  assert.equal(updateRun(updated, { sceneId: 'missing' }).sceneId, 'deep')
  assert.throws(() => startRun([]))
})

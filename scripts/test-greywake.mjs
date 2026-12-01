import test from 'node:test'
import assert from 'node:assert/strict'
import { clueIds, getStoryProgress, isStoryLocationOpen, moveStory, setStoryFlag } from '../src/data/greywake.js'

test('four distinct discoveries unlock the portal and visiting it unlocks the Hollow', () => {
  let progress = getStoryProgress()
  for (const id of clueIds.slice(0, 3)) progress = setStoryFlag(progress, id, true)
  assert.equal(isStoryLocationOpen('stair', progress), false)
  assert.equal(moveStory(progress, 'stair'), progress)
  progress = setStoryFlag(progress, clueIds[3], true)
  assert.equal(isStoryLocationOpen('stair', progress), true)
  assert.equal(isStoryLocationOpen('quay', progress), false)
  progress = moveStory(progress, 'stair')
  assert.equal(isStoryLocationOpen('quay', progress), true)
  progress = moveStory(progress, 'quay')
  assert.equal(isStoryLocationOpen('gardens', progress), true)
  assert.equal(isStoryLocationOpen('registry', progress), true)
  assert.equal(isStoryLocationOpen('chamber', progress), false)
  progress = moveStory(progress, 'causeway')
  assert.equal(isStoryLocationOpen('chamber', progress), true)
  assert.deepEqual(getStoryProgress(JSON.stringify(progress)), progress)
})

test('invalid saves recover and removing a clue preserves the current route', () => {
  assert.deepEqual(getStoryProgress('{bad'), getStoryProgress())
  let progress = getStoryProgress()
  for (const id of clueIds) progress = setStoryFlag(progress, id, true)
  progress = moveStory(progress, 'stair')
  progress = setStoryFlag(progress, clueIds[0], false)
  assert.equal(progress.location, 'stair')
  assert.equal(isStoryLocationOpen('quay', progress), true)
})

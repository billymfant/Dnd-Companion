import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeSharedView, readSharedLink } from '../src/dm/table-sharing.js'

test('scene sharing takes only explicitly player-facing fields', () => {
  const view = makeSharedView({
    campaignTitle: 'The Forest', title: 'The Clearing', readAloud: 'You see a path.',
    picture: '/assets/forest.png', notes: 'DM secret', npcNotes: ['Private'],
  })
  assert.deepEqual(view, {
    kind: 'scene', campaignTitle: 'The Forest', title: 'The Clearing',
    readAloud: 'You see a path.', picture: '/assets/forest.png',
  })
  assert.equal(makeSharedView({ picture: '/campaign-maps/private.pdf' }).picture, null)
  assert.equal(makeSharedView({ picture: '//example.net/art.png' }).picture, null)
})

test('board sharing copies token positions without combat stats or private fields', () => {
  const saved = { cols: 24, grid: false, tokens: [
    { id: 'enemy:private', kind: 'enemy', label: 'K5', name: 'Kobold 5', x: 0.25, y: 0.5, hp: 5, secret: 'ambush' },
  ] }
  const view = makeSharedView({ title: 'Square', board: '/campaign-art/example/boards/square.jpg', saved })
  saved.tokens[0].x = 0.75
  assert.deepEqual(view.boardState, { cols: 24, grid: false, tokens: [
    { id: '1', kind: 'enemy', label: 'K5', name: 'Kobold 5', x: 0.25, y: 0.5 },
  ] })
})

test('player links use an opaque token in the URL fragment', () => {
  assert.equal(readSharedLink('#2aeabd9a-d104-4027-adb1-61137fb60616'), '2aeabd9a-d104-4027-adb1-61137fb60616')
  assert.equal(readSharedLink('#1234'), null)
})

test('a blank combat grid can be revealed without exposing private map files or combat stats', () => {
  const saved = { cols: 20, grid: true, tokens: [
    { id: 'hero:private', kind: 'hero', label: 'M', name: 'Mira', x: 0.25, y: 0.5, hp: 9 },
  ] }
  const args = { title: 'Outer Forest', board: '/campaign-maps/private.jpg', saved }
  assert.equal(makeSharedView(args).kind, 'scene')
  const view = makeSharedView({ ...args, kind: 'board' })
  assert.deepEqual(view, {
    kind: 'board', title: 'Outer Forest', campaignTitle: '', board: null,
    boardState: { cols: 20, grid: true, tokens: [
      { id: '1', kind: 'hero', label: 'M', name: 'Mira', x: 0.25, y: 0.5 },
    ] },
  })
  assert.deepEqual(makeSharedView({ ...view, saved: view.boardState }), view)
})

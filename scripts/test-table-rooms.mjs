import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makePremade, premades } from '../src/data/companion-premades.js'
import { applyCampaignSheets } from '../src/dm/campaign-characters.js'
import { startImportedRun, updateImportedRun } from '../src/dm/runs.js'
import { startRun, updateRun } from '../src/data/high-forest.js'
import {
  forgetInvite, inviteLink, joinMessage, lobbyState, mergeRoomParty, partyFromRoom, pendingInvite, plainError,
  readFailure, rememberInvite, returnPathAllowed, roomRows, roomSyncEnabled,
} from '../src/dm/rooms.js'
import { publishTargets } from '../src/dm/table-sharing.js'

const sheet = (name) => {
  const made = makePremade(premades.find(({ id }) => id === 'fighter-1'))
  return { ...made, identity: { ...made.identity, name } }
}
const hero = (id, name) => ({ id: 'row-' + id, heroId: id, status: 'accepted', holder: null, mine: false, name,
  className: 'Fighter', level: 1, revision: 1, levelAwarded: false, sheet: sheet(name) })
const pick = ({ canTake, canRelease, canOffer }) => ({ canTake, canRelease, canOffer })

test('room heroes become a party and new heroes are appended to a running party', () => {
  const room = { heroes: [hero('a', 'Asha'), { ...hero('b', 'Bryn'), status: 'offered' }, { ...hero('c', 'Corin'), sheet: undefined }] }
  assert.deepEqual(roomRows(room).map((r) => r.hero_id), ['a'])
  const party = partyFromRoom(room)
  assert.deepEqual([party.length, party[0].id, party[0].name, party[0].level], [1, 'a', 'Asha', 1])
  const grown = applyCampaignSheets(party, [...roomRows(room), { hero_id: 'z', sheet: sheet('Zed') }])
  assert.deepEqual(grown.map((h) => h.id), ['a', 'z'])
  assert.equal(applyCampaignSheets(party, [])[0], party[0])
})
test('lobby state follows holding, offering and play', () => {
  const free = { playing: false, heroes: [hero('a', 'Asha')] }
  assert.deepEqual(pick(lobbyState(free)), { canTake: true, canRelease: false, canOffer: true })
  const held = { playing: false, heroes: [{ ...hero('a', 'Asha'), mine: true, holder: 'me' }] }
  assert.deepEqual(pick(lobbyState(held)), { canTake: false, canRelease: true, canOffer: false })
  assert.equal(lobbyState({ ...held, playing: true }).canRelease, false)
  const offering = { playing: false, heroes: [{ ...hero('b', 'Bryn'), status: 'offered', mine: true }] }
  assert.deepEqual(pick(lobbyState(offering)), { canTake: false, canRelease: false, canOffer: false })
})
test('invite links round-trip and a remembered invite must look like a token', () => {
  const token = '11111111-1111-4111-8111-111111111111'
  assert.equal(inviteLink(token, 'https://x.test'), `https://x.test/tables/join#${token}`)
  const store = new Map(); const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }
  rememberInvite(token, storage); assert.equal(pendingInvite(storage), token)
  forgetInvite(storage); assert.equal(pendingInvite(storage), null)
  storage.setItem('dnd-companion:pending-room-invite:v1', 'javascript:alert(1)'); assert.equal(pendingInvite(storage), null)
})
test('join errors read as plain messages', () => {
  assert.match(joinMessage(new Error('This invite is no longer valid. Ask your DM for a new one.')), /no longer valid/)
  assert.match(joinMessage(new Error('This table is full.')), /full/)
  assert.equal(joinMessage(new Error('schema cache')), 'Could not join this table. Try again.')
})
test('a failed room read is told apart by the exact server words', () => {
  assert.equal(readFailure(new Error('Table unavailable.')), 'unavailable')
  assert.equal(readFailure(new Error('Sign in to open this table.')), 'signed-out')
  assert.equal(readFailure(new Error('Failed to fetch')), 'offline')
  assert.equal(readFailure(new Error('Table unavailable for now')), 'offline')
  assert.equal(readFailure(undefined), 'offline')
})
test('server sentences pass through and plumbing becomes one calm line', () => {
  assert.equal(plainError(new Error('That hero is already taken.')), 'That hero is already taken.')
  assert.equal(plainError(new Error('Table unavailable.')), 'Table unavailable.')
  assert.equal(plainError(new Error('Could not find the function public.manage_room_hero in the schema cache')), 'Something went wrong. Try again.')
  assert.equal(plainError(new Error('new row violates check constraint')), 'Something went wrong. Try again.')
  assert.equal(plainError(new Error('')), 'Something went wrong. Try again.')
  assert.equal(plainError(new Error('TypeError: Failed to fetch'), 'Could not update the table. Try again.'), 'Could not update the table. Try again.')
})
test('room sync is off without an account, a room, or a cloud', () => {
  const on = { user: { id: 'u' }, ready: true, roomId: 'r', configured: true, preview: false }
  assert.equal(roomSyncEnabled(on), true)
  for (const off of [{ user: null }, { roomId: null }, { configured: false }, { preview: true }, { ready: false }])
    assert.equal(roomSyncEnabled({ ...on, ...off }), false)
})
test('a run remembers its room', () => {
  const pkg = { id: 'p', title: 'P', scenes: [{ id: 's1' }] }
  const party = [{ id: 'a', name: 'Ana' }]
  const run = startImportedRun(pkg, party)
  const attached = updateImportedRun(run, { roomId: 'r1' }, pkg)
  assert.equal(attached.roomId, 'r1')
  assert.equal(updateImportedRun(attached, { notes: 'n' }, pkg).roomId, 'r1')
  assert.equal(updateImportedRun(attached, { roomId: null }, pkg).roomId, null)
  assert.equal(updateRun(startRun(party), { roomId: 'r1' }).roomId, 'r1')
})
test('a QR matrix is square, deterministic and has finder corners', async () => {
  const { qrMatrix } = await import('../src/dm/qr.js')
  const m = qrMatrix('https://x.test/tables/join#11111111-1111-4111-8111-111111111111')
  assert.ok(m.length >= 21); assert.ok(m.every((row) => row.length === m.length))
  assert.deepEqual([m[0][0], m[0][6], m[6][0], m[3][3], m[1][1]], [true, true, true, true, false])
  assert.deepEqual(m, qrMatrix('https://x.test/tables/join#11111111-1111-4111-8111-111111111111'))
})

test('choosing a table puts its heroes first and keeps extra heroes once', () => {
  const room = [{ id: 'a' }, { id: 'b' }]
  assert.deepEqual(mergeRoomParty([{ id: 'x' }, { id: 'a' }], room).map((h) => h.id), ['a', 'b', 'x'])
  assert.deepEqual(mergeRoomParty([], room).map((h) => h.id), ['a', 'b'])
})
test('a view is published to the room, the anonymous link, or both', () => {
  assert.deepEqual(publishTargets({ roomId: 'r', anonymous: true }), ['room', 'link'])
  assert.deepEqual(publishTargets({ roomId: 'r', anonymous: false }), ['room'])
  assert.deepEqual(publishTargets({ roomId: null, anonymous: true }), ['link'])
  assert.deepEqual(publishTargets({ roomId: null, anonymous: false }), [])
})
test('only known in-app paths are accepted as a sign-in return path', () => {
  const id = '11111111-1111-4111-8111-111111111111'
  for (const ok of ['/dm-helper', '/realms', '/tables', `/tables/join#${id}`, `/tables/${id}`, `/tables/${id}?hero=${id}`])
    assert.equal(returnPathAllowed(ok), true, ok)
  for (const bad of ['//evil.test', 'https://evil.test', '/tables/../account', `/tables/join#${id}x`, `/tables/${id}?next=//evil.test`, undefined])
    assert.equal(returnPathAllowed(bad), false, String(bad))
})
test('a remembered invite is skipped quietly when storage is blocked', () => {
  const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') }, removeItem() { throw new Error('blocked') } }
  assert.doesNotThrow(() => rememberInvite('11111111-1111-4111-8111-111111111111', blocked))
  assert.equal(pendingInvite(blocked), null)
  assert.doesNotThrow(() => forgetInvite(blocked))
  assert.equal(pendingInvite(undefined), null)
})

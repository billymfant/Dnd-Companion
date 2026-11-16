import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FileStore } from '../server/store.mjs'
import { createCampaign, joinCampaign } from '../server/campaign.mjs'
import { Game } from '../server/game.mjs'
import { validateProposal } from '../server/protocol.mjs'
import { fighter, proposal, TestProvider } from './fixtures.mjs'

async function party(t, provider = new TestProvider(), options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'questbound-game-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new FileStore(dir)
  const host = await createCampaign(store, { name: 'The Lantern Road', playerName: 'Billy' })
  const guest = await joinCampaign(store, { code: (await store.read(host.campaignId)).joinCode, playerName: 'Alex' })
  const game = new Game(store, provider, { die: () => 10, ...options })
  const send = async (who, cmd) => {
    const operationId = ['retry','cancel'].includes(cmd.kind) ? (await game.view(host.campaignId, who.token)).operation?.id : undefined
    return game.command(host.campaignId, who.token, { id: crypto.randomUUID(), operationId, ...cmd })
  }
  await send(host, { kind: 'setup', answers: Array(10).fill(0), boundaries: 'No spiders.' })
  await send(host, { kind: 'character', choices: fighter() })
  await send(guest, { kind: 'character', choices: fighter('Ash') })
  return { store, game, host, guest, send, provider }
}

test('world generation and continuous actions persist; duplicates cannot narrate or reward twice', async t => {
  const p = await party(t, new TestProvider(c => proposal(c.kind === 'start' ? { world: 'Brinewatch, a port under a curse.' } : {})))
  let view = await p.send(p.host, { kind: 'start' })
  assert.equal(view.phase, 'playing')
  assert.equal(view.world, 'Brinewatch, a port under a curse.')
  const action = { id: crypto.randomUUID(), kind: 'action', text: 'I ask the captain about the missing ship.' }
  view = await p.game.command(p.host.campaignId, p.guest.token, action)
  assert.match(view.events.at(-2).text, /missing ship/)
  await p.game.command(p.host.campaignId, p.guest.token, action)
  assert.equal(p.provider.calls.length, 2)
  for (let i = 0; i < 3; i++) await p.send(p.host, { kind: 'action', text: 'We continue along the road.' })
  assert.equal((await p.store.read(p.host.campaignId)).events.filter(e => e.type === 'dm').length, 5)
  assert.equal(JSON.stringify(view).includes('watchtower'), false)
})

test('checks use server modifiers and a single authoritative die result', async t => {
  const p = await party(t)
  await p.send(p.host, { kind: 'start' })
  const target = (await p.game.view(p.host.campaignId, p.host.token)).members[0].character.id
  p.provider.run = () => proposal({ check: { characterId: target, skill: 'athletics', dc: 12, reason: 'Climb the wall' } })
  let view = await p.send(p.host, { kind: 'action', text: 'I climb the wall.' })
  assert.equal(view.pending.skill, 'athletics')
  await assert.rejects(p.send(p.guest, { kind: 'roll' }), /your character/i)
  p.provider.run = () => proposal()
  const roll = { id: crypto.randomUUID(), kind: 'roll', total: 99 }
  view = await p.game.command(p.host.campaignId, p.host.token, roll)
  const event = view.events.find(e => e.type === 'roll')
  assert.match(event.text, /10 \+ 5 = 15/)
  await p.game.command(p.host.campaignId, p.host.token, roll)
  assert.equal((await p.game.view(p.host.campaignId, p.host.token)).events.filter(e => e.type === 'roll').length, 1)
})

test('concurrent actions serialize and invalid proposals roll back all rewards', async t => {
  const p = await party(t)
  await p.send(p.host, { kind: 'start' })
  let release
  p.provider.run = () => new Promise(resolve => { release = resolve })
  const first = p.send(p.host, { kind: 'action', text: 'I inspect the gate.' })
  while (!release) await new Promise(resolve => setTimeout(resolve, 1))
  await assert.rejects(p.send(p.guest, { kind: 'action', text: 'I open it.' }), /resolving/i)
  release(proposal({ rewards: [{ characterId: 'unknown', item: 'Crown', gold: 5 }] }))
  await assert.rejects(first, /character/i)
  let view = await p.game.view(p.host.campaignId, p.host.token)
  assert.equal(view.operation.status, 'failed')
  assert.equal(view.members[0].character.sheet.currency.gp, 10)
  p.provider.run = c => proposal({ rewards: [{ characterId: c.party[0].id, item: 'Silver key', gold: 5 }] })
  view = await p.send(p.host, { kind: 'retry' })
  assert.equal(view.members[0].character.sheet.currency.gp, 15)
  assert.equal(view.members[0].character.sheet.inventory.filter(i => i.name === 'Silver key').length, 1)
})

test('expired claims discard late AI output and permit recovery', async t => {
  let now = 1000
  const p = await party(t, new TestProvider(), { now: () => now, leaseMs: 100 })
  await p.send(p.host, { kind: 'start' })
  let release
  p.provider.run = () => new Promise(resolve => { release = resolve })
  const old = p.send(p.host, { kind: 'action', text: 'I investigate.' })
  while (!release) await new Promise(resolve => setTimeout(resolve, 1))
  now = 1200
  p.provider.run = () => proposal({ narration: 'Recovered narration.' })
  await p.send(p.host, { kind: 'retry' })
  release(proposal({ narration: 'Stale narration.' }))
  await assert.rejects(old, /stale/i)
  const view = await p.game.view(p.host.campaignId, p.host.token)
  assert.equal(view.events.some(e => e.text === 'Stale narration.'), false)
})

test('only host can start or pause, and unconfigured AI cannot silently fabricate a world', async t => {
  const p = await party(t)
  await assert.rejects(p.send(p.guest, { kind: 'start' }), /host/i)
  p.provider.configured = false
  await assert.rejects(p.send(p.host, { kind: 'start' }), /OPENAI_API_KEY/i)
  assert.equal((await p.game.view(p.host.campaignId, p.host.token)).phase, 'lobby')
  p.provider.configured = true
  await p.send(p.host, { kind: 'start' })
  await p.send(p.host, { kind: 'pause', paused: true })
  await assert.rejects(p.send(p.host, { kind: 'action', text: 'Continue' }), /paused/i)
})

test('basic combat rolls initiative, enforces turns and runs enemy turns automatically', async t => {
  const p = await party(t)
  await p.send(p.host, { kind: 'start' })
  p.provider.run = () => proposal({ encounter: ['bandit'] })
  let view = await p.send(p.host, { kind: 'action', text: 'We confront the bandit.' })
  assert.ok(view.combat)
  await assert.rejects(p.send(p.guest, { kind: 'endTurn' }), /turn/i)
  p.provider.run = () => proposal()
  const target = view.combat.order.find(c => c.enemy).id
  view = await p.send(p.host, { kind: 'attack', targetId: target })
  assert.ok(view.events.some(e => e.type === 'combat' && /hits|misses/.test(e.text)))
  if (view.combat) {
    view = await p.send(p.guest, { kind: 'endTurn' })
    assert.equal(view.combat.order[view.combat.turn].id, view.members[0].character.id)
  }
})

test('model protocol rejects arbitrary tools, authoritative rolls and oversized effects', () => {
  assert.throws(() => validateProposal({ ...proposal(), sql: 'delete' }), /field/i)
  assert.throws(() => validateProposal({ ...proposal(), roll: 20 }), /field/i)
  assert.throws(() => validateProposal({ ...proposal(), rewards: [{ characterId: 'x', gold: 99999, item: '' }] }), /gold/i)
  assert.throws(() => validateProposal({ ...proposal(), encounter: ['ancient-red-dragon'] }), /encounter/i)
})

test('replaying a completed command is read-only while another turn resolves', async t => {
  const p = await party(t)
  const start = { id: crypto.randomUUID(), kind: 'start' }
  await p.game.command(p.host.campaignId, p.host.token, start)
  let release
  p.provider.run = () => new Promise(resolve => { release = resolve })
  const action = p.send(p.host, { kind: 'action', text: 'I study the lantern.' })
  while (!release) await new Promise(resolve => setTimeout(resolve, 1))
  const revision = (await p.store.read(p.host.campaignId)).revision
  await p.game.command(p.host.campaignId, p.host.token, start)
  assert.equal((await p.store.read(p.host.campaignId)).revision, revision)
  release(proposal())
  assert.equal((await action).operation, null)
})

test('cancellation receipts and explicit target prevent cancelling a later failed turn', async t => {
  const p = await party(t)
  await p.send(p.host, { kind: 'start' })
  p.provider.run = () => { throw new Error('offline') }
  await assert.rejects(p.send(p.host, { kind: 'action', text: 'First failed turn.' }))
  const firstId = (await p.game.view(p.host.campaignId, p.host.token)).operation.id
  const cancel = { id: crypto.randomUUID(), kind: 'cancel', operationId: firstId }
  await p.game.command(p.host.campaignId, p.host.token, cancel)
  await assert.rejects(p.send(p.host, { kind: 'action', text: 'Second failed turn.' }))
  const secondId = (await p.game.view(p.host.campaignId, p.host.token)).operation.id
  await p.game.command(p.host.campaignId, p.host.token, cancel)
  assert.equal((await p.game.view(p.host.campaignId, p.host.token)).operation.id, secondId)
  await assert.rejects(p.game.command(p.host.campaignId, p.host.token, { ...cancel, id: crypto.randomUUID() }), /target|changed/i)
})

test('a failed retry can be retried again with the same browser command ID', async t => {
  const p = await party(t)
  await p.send(p.host, { kind: 'start' })
  p.provider.run = () => { throw new Error('offline') }
  await assert.rejects(p.send(p.host, { kind: 'action', text: 'I listen.' }))
  const retry = { id: crypto.randomUUID(), kind: 'retry', operationId: (await p.game.view(p.host.campaignId, p.host.token)).operation.id }
  await assert.rejects(p.game.command(p.host.campaignId, p.host.token, retry))
  p.provider.run = () => proposal({ narration: 'The connection is restored.' })
  const view = await p.game.command(p.host.campaignId, p.host.token, retry)
  assert.equal(view.operation, null)
  assert.equal(view.events.at(-1).text, 'The connection is restored.')
})

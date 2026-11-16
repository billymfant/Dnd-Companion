import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FileStore } from '../server/store.mjs'
import { createCampaign, joinCampaign, authorize, publicCampaign } from '../server/campaign.mjs'
import { buildCharacter } from '../server/character.mjs'

export const fighter = (name = 'Rowan') => ({
  ruleset: '2014', raceKey: 'human', classKey: 'fighter', backgroundKey: 'soldier',
  abilities: { method: 'standard', base: { strength: 15, dexterity: 14, constitution: 13, intelligence: 12, wisdom: 10, charisma: 8 } },
  classSkills: ['athletics', 'perception'], raceSkills: [], identity: { name },
})

test('disk saves survive a new store and only one concurrent CAS wins', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'questbound-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new FileStore(dir)
  const { campaignId, token } = await createCampaign(store, { name: 'Lantern Road', playerName: 'Billy' })
  const doc = await new FileStore(dir).read(campaignId)
  assert.equal(doc.name, 'Lantern Road')
  assert.equal(JSON.stringify(doc).includes(token), false)
  const results = await Promise.all([store.cas(campaignId, 0, { ...doc, name: 'One' }), store.cas(campaignId, 0, { ...doc, name: 'Two' })])
  assert.deepEqual(results.sort(), [false, true])
  assert.equal((await store.read(campaignId)).revision, 1)
  await assert.rejects(store.read('../.env'), /campaign/i)
})

test('membership capabilities isolate identity and public state excludes secrets', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'questbound-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new FileStore(dir)
  const host = await createCampaign(store, { name: 'Lantern Road', playerName: 'Billy' })
  let doc = await store.read(host.campaignId)
  const guest = await joinCampaign(store, { code: doc.joinCode.toLowerCase(), playerName: 'Alex' })
  doc = await store.read(host.campaignId)
  const member = authorize(doc, guest.token)
  assert.notEqual(member.id, authorize(doc, host.token).id)
  assert.throws(() => authorize(doc, 'wrong'), /membership/i)
  doc.memory = 'the captain is secretly a dragon'
  const visible = publicCampaign(doc, member.id)
  assert.equal(visible.isHost, false)
  assert.equal(visible.joinCode, undefined)
  assert.equal(JSON.stringify(visible).includes('dragon'), false)
  assert.equal(JSON.stringify(visible).includes('tokenHash'), false)
  await assert.rejects(joinCampaign(store, { code: doc.joinCode, playerName: 'Alex' }), /name.*taken/i)
  await assert.rejects(createCampaign(store, { name: ' ', playerName: 'Billy' }), /name/i)
})

test('server derives level-one stats and rejects manipulated builds', () => {
  const c = buildCharacter(fighter(), 'member-1')
  assert.equal(c.sheet.hp.max, 12)
  assert.equal(c.sheet.abilities.scores.strength, 16)
  assert.equal(c.sheet.ruleset, '2014')
  assert.throws(() => buildCharacter({ ...fighter(), level: 20 }, 'x'), /level/i)
  assert.throws(() => buildCharacter({ ...fighter(), improvements: [{ changes: { strength: 10 } }] }, 'x'), /improvement/i)
  assert.throws(() => buildCharacter({ ...fighter(), ruleset: '2024' }, 'x'), /2014/)
  assert.throws(() => buildCharacter({ ...fighter(), classSkills: ['stealth', 'stealth'] }, 'x'), /skill/i)
  assert.throws(() => buildCharacter({ ...fighter(), abilities: { method: 'standard', base: Object.fromEntries(['strength','dexterity','constitution','intelligence','wisdom','charisma'].map(k => [k, 20])) } }, 'x'), /score/i)
})

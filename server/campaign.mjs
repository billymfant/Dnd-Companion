import { randomUUID, randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import { requireThat, text } from './errors.mjs'
import { mutate } from './store.mjs'

export const hash = value => createHash('sha256').update(value).digest('hex')
const makeMember = (name, token, host = false) => ({ id: randomUUID(), name: text(name, 'Player name', 40), tokenHash: hash(token), host, character: null })
export async function createCampaign(store, input) {
  const token = randomBytes(32).toString('base64url')
  const code = randomBytes(5).toString('hex').toUpperCase()
  const member = makeMember(input.playerName, token, true)
  const doc = {
    id: randomUUID(), revision: 0, name: text(input.name, 'Campaign name', 60), joinCode: code, codeHash: hash(code),
    createdAt: new Date().toISOString(), edition: '2014', phase: 'lobby', paused: false,
    members: [member], settings: null, world: '', memory: '', quests: [], events: [], operations: [], pending: null, combat: null,
  }
  await store.create(doc)
  return { campaignId: doc.id, token }
}
export async function joinCampaign(store, input) {
  const code = text(input.code, 'Campaign code', 20).toUpperCase()
  const found = await store.findByCode(hash(code))
  const token = randomBytes(32).toString('base64url')
  const member = makeMember(input.playerName, token)
  await mutate(store, found.id, doc => {
    requireThat(doc.phase === 'lobby', 'This adventure has started. Join the next campaign.', 409)
    requireThat(!doc.operations.some(o => ['processing', 'failed'].includes(o.status)), 'The adventure is starting. Wait for the host.', 409)
    requireThat(doc.members.length < 8, 'This campaign already has eight players.', 409)
    requireThat(!doc.members.some(m => m.name.toLowerCase() === member.name.toLowerCase()), 'That player name is taken. Use the saved membership to resume.', 409)
    doc.members.push(member)
  })
  return { campaignId: found.id, token }
}
export function authorize(doc, token) {
  requireThat(typeof token === 'string' && token.length >= 20 && token.length <= 100, 'Invalid membership. Reopen your saved campaign.', 401)
  const digest = Buffer.from(hash(token), 'hex')
  const member = doc.members.find(m => timingSafeEqual(Buffer.from(m.tokenHash, 'hex'), digest))
  requireThat(member, 'Invalid membership. Reopen your saved campaign.', 401)
  return member
}
export function publicCampaign(doc, memberId) {
  const member = doc.members.find(m => m.id === memberId)
  requireThat(member, 'Invalid membership.', 401)
  return {
    id: doc.id, revision: doc.revision, name: doc.name, edition: doc.edition, phase: doc.phase, paused: doc.paused,
    memberId, isHost: member.host, ...(member.host ? { joinCode: doc.joinCode } : {}),
    members: doc.members.map(m => ({ id: m.id, name: m.name, character: m.character })),
    settings: doc.settings, world: doc.world, quests: doc.quests, combat: doc.combat,
    events: doc.events.slice(-200), eventCount: doc.events.length,
    pending: doc.pending ? { ...doc.pending } : null,
    operation: (() => {
      const op = doc.operations.find(o => ['processing', 'failed'].includes(o.status))
      return op ? { id: op.id, kind: op.kind, memberId: op.memberId, status: op.status, error: op.error || '', leaseUntil: op.leaseUntil } : null
    })(),
  }
}

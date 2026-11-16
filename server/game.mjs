import { randomUUID } from 'node:crypto'
import { authorize, publicCampaign } from './campaign.mjs'
import { mutate, NO_CHANGE } from './store.mjs'
import { GameError, requireThat, text } from './errors.mjs'
import { buildCharacter } from './character.mjs'
import { validateProposal } from './protocol.mjs'
import { characters, event, checkRoll, startCombat, playerTurn, playerAttack, endTurn, rollDie } from './mechanics.mjs'
import { WORLD_QUESTIONS } from '../shared/world.mjs'

const busyOperation = doc => doc.operations.find(o => ['processing', 'failed'].includes(o.status))
const knownId = (doc, id) => doc.operations.find(o => o.id === id || o.retryIds?.includes(id))
export class Game {
  constructor(store, provider, { die = rollDie, now = Date.now, leaseMs = 90000 } = {}) {
    this.store = store; this.provider = provider; this.die = die; this.now = now; this.leaseMs = leaseMs
  }
  async view(id, token) {
    const doc = await this.store.read(id)
    return publicCampaign(doc, authorize(doc, token).id)
  }
  async command(id, token, command) {
    requireThat(command && typeof command === 'object' && /^[\da-f-]{36}$/i.test(command.id || ''), 'A valid command ID is required.')
    const claim = await mutate(this.store, id, doc => {
      const member = authorize(doc, token)
      const host = () => requireThat(member.host, 'Only the campaign host can do that.', 403)
      const previous = knownId(doc, command.id)
      if (previous) {
        requireThat(previous.memberId === member.id || member.host && command.kind === 'retry', 'That command belongs to another player.', 403)
        if (['completed', 'cancelled'].includes(previous.status)) return NO_CHANGE
        requireThat(previous.status === 'failed' && command.kind === 'retry', 'This action is already resolving or needs Retry.', 409)
      }
      const busy = busyOperation(doc)
      if (command.kind === 'cancel') {
        host(); requireThat(busy, 'There is no failed turn to cancel.')
        requireThat(command.operationId === busy.id, 'The target turn has changed. Refresh before cancelling.', 409)
        requireThat(busy.status === 'failed' || busy.leaseUntil <= this.now(), 'Wait for this turn to finish before cancelling.', 409)
        busy.status = 'cancelled'; delete busy.stage
        doc.operations.push({ id: command.id, memberId: member.id, status: 'completed', kind: 'cancel', operationId: busy.id })
        return null
      }
      if (command.kind === 'retry') {
        requireThat(busy, 'There is no turn to retry.', 409)
        requireThat(command.operationId === busy.id, 'The target turn has changed. Refresh before retrying.', 409)
        requireThat(member.host || busy.memberId === member.id, 'Only the acting player or host can retry.', 403)
        requireThat(busy.status === 'failed' || busy.leaseUntil <= this.now(), 'The AI is still resolving this turn.', 409)
        requireThat(!doc.paused, 'The campaign is paused.', 409)
        requireThat(this.provider.configured, 'Set OPENAI_API_KEY and OPENAI_MODEL on the server, then restart.', 503)
        busy.status = 'processing'; busy.error = ''; busy.claim = randomUUID(); busy.leaseUntil = this.now() + this.leaseMs
        busy.retryIds = [...new Set([...(busy.retryIds || []), command.id])]
        return { op: structuredClone(busy), revision: doc.revision + 1, context: this.context(doc, busy) }
      }
      requireThat(!busy, 'A turn is resolving or failed. Wait, or retry the failed turn.', 409)
      if (command.kind === 'pause') {
        host(); requireThat(typeof command.paused === 'boolean', 'Choose pause or resume.')
        doc.paused = command.paused
        doc.operations.push({ id: command.id, memberId: member.id, status: 'completed', kind: 'pause' })
        return null
      }
      requireThat(!doc.paused, 'The campaign is paused.', 409)
      if (['setup','character'].includes(command.kind)) {
        requireThat(doc.phase === 'lobby', 'The adventure has already started.', 409)
        if (command.kind === 'setup') {
          host()
          requireThat(Array.isArray(command.answers) && command.answers.length === 10 && command.answers.every((a,i) => Number.isInteger(a) && a >= 0 && a < WORLD_QUESTIONS[i][1].length), 'Answer all ten world questions.')
          requireThat(typeof command.boundaries === 'string' && command.boundaries.length <= 1000, 'Content boundaries must be at most 1000 characters.')
          doc.settings = { answers: command.answers, boundaries: command.boundaries.trim() }
        } else {
          requireThat(!member.character, 'You already have a character.', 409)
          const character = buildCharacter(command.choices, member.id)
          requireThat(!characters(doc).some(c => c.name.toLowerCase() === character.name.toLowerCase()), 'That character name is already in the party.')
          member.character = character
        }
        doc.operations.push({ id: command.id, memberId: member.id, status: 'completed', kind: command.kind })
        return null
      }
      requireThat(['start','action','roll','attack','endTurn','rest'].includes(command.kind), 'Unknown game command.')
      requireThat(this.provider.configured, 'Set OPENAI_API_KEY and OPENAI_MODEL on the server, then restart.', 503)
      const stage = structuredClone({ members: doc.members, combat: doc.combat, pending: doc.pending, phase: doc.phase, events: [] })
      const actor = stage.members.find(m => m.id === member.id).character
      let action = ''
      if (command.kind === 'start') {
        host(); requireThat(doc.phase === 'lobby', 'This adventure has already started.', 409)
        requireThat(doc.settings && doc.members.every(m => m.character), 'Save world choices and finish every party member’s character first.')
        stage.phase = 'playing'; action = 'Create the world and opening scene for this party.'
      } else {
        requireThat(doc.phase === 'playing' && actor, 'Start the adventure and create a character first.', 409)
        if (command.kind === 'roll') {
          requireThat(stage.pending && stage.pending.characterId === actor.id, 'This roll is not for your character.', 403)
          action = checkRoll(stage, actor, stage.pending, this.die)
        } else {
          requireThat(!stage.pending, 'Resolve the requested check before acting.', 409)
          if (command.kind === 'action') {
            requireThat(actor.sheet.hp.current > 0, 'Your character is down. Take a recovery rest after the encounter.', 409)
            if (stage.combat) playerTurn(stage, actor)
            action = text(command.text, 'Action', 1500)
            event(stage, 'player', actor.name, action)
            // Free-text combat actions use a full basic turn; explicit Attack handles damage.
            if (stage.combat) endTurn(stage, actor, this.die)
          } else if (command.kind === 'attack') {
            playerAttack(stage, actor, command.targetId, this.die)
            action = 'Narrate the authoritative basic attack and ensuing enemy turns.'
          } else if (command.kind === 'endTurn') {
            endTurn(stage, actor, this.die); action = 'The player ends their turn. Narrate resulting events.'
            event(stage, 'player', actor.name, 'Ends their turn.')
          } else if (command.kind === 'rest') {
            host(); requireThat(!stage.combat, 'A recovery rest is unavailable during combat.', 409)
            for (const c of characters(stage)) c.sheet.hp.current = c.sheet.hp.max
            event(stage, 'system', 'Party', 'Takes a recovery rest. Everyone returns to full HP. Time passes; the world may change.')
            action = 'Narrate the passage of time and consequences of a recovery rest.'
          }
        }
      }
      requireThat(doc.operations.length < 10000, 'This campaign archive is full. Back up the save and start a new chapter.', 409)
      const op = { id: command.id, kind: command.kind, memberId: member.id, actorId: actor?.id || null, action, status: 'processing', claim: randomUUID(), leaseUntil: this.now() + this.leaseMs, stage }
      doc.operations.push(op)
      return { op: structuredClone(op), revision: doc.revision + 1, context: this.context(doc, op) }
    })
    if (!claim) return this.view(id, token)
    try {
      const proposal = validateProposal(await this.provider.generate(claim.context))
      const doc = await this.store.read(id)
      requireThat(doc.revision === claim.revision && busyOperation(doc)?.claim === claim.op.claim, 'This AI response is stale. A newer retry has taken over.', 409)
      const op = doc.operations.find(o => o.id === claim.op.id)
      this.apply(doc, op, proposal)
      requireThat(await this.store.cas(id, claim.revision, doc), 'This AI response is stale. Refresh the campaign.', 409)
      return this.view(id, token)
    } catch (error) {
      await mutate(this.store, id, doc => {
        const op = doc.operations.find(o => o.id === claim.op.id)
        requireThat(op?.claim === claim.op.claim && op.status === 'processing', 'Stale response.', 409)
        op.status = 'failed'; op.error = error instanceof GameError ? error.message : 'The AI turn failed. No changes were applied. Retry this turn.'
      }).catch(() => {})
      throw error instanceof GameError ? error : new GameError('The AI turn failed. No changes were applied. Retry this turn.', 503)
    }
  }
  context(doc, op) {
    return {
      kind: op.kind, campaign: doc.name, edition: '2014', world: doc.world,
      preferences: WORLD_QUESTIONS.map(([question, options], i) => ({ question, answer: options[doc.settings.answers[i]] })),
      boundaries: doc.settings.boundaries, privateMemory: doc.memory,
      party: characters(op.stage).map(c => ({ id: c.id, name: c.name, class: c.sheet.class, level: c.sheet.level, hp: c.sheet.hp, ac: c.sheet.ac, abilities: c.sheet.abilities.scores, skills: c.sheet.proficiencies.skills, backstory: c.sheet.identity.backstory, inventory: c.sheet.inventory.slice(-30).map(i => ({ name: i.name, qty: i.qty })) })),
      actorId: op.actorId, action: op.action, combat: op.stage.combat, quests: doc.quests,
      recentEvents: [...doc.events.slice(-24), ...op.stage.events],
    }
  }
  apply(doc, op, proposal) {
    const stage = structuredClone(op.stage)
    const getCharacter = id => {
      const c = characters(stage).find(c => c.id === id)
      requireThat(c, 'AI referenced an unknown character. Retry the turn.')
      return c
    }
    requireThat(!proposal.check || !stage.combat && op.kind !== 'roll', 'AI requested a check at an unsupported time. Retry the turn.')
    requireThat(!proposal.encounter.length || !stage.combat && op.kind !== 'start', 'AI requested an encounter at an unsupported time. Retry the turn.')
    requireThat(!proposal.rewards.length || !stage.combat, 'AI cannot award rewards during combat.')
    if (proposal.check) {
      requireThat(getCharacter(proposal.check.characterId).sheet.hp.current > 0, 'AI requested a check for a downed character.')
      stage.pending = proposal.check
    }
    for (const reward of proposal.rewards) {
      const c = getCharacter(reward.characterId)
      c.sheet.currency.gp += reward.gold
      if (reward.item.trim()) c.sheet.inventory.push({ id: randomUUID(), name: reward.item.trim(), qty: 1, weight: 0, type: 'gear', equipped: false, attuned: false, desc: '' })
      if (reward.gold || reward.item.trim()) event(stage, 'reward', c.name, [reward.gold ? `${reward.gold} gold` : '', reward.item.trim()].filter(Boolean).join(' · '))
    }
    if (proposal.encounter.length) startCombat(stage, proposal.encounter, this.die)
    event(stage, 'dm', 'Dungeon Master', proposal.narration)
    doc.members = stage.members; doc.combat = stage.combat; doc.pending = stage.pending; doc.phase = stage.phase
    doc.events.push(...stage.events)
    if (proposal.world && op.kind === 'start') doc.world = proposal.world
    if (proposal.memory) doc.memory = proposal.memory
    for (const quest of proposal.quests) {
      const old = doc.quests.find(q => q.title.toLowerCase() === quest.title.toLowerCase())
      if (old) Object.assign(old, quest)
      else { requireThat(doc.quests.length < 100, 'Quest journal is full.'); doc.quests.push(quest) }
    }
    op.status = 'completed'; delete op.stage; delete op.claim; delete op.error
  }
}

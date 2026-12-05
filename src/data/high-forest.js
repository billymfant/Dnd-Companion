import { feyClearing } from './fey-clearing-public.js'
import { restoreCombat } from '../dm/combat.js'
import { restorePartyConditions, updatePartyState } from '../dm/party.js'

export const campaign = {
  id: 'high-forest',
  title: 'Lost in the High Forest',
  level: 6,
  credit: 'DM adaptation of the adventure by Fred Love',
  scenes: [
    { id: 'outer', title: 'Outer Forest', read: 'The track narrows under old cedars. Ferns brush your boots, and the chatter of birds fades as the canopy closes overhead. Somewhere beneath those branches waits Shadowtop Cathedral, and with it the treant you came to find.',
      guide: 'Ask the party why they need Turlang. They might carry a message or seek aid from the Emerald Enclave. Ask who leads the way. A party that follows the trail can glimpse Altheda and choose whether to follow her.',
      next: ['unicorn', 'camp', 'deep'] },
    { id: 'unicorn', title: feyClearing.title, read: feyClearing.read,
      guide: 'Lolantha asks the party to give Altheda space to mourn Florian. His horn lies on the altar. Taking it provokes Altheda and calls down a curse. Use this encounter to show the forest has inhabitants and customs of its own.',
      next: ['camp', 'deep'] },
    { id: 'camp', title: 'Midnight Camp', read: 'The last embers give off just enough light to see the nearest trees. The forest goes still. At the edge of the firelight, a pale figure drifts between the trunks. The leaves it passes through do not move.',
      guide: 'Use only if the party camps. The ghosts of an Uthgardt tribe are restless because hags occupy their sacred caves. They remain peaceful unless provoked. A character who speaks to one hears a quiet plea for help.',
      next: ['deep'] },
    { id: 'deep', title: 'The Disguised Trail', read: 'The path fades into damp leaves and knotted roots. For a moment you could swear it continued between two trees ahead. Then a shrub shuffles across the gap. A voice whispers, “Do you think they saw us?”',
      guide: 'Silvia, Banyan, and Linden are awakened plants guarding the way to the cathedral. Peaceful intent and respect for their home can get the party through. Use the module’s navigation and wandering encounters when the party loses the trail.',
      next: ['cathedral'] },
    { id: 'cathedral', title: 'Shadowtop Cathedral', read: 'The trees curve overhead like the roof of a great hall. Lanterns hang from their branches, and a brook runs down the aisle. A satyr lowers his panpipes at your approach. Before he can greet you, a wounded figure stumbles into the clearing.',
      guide: 'Greenwhistle says Turlang is overdue. Tharra Shyndle arrives wounded and reports that Aerglas betrayed Turlang and is coming here. Give the characters time to react and choose positions before the attack.',
      next: ['battle'] },
    { id: 'battle', title: 'Aerglas Attacks', read: 'Branches crack at the edge of the clearing. The first owlbear breaks through the undergrowth with a rider on its back. More follow, scattering wet leaves and sending the water of the brook up in sheets.',
      guide: 'Use the adventure’s Aerglas and owlbear stat blocks. The module calls for 1d6 + 1 owlbears, including the mount. Tharra may stay and fight with 10 HP. Greenwhistle flees to warn others. Use foliage for cover and record the outcome before moving on.',
      next: ['rescue'] },
    { id: 'rescue', title: 'Rescuing Turlang', read: 'Broken branches mark a trail away from the cathedral. The tracks lead into a hollow churned to mud. An ancient face lies half hidden beneath fallen limbs. As you draw closer, you hear a breath like wind passing through a split trunk.',
      guide: 'Follow the owlbears’ tracks without a check. Turlang is stable at 0 HP. He can wake with healing or after 1d4 hours. He offers the party initiation into the Emerald Enclave. Tharra can later give them 1d4 + 4 silver berries that work as potions of invisibility.',
      next: [] },
  ],
}

const sceneIds = new Set(campaign.scenes.map(({ id }) => id))

export function startRun(party) {
  if (!party.length) throw new Error('Add a character before starting.')
  return {
    id: crypto.randomUUID(),
    campaignId: campaign.id,
    sceneId: campaign.scenes[0].id,
    party: party.map((character) => ({ ...character })),
    notes: '',
    finished: false,
  }
}

export function updateRun(run, changes) {
  return {
    ...run,
    sceneId: sceneIds.has(changes.sceneId) ? changes.sceneId : run.sceneId,
    notes: changes.notes ?? run.notes,
    finished: changes.finished ?? run.finished,
    ...updatePartyState(run, changes),
    ...(changes.boards !== undefined && { boards: changes.boards }),
    ...(changes.roomId !== undefined && { roomId: changes.roomId }),
  }
}

export function restoreRuns(raw) {
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data.filter((run) => run?.campaignId === campaign.id && typeof run.id === 'string' &&
      sceneIds.has(run.sceneId) && Array.isArray(run.party) && typeof run.notes === 'string')
      .map((saved) => ({ ...saved, party: restorePartyConditions(saved.party) }))
      .map((run) => (run.combat ? { ...run, ...updatePartyState(run, { combat: restoreCombat(run.combat) }) } : run))
  } catch {
    return []
  }
}

// Session progress for imported campaigns. A run is a snapshot of the party
// plus where the table is in the adventure; it is saved in this browser and
// kept separate from the campaign breakdown, so re-importing never loses it.
import { restoreCombat } from './combat.js'
import { restorePartyConditions, updatePartyState } from './party.js'
import { worldDestinations, worldHistory } from '../data/connected-world.js'

export const IMPORTED_RUNS_KEY = 'dm-helper:imported-runs:v1'

export function startImportedRun(pkg, party) {
  return { id: crypto.randomUUID(), ...startAdventure(pkg, party) }
}

function startAdventure(pkg, party) {
  if (!party.length) throw new Error('Add a character before starting.')
  if (!pkg.scenes.length) throw new Error('This campaign has no scenes.')
  return {
    campaignId: pkg.id,
    campaignTitle: pkg.title,
    sceneId: pkg.scenes[0].id,
    visited: [pkg.scenes[0].id],
    party: party.map((character) => ({ ...character })),
    notes: '',
    finished: false,
    combat: null,
    found: {},
    decisions: {},
    siege: { minutes: 0, ultimatum: null, hostage: null },
  }
}

export function continueWorldAdventure(run, campaignId) {
  const destination = worldDestinations(run).find(({ id }) => id === campaignId)
  if (!destination) throw new Error('That route is unavailable from this adventure.')
  if (run.combat) throw new Error('End the current fight before continuing.')
  if (!run.finished) throw new Error('Finish this adventure before continuing.')

  // Both player link types and claimed sheets use the session or room ID.
  const { id, roomId, archived, party, worldHistory: _history, ...previous } = run
  return {
    id, roomId, archived, ...startAdventure(destination.campaign, party),
    worldHistory: [...worldHistory(run), previous],
  }
}

export function updateImportedRun(run, changes, pkg) {
  const known = changes.sceneId && pkg.scenes.some((scene) => scene.id === changes.sceneId)
  const sceneId = known ? changes.sceneId : run.sceneId
  return {
    ...run,
    sceneId,
    visited: run.visited.includes(sceneId) ? run.visited : [...run.visited, sceneId],
    notes: changes.notes ?? run.notes,
    finished: changes.finished ?? run.finished,
    ...updatePartyState(run, changes),
    found: changes.found ?? run.found ?? {},
    decisions: changes.decisions ?? run.decisions ?? {},
    siege: changes.siege ?? run.siege ?? { minutes: 0, ultimatum: null, hostage: null },
    // Token positions per battle board, and what the players' screen is showing.
    boards: changes.boards ?? run.boards ?? {},
    shown: changes.shown ?? run.shown ?? null,
    // The DM's own notes per named character.
    npcNotes: changes.npcNotes ?? run.npcNotes ?? {},
    // Whether fights use enemy numbers adjusted to this party's size.
    scaled: changes.scaled ?? run.scaled ?? false,
    // The table room this run plays in, when it is attached to one.
    ...(changes.roomId !== undefined && { roomId: changes.roomId }),
  }
}

// Moves a saved session into or out of the archive. Archived sessions keep all their progress;
// they are only listed separately so the saved-sessions list stays short.
export function setArchived(runs, id, archived) {
  return runs.map((run) => run.id === id ? { ...run, archived: Boolean(archived) } : run)
}

// Splits saved sessions into the ones shown first and the archived ones.
export function splitArchived(runs) {
  return { current: runs.filter((run) => !run.archived), archived: runs.filter((run) => run.archived) }
}

// Marks a clue or reward of a scene as handed out (or not). `key` is e.g.
// "clues:0"; the result is the whole `found` map for the run.
export function toggleFound(found = {}, sceneId, key) {
  const current = found[sceneId] || []
  return { ...found, [sceneId]: current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key] }
}

export function restoreImportedRuns(raw) {
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data.filter((run) => typeof run?.id === 'string' && typeof run.campaignId === 'string' &&
      typeof run.sceneId === 'string' && Array.isArray(run.party) && Array.isArray(run.visited) &&
      typeof run.notes === 'string')
      .map((run) => ({ ...run, ...updatePartyState({ ...run, party: restorePartyConditions(run.party) }, { combat: restoreCombat(run.combat) }),
        found: run.found && typeof run.found === 'object' ? run.found : {} }))
  } catch {
    return []
  }
}

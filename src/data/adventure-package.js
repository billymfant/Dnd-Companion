export const route = (sceneId, when, requires) => ({ sceneId, when, requires })
export const decision = (id, label, result, destination, suggested = false) => ({ id, label, result, destination, suggested })
export const roll = (when, check, dc, on_success, on_failure = '') => ({ when, check, dc, on_success, on_failure })
export const npc = (id, name, role, wants, personality, reward, interactions) =>
  ({ id, name, role, wants, personality, reward, interactions })
export const enemy = (name, count, hp, ac, initiativeModifier, tactics, approaches, loot = 'No individual treasure is listed.') =>
  ({ name, count, hp, ac, initiativeModifier, tactics, approaches, loot })
export const fight = (name, tactics, ...roster) => ({ name, tactics, roster })
// A fight the story starts, not the players: it opens by itself the first time the scene is entered.
export const ambush = (name, tactics, ...roster) => ({ name, tactics, roster, ambush: true })

export function adventure(meta, groups) {
  const chapters = []
  const scenes = []
  for (const [chapterId, title, entries] of groups) {
    chapters.push({ id: chapterId, title, sceneIds: entries.map(([id]) => id) })
    for (const [id, title, kind, page, read_aloud, dm_notes, extra] of entries) {
      const [page_start, page_end = page_start] = Array.isArray(page) ? page : [page]
      scenes.push({
        id, title, kind, chapterId, page_start, page_end, read_aloud, dm_notes,
        npcIds: [], encounters: [], checks: [], clues: [], rewards: [], if_players: [], leads_to: [], ...extra,
      })
    }
  }
  return { manualPaths: true, party_size: '', estimated_sessions: '', ...meta, chapters, scenes }
}

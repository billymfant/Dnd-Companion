// Reads characters saved in the Characters library (this browser) so the DM
// can add them to a party without retyping. Read-only: the library's own
// sheets are never changed from the DM Helper.
import { applyCampaignSheets } from './campaign-characters.js'

export const LIBRARY_KEY = 'dnd-companion:local-characters:v1'

const whole = (value, min, max) => (
  value != null && value !== '' && Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max ? Number(value) : null
)

// Accepts a library entry ({ id, sheet }) or a bare sheet.
export function partyMemberFromSheet(entry) {
  const sheet = entry?.sheet && typeof entry.sheet === 'object' ? entry.sheet : entry
  const name = String(sheet?.identity?.name || sheet?.name || '').trim().slice(0, 60)
  if (!name) return null
  const { avatarUrl, bannerUrl, ...identity } = sheet.identity ?? {}
  const { build, ...details } = sheet
  return {
    id: crypto.randomUUID(),
    sourceId: typeof entry.id === 'string' ? entry.id : typeof sheet.id === 'string' ? sheet.id : null,
    name,
    className: String(sheet.class || sheet.identity?.class || 'Adventurer').slice(0, 30),
    level: whole(sheet.level, 1, 20) ?? 1,
    maxHp: whole(sheet.hp?.max, 1, 999),
    hp: whole(sheet.hp?.current, 0, 999) ?? whole(sheet.hp?.max, 1, 999),
    ac: whole(sheet.ac ?? sheet.armorClass, 1, 40),
    ...(Array.isArray(sheet.conditions) && { conditions: sheet.conditions }),
    ...(sheet.abilities?.scores && sheet.identity && { sheet: { ...details, identity } }),
  }
}

export function partyVitals(hp, maxHp, ac) {
  const maximum = whole(maxHp, 1, 999)
  const current = whole(hp, 0, 999) ?? maximum
  return {
    hp: current === null || maximum === null ? current : Math.min(current, maximum),
    maxHp: maximum,
    ac: whole(ac, 1, 40),
  }
}

function playerFor(entry, party, combatants) {
  if (entry.kind !== 'player') return undefined
  if (entry.partyId) return party.find(({ id }) => id === entry.partyId)
  // Old saves only identify player rows by name. Avoid guessing if a name repeats.
  const matches = party.filter(({ name }) => name === entry.name)
  return matches.length === 1 && combatants.filter((row) => row.kind === 'player' && row.name === entry.name).length === 1
    ? matches[0] : undefined
}

// A saved party whose conditions are not a list of words (an old malformed shared sheet) opens again.
export function restorePartyConditions(party) {
  return party.map((hero) => hero?.conditions === undefined || (Array.isArray(hero.conditions) && hero.conditions.every((entry) => typeof entry === 'string'))
    ? hero : { ...hero, conditions: Array.isArray(hero.conditions) ? hero.conditions.filter((entry) => typeof entry === 'string') : [] })
}

export function updatePartyState(run, changes) {
  const { heroUpdate } = changes
  const updatesCombat = Object.hasOwn(changes, 'combat')
  let combat = updatesCombat ? changes.combat : run.combat ?? null
  let party = run.party
  if (changes.campaignSheets?.length) {
    party = applyCampaignSheets(party, changes.campaignSheets)
    if (combat) combat = { ...combat, combatants: combat.combatants.map((entry) => {
      const hero = playerFor(entry, party, combat.combatants)
      return hero && changes.campaignSheets.some(({ hero_id }) => hero_id === hero.id)
        ? { ...entry, partyId: hero.id, name: hero.name, hp: hero.hp, maxHp: hero.maxHp, ac: hero.ac, conditions: hero.conditions }
        : entry
    }) }
    return { party, combat }
  }
  if (heroUpdate) {
    party = party.map((hero) => {
      if (hero.id !== heroUpdate.id) return hero
      const { hp, maxHp, ac } = { ...hero, ...heroUpdate }
      return { ...hero, ...partyVitals(hp, maxHp, ac) }
    })
  }
  if (!combat || (!heroUpdate && !updatesCombat)) return { party, combat }
  const updates = new Map()
  const combatants = combat.combatants.map((entry) => {
    const hero = playerFor(entry, party, combat.combatants)
    if (!hero) return entry
    if (heroUpdate?.id === hero.id) {
      const { hp, maxHp, ac } = hero
      return { ...entry, partyId: hero.id, hp, maxHp, ac }
    }
    if (updatesCombat) {
      const { hp, maxHp, ac, conditions } = entry
      updates.set(hero.id, { hp, maxHp, ac, conditions })
    }
    return entry.partyId ? entry : { ...entry, partyId: hero.id }
  })
  combat = { ...combat, combatants }
  return { party: updates.size ? party.map((hero) => updates.has(hero.id) ? { ...hero, ...updates.get(hero.id) } : hero) : party, combat }
}

export function savedCharacters(raw) {
  try {
    const data = JSON.parse(raw)
    const list = Array.isArray(data) ? data : Array.isArray(data?.characters) ? data.characters : []
    return list.map(partyMemberFromSheet).filter(Boolean)
  } catch {
    return []
  }
}

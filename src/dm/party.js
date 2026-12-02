// Reads characters saved in the Characters library (this browser) so the DM
// can add them to a party without retyping. Read-only: the library's own
// sheets are never changed from the DM Helper.
export const LIBRARY_KEY = 'dnd-companion:local-characters:v1'

const whole = (value, min, max) => (Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max ? Number(value) : null)

// Accepts a library entry ({ id, sheet }) or a bare sheet.
export function partyMemberFromSheet(entry) {
  const sheet = entry?.sheet && typeof entry.sheet === 'object' ? entry.sheet : entry
  const name = String(sheet?.identity?.name || sheet?.name || '').trim().slice(0, 60)
  if (!name) return null
  return {
    id: crypto.randomUUID(),
    sourceId: typeof entry.id === 'string' ? entry.id : typeof sheet.id === 'string' ? sheet.id : null,
    name,
    className: String(sheet.class || sheet.identity?.class || 'Adventurer').slice(0, 30),
    level: whole(sheet.level, 1, 20) ?? 1,
    maxHp: whole(sheet.hp?.max, 1, 999),
    hp: whole(sheet.hp?.current, 0, 999) ?? whole(sheet.hp?.max, 1, 999),
    ac: whole(sheet.ac ?? sheet.armorClass, 1, 40),
  }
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

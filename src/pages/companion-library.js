// Pure storage and table-state logic for the Companion character library.
// No React and no DOM, so it can be tested with node:test and reused by other
// areas of the app (for example the DM Helper's party picker).
//
// STORED SHAPE (localStorage key `dnd-companion:local-characters:v1`):
//   [ { id: string, sheet: Sheet, createdAt?: ISO string, updatedAt?: ISO string }, ... ]
// The newest character is first. `sheet` carries everything a table needs:
//   sheet.identity.name / .classKey / .race / .background
//   sheet.class (display name), sheet.level
//   sheet.hp = { max, current, temp }, sheet.ac, sheet.speed
//   sheet.abilities.scores = { strength, dexterity, ... }
//   sheet.conditions = string[], sheet.notes = string
//   sheet.spellcasting = null | { ability, dc, attack, slots: { [level]: { total, used } }, cantrips, spells }
//   sheet.inventory = [{ id, name, qty, type, slot, equipped, ... }]

export const LIBRARY_KEY = 'dnd-companion:local-characters:v1'
export const ABILITY_KEYS = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']
export const MAX_NOTES = 5000
const MAX_IMPORT_BYTES = 600_000
const IMAGE_URL = /^(https:\/\/\S+|data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*)$/i

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const whole = (value) => Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : NaN
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const text = (value, max) => typeof value === 'string' ? value.slice(0, max) : ''

function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// Returns { sheet } with a cleaned copy, or { error } with a message a
// beginner can act on. Unknown extra fields are kept so newer sheets survive.
export function validateSheet(input) {
  if (!isObject(input)) return { error: 'This file does not contain a character sheet.' }
  const identity = isObject(input.identity) ? input.identity : null
  const name = text(identity?.name, 60).trim()
  if (!name) return { error: 'The character has no name.' }

  const level = whole(input.level ?? 1)
  if (!(level >= 1 && level <= 20)) return { error: 'Character level must be between 1 and 20.' }

  const story = input.ruleset === 'story'
  const sheet = { ...input, level, identity: { ...identity, name } }
  for (const key of ['avatarUrl', 'bannerUrl']) {
    if (sheet.identity[key] && !(typeof sheet.identity[key] === 'string' && IMAGE_URL.test(sheet.identity[key]))) {
      delete sheet.identity[key]
    }
  }

  if (!story || input.hp) {
    if (!isObject(input.hp)) return { error: 'The character has no hit points recorded.' }
    const max = whole(input.hp.max)
    if (!(max >= 1 && max <= 999)) return { error: 'Maximum hit points must be between 1 and 999.' }
    const current = whole(input.hp.current ?? max)
    const temp = whole(input.hp.temp ?? 0)
    sheet.hp = {
      max,
      current: clamp(Number.isNaN(current) ? max : current, 0, max),
      temp: clamp(Number.isNaN(temp) ? 0 : temp, 0, 999),
    }
  }

  if (!story) {
    const ac = whole(input.ac)
    if (!(ac >= 1 && ac <= 40)) return { error: 'Armor Class must be between 1 and 40.' }
    sheet.ac = ac
    const scores = input.abilities?.scores
    if (!isObject(scores)) return { error: 'The character has no ability scores.' }
    const cleanScores = {}
    for (const key of ABILITY_KEYS) {
      const score = whole(scores[key])
      if (!(score >= 1 && score <= 30)) return { error: `The ${key} score must be between 1 and 30.` }
      cleanScores[key] = score
    }
    sheet.abilities = { ...input.abilities, scores: cleanScores }
    sheet.class = text(input.class || identity.class, 40) || 'Adventurer'
    const speed = whole(input.speed ?? 30)
    sheet.speed = speed >= 0 && speed <= 200 ? speed : 30
  }

  sheet.skills = Array.isArray(input.skills) ? input.skills.filter((skill) => typeof skill === 'string').slice(0, 30) : []
  sheet.features = Array.isArray(input.features)
    ? input.features.filter((feature) => isObject(feature) && typeof feature.name === 'string').slice(0, 80)
    : []
  sheet.inventory = Array.isArray(input.inventory)
    ? input.inventory.filter((item) => isObject(item) && typeof item.name === 'string').slice(0, 200)
      .map((item, index) => ({ ...item, id: String(item.id ?? `item-${index}`) }))
    : []
  sheet.conditions = Array.isArray(input.conditions)
    ? [...new Set(input.conditions.filter((entry) => typeof entry === 'string').map((entry) => entry.slice(0, 40)))].slice(0, 30)
    : []
  sheet.notes = text(input.notes, MAX_NOTES)

  if (input.spellcasting == null) sheet.spellcasting = null
  else if (!isObject(input.spellcasting)) return { error: 'The spellcasting section is not readable.' }
  else {
    const slots = {}
    for (const [slotLevel, slot] of Object.entries(isObject(input.spellcasting.slots) ? input.spellcasting.slots : {})) {
      const total = whole(slot?.total)
      if (!/^[1-9]$/.test(slotLevel) || !(total >= 0 && total <= 9)) return { error: 'A spell slot entry is not valid.' }
      const used = whole(slot?.used ?? 0)
      slots[slotLevel] = { total, used: clamp(Number.isNaN(used) ? 0 : used, 0, total) }
    }
    sheet.spellcasting = { ...input.spellcasting, slots }
  }
  return { sheet }
}

function normalizeEntry(entry) {
  if (!isObject(entry) || typeof entry.id !== 'string' || !entry.id) return null
  const { sheet } = validateSheet(entry.sheet)
  return sheet ? { ...entry, sheet } : null
}

// Reads the library from any Storage-like object. Corrupt data or broken
// entries are skipped so one bad record never hides the rest.
export function readLibrary(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(LIBRARY_KEY))
    return Array.isArray(saved) ? saved.map(normalizeEntry).filter(Boolean) : []
  } catch {
    return []
  }
}

// Throws if the device refuses the write (private mode, storage full).
export function writeLibrary(entries, storage = globalThis.localStorage) {
  storage.setItem(LIBRARY_KEY, JSON.stringify(entries))
  return entries
}

export function createEntry(sheet, now = new Date()) {
  const result = validateSheet(sheet)
  if (result.error) throw new Error(result.error)
  const stamp = now.toISOString()
  return { id: newId(), sheet: structuredClone(result.sheet), createdAt: stamp, updatedAt: stamp }
}

export function addEntry(entries, sheet, now) {
  const entry = createEntry(sheet, now)
  return { entries: [entry, ...entries], entry }
}

export function copyName(name, existingNames) {
  const taken = new Set(existingNames)
  const base = name.replace(/ \(copy(?: \d+)?\)$/, '').slice(0, 48)
  let candidate = `${base} (copy)`
  for (let count = 2; taken.has(candidate); count++) candidate = `${base} (copy ${count})`
  return candidate
}

// The copy is fully independent: a deep clone with its own id and name.
export function duplicateEntry(entries, id, now) {
  const index = entries.findIndex((entry) => entry.id === id)
  if (index < 0) return { entries, entry: null }
  const source = structuredClone(entries[index].sheet)
  source.identity.name = copyName(source.identity.name, entries.map((entry) => entry.sheet.identity.name))
  const entry = createEntry(source, now)
  return { entries: [...entries.slice(0, index + 1), entry, ...entries.slice(index + 1)], entry }
}

export function removeEntry(entries, id) {
  return entries.filter((entry) => entry.id !== id)
}

export function updateEntry(entries, id, change, now = new Date()) {
  return entries.map((entry) => entry.id === id
    ? { ...entry, sheet: change(entry.sheet), updatedAt: now.toISOString() }
    : entry)
}

// ---- Table state. Every function returns a new sheet. ----

export function setHitPoints(sheet, { current, temp }) {
  const hp = { ...sheet.hp }
  if (current !== undefined && !Number.isNaN(whole(current))) hp.current = clamp(whole(current), 0, hp.max)
  if (temp !== undefined && !Number.isNaN(whole(temp))) hp.temp = clamp(whole(temp), 0, 999)
  return { ...sheet, hp }
}

// Temporary hit points are lost first; the rest comes off current HP.
export function applyDamage(sheet, amount) {
  const damage = Math.max(0, whole(amount) || 0)
  const temp = sheet.hp.temp ?? 0
  const absorbed = Math.min(temp, damage)
  return { ...sheet, hp: { ...sheet.hp, temp: temp - absorbed, current: Math.max(0, sheet.hp.current - (damage - absorbed)) } }
}

// Healing never raises HP above the maximum and never restores temporary HP.
export function applyHealing(sheet, amount) {
  const healing = Math.max(0, whole(amount) || 0)
  return { ...sheet, hp: { ...sheet.hp, current: Math.min(sheet.hp.max, sheet.hp.current + healing) } }
}

export function toggleCondition(sheet, condition) {
  const active = sheet.conditions ?? []
  return { ...sheet, conditions: active.includes(condition) ? active.filter((entry) => entry !== condition) : [...active, condition] }
}

export function setSlotsUsed(sheet, slotLevel, used) {
  const slot = sheet.spellcasting?.slots?.[slotLevel]
  if (!slot) return sheet
  const value = clamp(whole(used) || 0, 0, slot.total)
  return { ...sheet, spellcasting: { ...sheet.spellcasting, slots: { ...sheet.spellcasting.slots, [slotLevel]: { ...slot, used: value } } } }
}

export function setNotes(sheet, notes) {
  return { ...sheet, notes: text(notes, MAX_NOTES) }
}

// A Long Rest restores hit points and spell slots and ends temporary HP.
// Conditions stay, because the rules end each one in its own way.
export function longRest(sheet) {
  const next = { ...sheet, hp: { ...sheet.hp, current: sheet.hp.max, temp: 0 } }
  if (sheet.spellcasting?.slots) {
    next.spellcasting = { ...sheet.spellcasting,
      slots: Object.fromEntries(Object.entries(sheet.spellcasting.slots).map(([key, slot]) => [key, { ...slot, used: 0 }])) }
  }
  return next
}

// ---- Import and export ----

export function exportEnvelope(sheet) {
  return { version: 1, app: 'spirit-of-the-realm', sheet }
}

// Accepts the app's own download ({ version, sheet }), a library entry
// ({ id, sheet }), or a bare sheet. Returns { sheet } or { error }.
export function parseImport(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return { error: 'The file is empty.' }
  if (raw.length > MAX_IMPORT_BYTES) return { error: 'The file is too large to be a character sheet.' }
  let data
  try { data = JSON.parse(raw) } catch { return { error: 'This is not a JSON file exported from the Companion.' } }
  if (!isObject(data)) return { error: 'This file does not contain a character sheet.' }
  if (data.version !== undefined && data.version !== 1) return { error: 'This file was made by a newer version of the app.' }
  return validateSheet(isObject(data.sheet) ? data.sheet : data)
}

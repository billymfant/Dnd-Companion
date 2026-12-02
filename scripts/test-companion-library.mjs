import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LIBRARY_KEY, addEntry, applyDamage, applyHealing, copyName, duplicateEntry, exportEnvelope, longRest, parseImport,
  readLibrary, removeEntry, setHitPoints, setNotes, setSlotsUsed, toggleCondition, updateEntry, validateSheet, writeLibrary,
} from '../src/pages/companion-library.js'
import { makePremade, premades } from '../src/data/companion-premades.js'
import { restoreDraft, hasClassChoices } from '../src/realm/buildContext.js'
import { CLASSES } from '../src/data/srd/classes.js'
import { BACKGROUNDS_2024, SPECIES_2024, buildStarterSheet, starterHero, validateHero } from '../src/realm/model.js'

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return { getItem: (key) => data.has(key) ? data.get(key) : null, setItem: (key, value) => { data.set(key, String(value)) }, data }
}
const wizard = () => makePremade(premades.find(({ id }) => id === 'wizard-1'))
const fighter = () => makePremade(premades.find(({ id }) => id === 'fighter-1'))

test('the storage key is the published contract', () => {
  assert.equal(LIBRARY_KEY, 'dnd-companion:local-characters:v1')
})

test('a library round-trips through storage in the documented shape', () => {
  const storage = memoryStorage()
  assert.deepEqual(readLibrary(storage), [])
  const { entries, entry } = addEntry([], wizard(), new Date('2026-12-02T10:00:00Z'))
  writeLibrary(entries, storage)
  const raw = JSON.parse(storage.data.get(LIBRARY_KEY))
  assert.equal(raw.length, 1)
  assert.deepEqual(Object.keys(raw[0]).sort(), ['createdAt', 'id', 'sheet', 'updatedAt'])
  assert.equal(typeof raw[0].id, 'string')
  assert.equal(raw[0].sheet.identity.name, 'Elia Quill')
  assert.equal(raw[0].sheet.class, 'Wizard')
  assert.equal(raw[0].sheet.level, 1)
  assert.deepEqual(raw[0].sheet.hp, { max: 8, current: 8, temp: 0 })
  assert.equal(typeof raw[0].sheet.ac, 'number')
  assert.deepEqual(readLibrary(storage), JSON.parse(JSON.stringify([entry])))
})

test('old entries without timestamps and damaged entries are handled', () => {
  const legacy = { id: 'abc', sheet: fighter() }
  const storage = memoryStorage({ [LIBRARY_KEY]: JSON.stringify([legacy, { id: 5, sheet: fighter() }, { id: 'x' }, null, { id: 'y', sheet: { identity: {} } }]) })
  const entries = readLibrary(storage)
  assert.equal(entries.length, 1)
  assert.equal(entries[0].id, 'abc')
  assert.deepEqual(entries[0].sheet.conditions, [])
  assert.deepEqual(readLibrary(memoryStorage({ [LIBRARY_KEY]: '{broken' })), [])
  assert.deepEqual(readLibrary(memoryStorage({ [LIBRARY_KEY]: '"text"' })), [])
  assert.deepEqual(readLibrary({ getItem() { throw new Error('blocked') } }), [])
})

test('validateSheet rejects sheets a table could not use', () => {
  const sheet = fighter()
  assert.match(validateSheet(null).error, /character sheet/)
  assert.match(validateSheet({ ...sheet, identity: { name: '  ' } }).error, /name/)
  assert.match(validateSheet({ ...sheet, level: 21 }).error, /level/)
  assert.match(validateSheet({ ...sheet, hp: { max: 0 } }).error, /hit points/)
  assert.match(validateSheet({ ...sheet, hp: undefined }).error, /hit points/)
  assert.match(validateSheet({ ...sheet, ac: 'high' }).error, /Armor Class/)
  assert.match(validateSheet({ ...sheet, abilities: { scores: { ...sheet.abilities.scores, wisdom: 45 } } }).error, /wisdom/)
  assert.match(validateSheet({ ...wizard(), spellcasting: { slots: { 1: { total: 99 } } } }).error, /spell slot/)
})

test('validateSheet repairs what it safely can', () => {
  const sheet = fighter()
  const { sheet: clean } = validateSheet({ ...sheet,
    hp: { max: 11, current: 400, temp: -3 }, conditions: ['Prone', 'Prone', 7], notes: 5, inventory: [{ name: 'Rope' }, 'junk'],
    identity: { ...sheet.identity, name: `  ${'N'.repeat(80)}`, avatarUrl: 'javascript:alert(1)' } })
  assert.deepEqual(clean.hp, { max: 11, current: 11, temp: 0 })
  assert.deepEqual(clean.conditions, ['Prone'])
  assert.equal(clean.notes, '')
  assert.deepEqual(clean.inventory, [{ name: 'Rope', id: 'item-0' }])
  assert.ok(clean.identity.name.length <= 60)
  assert.equal(clean.identity.avatarUrl, undefined)
  assert.equal(validateSheet({ ruleset: 'story', level: 1, identity: { name: 'Story hero' } }).error, undefined)
})

test('import accepts the export format, a library entry and a bare sheet', () => {
  const sheet = wizard()
  const exported = JSON.stringify(exportEnvelope(sheet))
  assert.equal(parseImport(exported).sheet.identity.name, 'Elia Quill')
  assert.equal(parseImport(JSON.stringify({ version: 1, sheet })).sheet.spellcasting.dc, sheet.spellcasting.dc)
  assert.equal(parseImport(JSON.stringify({ id: 'abc', sheet })).sheet.class, 'Wizard')
  assert.equal(parseImport(JSON.stringify(sheet)).sheet.level, 1)
})

test('import refuses anything else with a clear message', () => {
  assert.match(parseImport('').error, /empty/)
  assert.match(parseImport('hello').error, /not a JSON file/)
  assert.match(parseImport('[1,2]').error, /character sheet/)
  assert.match(parseImport('{"version":2,"sheet":{}}').error, /newer version/)
  assert.match(parseImport('{"sheet":{"identity":{"name":"A"},"level":1}}').error, /hit points/)
  assert.match(parseImport(`{"pad":"${'x'.repeat(700_000)}"}`).error, /too large/)
  assert.match(parseImport(undefined).error, /empty/)
})

test('duplicate makes an independent, renamed copy next to the original', () => {
  const first = addEntry([], fighter()).entries
  const { entries, entry } = duplicateEntry(first, first[0].id)
  assert.equal(entries.length, 2)
  assert.equal(entries[1], entry)
  assert.notEqual(entry.id, first[0].id)
  assert.equal(entry.sheet.identity.name, 'Mira Ironvale (copy)')
  entry.sheet.hp.current = 1
  entry.sheet.inventory[0].name = 'Changed'
  assert.equal(entries[0].sheet.hp.current, 11)
  assert.notEqual(entries[0].sheet.inventory[0].name, 'Changed')
  const again = duplicateEntry(entries, entry.id)
  assert.equal(again.entry.sheet.identity.name, 'Mira Ironvale (copy 2)')
  assert.equal(duplicateEntry(entries, 'missing').entry, null)
  assert.equal(copyName('A', ['A (copy)', 'A (copy 2)']), 'A (copy 3)')
})

test('delete removes only the chosen character', () => {
  let { entries } = addEntry([], fighter())
  entries = addEntry(entries, wizard()).entries
  const kept = removeEntry(entries, entries[0].id)
  assert.equal(kept.length, 1)
  assert.equal(kept[0].sheet.identity.name, 'Mira Ironvale')
  assert.equal(removeEntry(entries, 'missing').length, 2)
})

test('hit points follow the rules for damage, healing and temporary HP', () => {
  let sheet = setHitPoints(fighter(), { temp: 5 })
  sheet = applyDamage(sheet, 3)
  assert.deepEqual(sheet.hp, { max: 11, current: 11, temp: 2 })
  sheet = applyDamage(sheet, 6)
  assert.deepEqual(sheet.hp, { max: 11, current: 7, temp: 0 })
  sheet = applyHealing(sheet, 100)
  assert.equal(sheet.hp.current, 11)
  assert.equal(sheet.hp.temp, 0, 'healing does not restore temporary HP')
  assert.equal(applyDamage(sheet, 999).hp.current, 0)
  assert.equal(applyDamage(sheet, -5).hp.current, 11)
  assert.equal(setHitPoints(sheet, { current: 50 }).hp.current, 11)
  assert.equal(setHitPoints(sheet, { current: -2 }).hp.current, 0)
  assert.equal(setHitPoints(sheet, { current: 'abc' }).hp.current, 11)
})

test('conditions, spell slots, notes and a long rest', () => {
  let sheet = wizard()
  sheet = toggleCondition(sheet, 'Prone')
  sheet = toggleCondition(sheet, 'Poisoned')
  sheet = toggleCondition(sheet, 'Prone')
  assert.deepEqual(sheet.conditions, ['Poisoned'])
  sheet = setSlotsUsed(sheet, '1', 1)
  assert.equal(sheet.spellcasting.slots[1].used, 1)
  assert.equal(setSlotsUsed(sheet, '1', 9).spellcasting.slots[1].used, 2)
  assert.equal(setSlotsUsed(sheet, '1', -1).spellcasting.slots[1].used, 0)
  assert.equal(setSlotsUsed(sheet, '7', 1), sheet)
  assert.equal(setSlotsUsed(fighter(), '1', 1).spellcasting, null)
  sheet = setNotes(sheet, 'x'.repeat(6000))
  assert.equal(sheet.notes.length, 5000)
  sheet = applyDamage(setHitPoints(sheet, { temp: 4 }), 6)
  const rested = longRest(sheet)
  assert.deepEqual(rested.hp, { max: 8, current: 8, temp: 0 })
  assert.equal(rested.spellcasting.slots[1].used, 0)
  assert.deepEqual(rested.conditions, ['Poisoned'])
})

test('updateEntry changes one character and leaves the others alone', () => {
  let { entries } = addEntry([], fighter(), new Date('2026-01-01T00:00:00Z'))
  entries = addEntry(entries, fighter(), new Date('2026-01-01T00:00:00Z')).entries
  const next = updateEntry(entries, entries[0].id, (sheet) => applyDamage(sheet, 4), new Date('2026-06-01T00:00:00Z'))
  assert.equal(next[0].sheet.hp.current, 7)
  assert.equal(next[0].updatedAt, '2026-06-01T00:00:00.000Z')
  assert.equal(next[1], entries[1])
  assert.equal(entries[0].sheet.hp.current, 11)
})

const rules = { classes: CLASSES, species: SPECIES_2024, backgrounds: BACKGROUNDS_2024, starter: starterHero }

test('a stale builder draft with an unknown class or background is repaired', () => {
  const defaults = starterHero('fighter', '')
  const stale = { ...starterHero('wizard', 'Old'), classKey: 'artificer', background: 'Hermit', species: 'Aasimar', boost2: 'luck', classSkills: ['arcana'], spells: ['Shield'] }
  const draft = restoreDraft(defaults, stale, rules)
  assert.equal(draft.name, 'Old')
  assert.equal(draft.classKey, 'fighter')
  assert.equal(draft.background, 'Soldier')
  assert.equal(draft.species, 'Human')
  assert.deepEqual(draft.classSkills, [])
  assert.deepEqual(draft.spells, [])
  assert.equal(validateHero(draft, '5e-2024'), '')
  assert.doesNotThrow(() => buildStarterSheet(draft, '5e-2024'))
})

test('a good draft is kept and junk falls back to the defaults', () => {
  const defaults = starterHero('fighter', '')
  const good = { ...starterHero('cleric', 'Mara'), background: 'Acolyte', boost2: 'wisdom', boost1: 'charisma', classSkills: ['medicine', 'history'] }
  assert.deepEqual(restoreDraft(defaults, good, rules), { ...good, equippedItems: [] })
  assert.equal(restoreDraft(defaults, null, rules), defaults)
  assert.equal(restoreDraft(defaults, [1], rules), defaults)
  const broken = restoreDraft(defaults, { abilities: { strength: 99 }, classSkills: 'x', name: 4, abilityMethod: 'dice', customization: 'no' }, rules)
  assert.deepEqual(broken.abilities, defaults.abilities)
  assert.deepEqual(broken.classSkills, [])
  assert.equal(broken.name, '')
  assert.equal(broken.abilityMethod, 'standard')
  assert.equal(broken.customization, undefined)
})

test('changing class asks first only when choices would be lost', () => {
  const hero = starterHero('fighter', 'A')
  assert.equal(hasClassChoices(hero, starterHero('fighter').abilities), false)
  assert.equal(hasClassChoices({ ...hero, classSkills: ['athletics'] }, starterHero('fighter').abilities), true)
  assert.equal(hasClassChoices({ ...hero, equippedItems: ['shield'] }, starterHero('fighter').abilities), true)
  assert.equal(hasClassChoices({ ...hero, abilities: { ...hero.abilities, strength: 14, constitution: 15 } }, starterHero('fighter').abilities), true)
})

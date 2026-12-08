// Constellation planner data: every class, subclass and level must hold together.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CLASS_PATHS, classPath } from '../src/data/class-paths/index.js'
import { levelGains, levelStats, subclassKey } from '../src/data/class-paths/shape.js'
import { CLASSES } from '../src/data/srd/classes.js'
import { classPathProblems } from './lib/class-path-check.mjs'

const names = (path, level, subclass) => levelGains(path, level, subclass).map((gain) => gain.name)

test('all twelve classes are planned, four subclasses each', () => {
  assert.deepEqual(Object.keys(CLASS_PATHS).sort(), CLASSES.map(({ key }) => key).sort())
  for (const [key, path] of Object.entries(CLASS_PATHS)) {
    assert.equal(path.key, key)
    assert.equal(Object.keys(path.subclasses).length, 4, `${key} subclasses`)
  }
})

for (const path of Object.values(CLASS_PATHS)) {
  test(`${path.name} data is sound at every level`, () => assert.deepEqual(classPathProblems(path), []))
}

test('unknown classes are refused', () => {
  assert.equal(classPath('warlock').name, 'Warlock')
  assert.equal(classPath('constructor'), null)
  assert.equal(classPath(undefined), null)
})

test('Warlock numbers follow the 2024 table', () => {
  const stats = (level) => Object.fromEntries(levelStats(CLASS_PATHS.warlock, level).map(({ label, value }) => [label, value]))
  assert.deepEqual(stats(1), { Proficiency: '+2', Invocations: 1, Cantrips: 2, 'Prepared spells': 2, 'Pact slots': 1, 'Pact slot tier': 1 })
  assert.deepEqual(stats(5), { Proficiency: '+3', Invocations: 5, Cantrips: 3, 'Prepared spells': 6, 'Pact slots': 2, 'Pact slot tier': 3 })
  assert.deepEqual(stats(11), { Proficiency: '+4', Invocations: 7, Cantrips: 4, 'Prepared spells': 11, 'Pact slots': 3, 'Pact slot tier': 5 })
  assert.deepEqual(stats(99), { Proficiency: '+6', Invocations: 10, Cantrips: 4, 'Prepared spells': 15, 'Pact slots': 4, 'Pact slot tier': 5 })
})

test('gains list class features, the subclass, then numbers that changed', () => {
  const { warlock } = CLASS_PATHS
  assert.deepEqual(names(warlock, 1), ['Pact Magic', 'Eldritch Invocations'])
  assert.deepEqual(names(warlock, 2), ['Magical Cunning', 'Invocations', 'Prepared spells', 'Pact slots'])
  assert.deepEqual(names(warlock, 3), ['Warlock subclass', 'Prepared spells', 'Pact slot tier'])
  assert.deepEqual(names(warlock, 3, 'fiend'), ['Dark One’s Blessing', 'Fiend Spells', 'Prepared spells', 'Pact slot tier'])
  assert.deepEqual(names(warlock, 6), ['Your patron', 'Prepared spells'])
  assert.deepEqual(names(warlock, 18), ['Invocations'])
  assert.deepEqual(names(warlock, 20), ['Eldritch Master'])
  assert.deepEqual(levelGains(warlock, 11).at(-1), { name: 'Pact slots', text: 'Now 3, up from 2.' })
  assert.deepEqual(levelGains(warlock, 6, 'fiend')[0], { name: 'Dark One’s Own Luck', text: 'Add a d10 to an ability check or saving throw.', subclass: true })
})

test('a number that starts late says so without an "up from"', () => {
  const path = { ...CLASS_PATHS.warlock, features: {}, tracks: [{ label: 'Rages', values: [null, 2, ...Array(18).fill(3)] }] }
  assert.deepEqual(levelStats(path, 1), [{ label: 'Proficiency', value: '+2' }])
  assert.deepEqual(levelGains(path, 2), [{ name: 'Rages', text: 'Now 2.' }])
  assert.deepEqual(levelGains(path, 4), [])
})

test('subclass names saved on a sheet resolve to planner keys', () => {
  const { warlock, wizard, monk, sorcerer, paladin, cleric } = CLASS_PATHS
  assert.equal(subclassKey(warlock, 'fiend'), 'fiend')
  assert.equal(subclassKey(warlock, 'The Fiend'), 'fiend')
  assert.equal(subclassKey(warlock, 'Great Old One Patron'), 'great-old-one')
  assert.equal(subclassKey(warlock, ' the archfey '), 'archfey')
  assert.equal(subclassKey(warlock, 'Hexblade'), null)
  assert.equal(subclassKey(warlock, 'constructor'), null)
  assert.equal(subclassKey(warlock, null), null)
  // Keys and names the 2014 character builder saves.
  assert.equal(subclassKey(wizard, 'evocation'), 'evoker')
  assert.equal(subclassKey(wizard, 'School of Abjuration'), 'abjurer')
  assert.equal(subclassKey(monk, 'open-hand'), 'open-hand')
  assert.equal(subclassKey(monk, 'Way of Shadow'), 'shadow')
  assert.equal(subclassKey(sorcerer, 'Draconic Bloodline'), 'draconic')
  assert.equal(subclassKey(paladin, 'Oath of the Ancients'), 'ancients')
  assert.equal(subclassKey(cleric, 'Life Domain'), 'life')
})

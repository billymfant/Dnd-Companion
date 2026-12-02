import test from 'node:test'
import assert from 'node:assert/strict'
import { CLASSES } from '../src/data/srd/classes.js'
import { checkPremade, makePremade, premades } from '../src/data/companion-premades.js'
import { armorClass } from '../src/realm/character.js'
import { validateSheet } from '../src/pages/companion-library.js'
import { abilityModifier, proficiencyBonus } from '../src/lib/dnd.js'

test('there are exactly two premades for each of the twelve classes', () => {
  assert.equal(CLASSES.length, 12)
  assert.equal(premades.length, 24)
  for (const { key } of CLASSES) {
    assert.deepEqual(premades.filter((premade) => premade.classKey === key).map(({ id }) => id), [`${key}-1`, `${key}-2`])
  }
  assert.equal(new Set(premades.map(({ name }) => name)).size, 24)
})

for (const premade of premades) {
  test(`${premade.id} (${premade.name}) is consistent with the rules engine`, () => {
    const sheet = makePremade(premade)
    assert.deepEqual(checkPremade(premade, sheet), [])

    // Independent re-derivation with the shared helpers in src/lib/dnd.js.
    const klass = CLASSES.find(({ key }) => key === premade.classKey)
    const mod = (ability) => abilityModifier(sheet.abilities.scores[ability])
    const proficiency = proficiencyBonus(sheet.level)
    assert.equal(proficiency, 2)
    assert.equal(sheet.hp.max, klass.hitDie + mod('constitution'))
    assert.equal(sheet.ac, armorClass(sheet))
    assert.equal(sheet.quickAttack.bonus, mod(sheet.quickAttack.ability) + proficiency + (premade.archery ? 2 : 0))
    if (sheet.spellcasting) {
      assert.equal(sheet.spellcasting.dc, 8 + proficiency + mod(klass.spellcastingAbility))
      assert.equal(sheet.spellcasting.attack, proficiency + mod(klass.spellcastingAbility))
    }

    // Guidance a new player needs is present.
    assert.ok(premade.concept && premade.hook && premade.turn.length > 40)
    assert.equal(sheet.quickTurn, premade.turn)
    assert.ok(sheet.quickResources.length >= 1)
    assert.equal(sheet.identity.backstory, premade.hook)
    for (const feature of sheet.features) assert.ok(feature.desc && !/the Spirit/.test(feature.desc), `${feature.name} is explained`)

    // The sheet can be stored in the library unchanged.
    const stored = validateSheet(sheet)
    assert.equal(stored.error, undefined)
    assert.deepEqual(stored.sheet.hp, sheet.hp)
    assert.equal(stored.sheet.ac, sheet.ac)
  })
}

test('two copies of one premade are independent', () => {
  const first = makePremade(premades[0])
  const second = makePremade(premades[0])
  first.hp.current = 1
  first.inventory[0].equipped = false
  first.features.push({ name: 'x' })
  assert.equal(second.hp.current, second.hp.max)
  assert.equal(second.inventory[0].equipped, true)
  assert.notEqual(first.features.length, second.features.length)
})

test('the two builds of a class differ in background and typical turn', () => {
  for (const { key } of CLASSES) {
    const [a, b] = premades.filter((premade) => premade.classKey === key)
    assert.notEqual(a.background, b.background, key)
    assert.notEqual(a.turn, b.turn, key)
  }
})

test('checkPremade catches a wrong number', () => {
  const sheet = makePremade(premades[0])
  sheet.hp.max += 1
  sheet.ac += 1
  const problems = checkPremade(premades[0], sheet)
  assert.ok(problems.some((line) => line.includes('max HP')))
  assert.ok(problems.some((line) => line.includes('AC')))
})

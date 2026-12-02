import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SHEET_PARTS, TURN_RESOURCES, academyLessons, academySources, academyTracks, academyUnits,
  gradeLesson, parseProgress, resolveD20, successChance, trackProgress,
} from '../src/data/academy.js'
import { makePremade, premades } from '../src/data/companion-premades.js'

test('there is a player path and a Dungeon Master path', () => {
  assert.deepEqual(academyTracks.map(({ id }) => id), ['player', 'dm'])
  assert.equal(academyUnits.flatMap(({ lessons }) => lessons).length, academyLessons.length)
  for (const track of academyTracks) {
    assert.ok(track.next.to.startsWith('/'), `${track.id} has a next step`)
    assert.ok(track.units.length > 0)
  }
  const dm = academyTracks[1].units.flatMap(({ lessons }) => lessons).map(({ id }) => id)
  for (const id of ['dm', 'dm-session-zero', 'dm-checks', 'dm-combat', 'dm-improv', 'dm-pacing', 'dm-mistakes']) assert.ok(dm.includes(id), id)
})

test('the player path runs dice, then checks, then the sheet, then a combat turn', () => {
  const order = academyTracks[0].units.flatMap(({ lessons }) => lessons).map(({ id }) => id)
  const at = (id) => order.indexOf(id)
  assert.ok(at('dice') >= 0 && at('dice') < at('advantage'))
  assert.ok(at('advantage') < at('sheet'))
  assert.ok(at('sheet') < at('turns'))
  assert.ok(at('turns') < at('attacks'))
})

test('every lesson is complete and short', () => {
  const ids = new Set()
  for (const lesson of academyLessons) {
    assert.match(lesson.id, /^[a-z][a-z0-9-]*$/)
    assert.ok(!ids.has(lesson.id), `duplicate id ${lesson.id}`)
    ids.add(lesson.id)
    assert.ok(lesson.title && lesson.objective && lesson.example, lesson.id)
    assert.ok(academySources[lesson.source], `${lesson.id} source`)
    assert.ok(lesson.minutes >= 3 && lesson.minutes <= 10, `${lesson.id} minutes`)
    assert.ok(lesson.teach.length >= 3 && lesson.teach.length <= 4, `${lesson.id} sections`)
    for (const [title, body] of lesson.teach) {
      assert.ok(title && body.length > 60 && body.length < 520, `${lesson.id} / ${title} length ${body.length}`)
    }
    assert.ok(lesson.questions.length >= 2, `${lesson.id} questions`)
    for (const [prompt, choices, correct, explanation] of lesson.questions) {
      assert.ok(prompt.length > 10 && explanation.length > 10, `${lesson.id} question text`)
      assert.ok(choices.length >= 2 && new Set(choices).size === choices.length, `${lesson.id} choices`)
      assert.ok(Number.isInteger(correct) && correct >= 0 && correct < choices.length, `${lesson.id} answer index`)
    }
    assert.equal(new Set(lesson.questions.map(([prompt]) => prompt)).size, lesson.questions.length)
  }
})

test('grading needs every answer right', () => {
  const lesson = academyLessons[0]
  const right = Object.fromEntries(lesson.questions.map(([, , correct], index) => [index, correct]))
  assert.ok(gradeLesson(lesson, right).every(Boolean))
  assert.equal(gradeLesson(lesson, { ...right, 0: (right[0] + 1) % 3 })[0], false)
  assert.ok(gradeLesson(lesson, {}).every((result) => result === false))
})

test('activities are well formed', () => {
  const kinds = new Set()
  for (const { id, activity } of academyLessons.filter((lesson) => lesson.activity)) {
    kinds.add(activity.type)
    if (activity.type === 'roll') assert.ok(['check', 'advantage', 'attack'].includes(activity.kind), id)
    if (activity.type === 'sheet') {
      assert.ok(premades.some((premade) => premade.id === activity.premade), id)
      for (const [question, part, explanation] of activity.prompts) {
        assert.ok(question && explanation && SHEET_PARTS.includes(part), `${id}: ${part}`)
      }
    }
    if (activity.type === 'walk') {
      assert.ok(activity.title && activity.intro && activity.steps.length >= 5, id)
      for (const step of activity.steps) {
        assert.ok(step.title && step.text, `${id}: ${step.title}`)
        assert.ok(Boolean(step.choices) !== Boolean(step.roll), `${id}: ${step.title} needs choices or a roll`)
        if (step.uses) assert.ok(TURN_RESOURCES.includes(step.uses))
        if (step.choices) {
          assert.equal(step.choices.filter(([, best]) => best).length, 1, `${id}: ${step.title} has one best choice`)
          for (const [label, , feedback] of step.choices) assert.ok(label && feedback)
        }
        if (step.roll) {
          const { count, sides, bonus, target, success, failure, done, label } = step.roll
          assert.ok(label && count >= 1 && [4, 6, 8, 10, 12, 20].includes(sides) && Number.isInteger(bonus))
          if (target === undefined) assert.ok(done)
          else assert.ok(success && failure && step.roll.targetLabel)
        }
      }
    }
  }
  assert.deepEqual([...kinds].sort(), ['odds', 'roll', 'sheet', 'walk'])
})

test('the combat walk-through uses the numbers on the premade Fighter sheet', () => {
  const walk = academyLessons.find(({ id }) => id === 'turns').activity
  const sheet = makePremade(premades.find(({ id }) => id === walk.premade))
  const attack = walk.steps.find((step) => step.roll?.sides === 20).roll
  const damage = walk.steps.find((step) => step.roll?.sides === 8).roll
  assert.equal(attack.bonus, sheet.quickAttack.bonus)
  assert.equal(damage.bonus, sheet.quickAttack.modifier)
  assert.match(sheet.quickAttack.damage, /^1d8 /)
  assert.equal(sheet.hp.max, 11)
  assert.equal(sheet.speed, 30)
  assert.match(walk.intro, /11 hit points/)
  const dmWalk = academyLessons.find(({ id }) => id === 'dm-combat').activity
  assert.match(dmWalk.intro, new RegExp(`Armor Class ${sheet.ac}`))
})

test('saved progress is cleaned and counted per track', () => {
  assert.deepEqual(parseProgress('not json'), [])
  assert.deepEqual(parseProgress('{"a":1}'), [])
  assert.deepEqual(parseProgress(JSON.stringify(['dice', 'dice', 'gone', 7, 'dm'])), ['dice', 'dm'])
  const [player, dm] = academyTracks
  assert.deepEqual(trackProgress(player, []), { done: 0, total: 13, next: player.units[0].lessons[0] })
  assert.equal(trackProgress(player, ['table']).next.id, 'dice')
  assert.equal(trackProgress(dm, ['dm', 'dice']).done, 1)
  const all = academyLessons.map(({ id }) => id)
  assert.equal(trackProgress(dm, all).next, null)
})

test('d20 rolls resolve by the rules', () => {
  assert.equal(resolveD20({ rolls: [10], modifier: 5, target: 15 }).success, true, 'meeting the DC succeeds')
  assert.equal(resolveD20({ rolls: [9], modifier: 5, target: 15 }).success, false)
  assert.equal(resolveD20({ rolls: [4, 17], mode: 'advantage', modifier: 0, target: 15 }).kept, 17)
  assert.equal(resolveD20({ rolls: [4, 17], mode: 'disadvantage', modifier: 0, target: 15 }).kept, 4)
  assert.equal(resolveD20({ rolls: [20], modifier: 0, target: 30, attack: true }).success, true, 'natural 20 attack hits')
  assert.equal(resolveD20({ rolls: [1], modifier: 20, target: 5, attack: true }).success, false, 'natural 1 attack misses')
  assert.equal(resolveD20({ rolls: [20], modifier: 0, target: 30 }).success, false, 'a check has no automatic success')
  assert.equal(resolveD20({ rolls: [1], modifier: 20, target: 5 }).success, true, 'a check has no automatic failure')
})

test('success odds match a twenty-sided die', () => {
  assert.equal(successChance(5, 15), 0.55)
  assert.equal(successChance(0, 10), 0.55)
  assert.equal(successChance(0, 21), 0)
  assert.equal(successChance(4, 5), 1)
  assert.ok(Math.abs(successChance(5, 15, 'advantage') - 0.7975) < 1e-9)
  assert.ok(Math.abs(successChance(5, 15, 'disadvantage') - 0.3025) < 1e-9)
})

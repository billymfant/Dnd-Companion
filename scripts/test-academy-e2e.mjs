// Browser walk-through of the Academy.
// Needs the dev server: `npm run dev`, then `node scripts/test-academy-e2e.mjs`.
// Optional: BASE_URL=http://localhost:5173 SHOTS=<folder for screenshots>.
import assert from 'node:assert/strict'
import path from 'node:path'
import { chromium } from 'playwright'
import { academyLessons, academyTracks } from '../src/data/academy.js'

const base = process.env.BASE_URL || 'http://localhost:5173'
const shots = process.env.SHOTS
const KEY = 'dnd-companion:academy-course:v2'
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('dialog', (dialog) => { errors.push(`unexpected browser dialog: ${dialog.message()}`); dialog.dismiss() })

const step = (text) => console.log(`- ${text}`)
const shot = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true }) }
const stored = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), KEY)
const lesson = (id) => academyLessons.find((entry) => entry.id === id)
const article = page.getByRole('article')

async function answerQuiz(id, { wrongFirst = false } = {}) {
  const { questions } = lesson(id)
  const quiz = page.getByRole('region', { name: 'Check your understanding' })
  for (const [index, [prompt, choices, correct]] of questions.entries()) {
    const pick = wrongFirst && index === 0 ? (correct + 1) % choices.length : correct
    await quiz.getByRole('group', { name: new RegExp(`^${index + 1}\\. `) }).filter({ hasText: prompt }).getByLabel(choices[pick], { exact: true }).check()
  }
  await quiz.getByRole('button', { name: 'Check answers' }).click()
  return quiz
}

try {
  await page.goto(`${base}/academy`)
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  step('opens on the first lesson with both paths visible')
  await page.getByRole('heading', { level: 1, name: 'Academy' }).waitFor()
  await article.getByRole('heading', { level: 2, name: lesson('table').title }).waitFor()
  for (const track of academyTracks) await page.getByRole('heading', { level: 2, name: track.title }).first().waitFor()
  await page.getByText('0 of 13 lessons done').waitFor()
  await page.getByText('0 of 7 lessons done').waitFor()
  await shot('academy-start')

  step('checking with a missing answer says what is missing')
  const emptyQuiz = page.getByRole('region', { name: 'Check your understanding' })
  await emptyQuiz.getByRole('button', { name: 'Check answers' }).click()
  await emptyQuiz.getByRole('status').filter({ hasText: 'Answer all 2 questions first' }).waitFor()

  step('a wrong answer does not pass; the right answers do')
  let quiz = await answerQuiz('table', { wrongFirst: true })
  await quiz.getByRole('status').filter({ hasText: '1 of 2 correct' }).waitFor()
  assert.deepEqual(await stored(), [])
  quiz = await answerQuiz('table')
  await quiz.getByRole('status').filter({ hasText: 'All correct. Lesson done.' }).waitFor()
  assert.deepEqual(await stored(), ['table'])
  await page.getByText('1 of 13 lessons done').waitFor()

  step('next lesson: roll a d20 against a DC, with the result announced')
  await article.getByRole('button', { name: /^Next: / }).click()
  await article.getByRole('heading', { level: 2, name: lesson('dice').title }).waitFor()
  assert.match(page.url(), /lesson=dice/)
  const lab = page.getByRole('region', { name: 'Try it: roll a check' })
  await lab.getByLabel('Ability modifier').selectOption('3')
  await lab.getByLabel('Difficulty Class').selectOption('10')
  await lab.getByText('d20 +5 against DC 10. You need the die to show 5 or higher.').waitFor()
  await lab.getByRole('button', { name: 'Roll the d20' }).click()
  const result = await lab.getByRole('status').innerText()
  const [, die, total, outcome] = result.match(/You rolled (\d+)\. \d+ \+5 = (\d+) against DC 10: (success|failure)/)
  assert.equal(Number(total), Number(die) + 5)
  assert.equal(outcome, Number(total) >= 10 ? 'success' : 'failure')
  await shot('academy-dice-lab')

  step('progress and the open lesson survive a reload')
  await page.reload()
  await article.getByRole('heading', { level: 2, name: lesson('dice').title }).waitFor()
  await page.getByText('1 of 13 lessons done').waitFor()
  await page.getByRole('navigation', { name: 'All lessons' }).getByRole('button', { name: `${lesson('table').title} (done)` }).waitFor()

  step('find numbers on a character sheet')
  await page.getByRole('navigation', { name: 'All lessons' }).getByRole('button', { name: new RegExp(lesson('sheet').title) }).click()
  const finder = page.getByRole('region', { name: 'Try it: find the number on the sheet' })
  const sheet = finder.getByRole('group', { name: /sheet$/ })
  await sheet.getByRole('button', { name: /Speed/ }).click()
  await finder.getByRole('status').filter({ hasText: 'Not Speed' }).waitFor()
  const partLabels = { ac: /Armor Class/, attack: /attack/, hp: /Hit points/, perception: /Perception/, initiative: /Initiative/, speed: /Speed/ }
  for (const [, part] of lesson('sheet').activity.prompts) {
    await sheet.getByRole('button', { name: partLabels[part] }).click()
    await finder.getByRole('status').filter({ hasText: 'Correct' }).waitFor()
    await finder.getByRole('button', { name: /Next question|Finish/ }).click()
  }
  await finder.getByText('You found all 6.').waitFor()
  await shot('academy-sheet-finder')

  step('walk one combat turn')
  await page.getByRole('navigation', { name: 'All lessons' }).getByRole('button', { name: new RegExp(lesson('turns').title) }).click()
  const walk = page.getByRole('region', { name: /Try it: Walk one turn/ })
  const steps = lesson('turns').activity.steps
  for (const [index, entry] of steps.entries()) {
    await walk.getByRole('heading', { level: 4, name: `Step ${index + 1} of ${steps.length}: ${entry.title}` }).waitFor()
    if (entry.choices) {
      const wrong = entry.choices.find(([, best]) => !best)
      await walk.getByRole('button', { name: wrong[0], exact: true }).click()
      await walk.getByText('Think again.').waitFor()
      assert.equal(await walk.getByRole('button', { name: /^(Continue|Finish)$/ }).count(), 0, 'a weak choice does not advance')
      await walk.getByRole('button', { name: entry.choices.find(([, best]) => best)[0], exact: true }).click()
      await walk.getByText('Good choice.').waitFor()
    } else {
      await walk.getByRole('button', { name: entry.roll.label }).click()
      await walk.getByText(/You rolled \d+/).waitFor()
    }
    if (index === 3) await shot('academy-turn-walk')
    await walk.getByRole('button', { name: /^(Continue|Finish)$/ }).click()
  }
  await walk.getByRole('heading', { level: 4, name: 'Walk-through complete' }).waitFor()
  for (const resource of ['Movement', 'Action', 'Bonus Action', 'Reaction']) {
    await walk.getByRole('listitem').filter({ hasText: new RegExp(`^\\W*${resource}: used`) }).waitFor()
  }

  step('the Dungeon Master path has its own lessons and a DC odds tool')
  await page.getByRole('button', { name: /^Start For the Dungeon Master/ }).click()
  await article.getByRole('heading', { level: 2, name: lesson('dm').title }).waitFor()
  await page.getByRole('navigation', { name: 'All lessons' }).getByRole('button', { name: new RegExp(lesson('dm-checks').title) }).click()
  const odds = page.getByRole('region', { name: 'Try it: how hard is this DC?' })
  await odds.getByLabel('Character’s modifier').selectOption('5')
  await odds.getByLabel('Difficulty Class').selectOption('15')
  assert.match(await odds.getByRole('definition').first().innerText(), /55%/)
  await odds.getByLabel('Difficulty Class').selectOption('30')
  await odds.getByText('This character cannot succeed.').waitFor()
  await shot('academy-dm-checks')
  quiz = await answerQuiz('dm-checks')
  await quiz.getByRole('status').filter({ hasText: 'All correct. Lesson done.' }).waitFor()
  await page.getByText('1 of 7 lessons done').waitFor()

  step('finishing the player path points to making a character')
  await page.evaluate(([key, ids]) => localStorage.setItem(key, JSON.stringify(ids)), [KEY,
    academyTracks[0].units.flatMap((unit) => unit.lessons).map(({ id }) => id).filter((id) => id !== 'capstone')])
  await page.goto(`${base}/academy`)
  await article.getByRole('heading', { level: 2, name: lesson('capstone').title }).waitFor()
  quiz = await answerQuiz('capstone')
  await quiz.getByRole('status').filter({ hasText: 'All correct. Lesson done.' }).waitFor()
  await page.getByRole('heading', { name: 'Learn to play: complete' }).waitFor()
  await shot('academy-complete')
  await page.getByRole('link', { name: 'Pick a ready-made character' }).click()
  await page.waitForURL(/\/companion\/premades$/)
  await page.goBack()

  step('progress can be reset with an inline confirm')
  const outline = page.getByRole('navigation', { name: 'All lessons' })
  await outline.getByRole('button', { name: 'Reset progress' }).click()
  await outline.getByRole('group', { name: 'Reset progress?' }).getByRole('button', { name: 'Cancel' }).click()
  assert.equal((await stored()).length, 13)
  await outline.getByRole('button', { name: 'Reset progress' }).click()
  await outline.getByRole('group', { name: 'Reset progress?' }).getByRole('button', { name: 'Yes, reset' }).click()
  await page.getByText('0 of 13 lessons done').waitFor()
  assert.deepEqual(await stored(), [])

  step('keyboard only: answer a question and check it')
  await page.goto(`${base}/academy?lesson=dice`)
  const firstRadio = page.getByRole('region', { name: 'Check your understanding' }).getByRole('radio').first()
  await firstRadio.focus()
  await page.keyboard.press('Space')
  assert.ok(await firstRadio.isChecked())

  step('360px phone: lesson list collapses, no sideways scrolling, 44px targets')
  await page.setViewportSize({ width: 360, height: 760 })
  for (const id of ['table', 'dice', 'sheet', 'turns', 'attacks', 'dm-checks', 'dm-combat']) {
    await page.goto(`${base}/academy?lesson=${id}`)
    await article.getByRole('heading', { level: 2 }).waitFor()
    const [content, viewport] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    assert.ok(content <= viewport, `${id}: page is ${content}px wide in a ${viewport}px viewport`)
    const small = await page.locator('main button:visible, main select:visible, main a:visible').evaluateAll((nodes) => nodes
      .map((node) => [node.textContent.trim().slice(0, 40), Math.round(node.getBoundingClientRect().height)])
      .filter(([, height]) => height < 44))
    assert.deepEqual(small, [], `${id}: controls shorter than 44px`)
    if (['table', 'turns', 'dm-checks'].includes(id)) await shot(`academy-360-${id}`)
  }
  const toggle = page.getByRole('button', { name: 'Show all lessons' })
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(await page.getByRole('button', { name: 'Reset progress' }).isVisible(), false)
  await toggle.click()
  await page.getByRole('navigation', { name: 'All lessons' }).getByRole('button', { name: new RegExp(lesson('attacks').title) }).click()
  await article.getByRole('heading', { level: 2, name: lesson('attacks').title }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Show all lessons' }).getAttribute('aria-expanded'), 'false')

  assert.deepEqual(errors, [], 'no page errors')
  console.log('Academy walk-through passed.')
} catch (error) {
  if (shots) await page.screenshot({ path: path.join(shots, 'academy-FAILED.png'), fullPage: true }).catch(() => {})
  console.error(error)
  console.error('page errors:', errors)
  process.exitCode = 1
} finally {
  await browser.close()
}

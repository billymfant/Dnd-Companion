// Browser walk-through of the Companion character library.
// Needs the dev server: `npm run dev`, then `node scripts/test-companion-e2e.mjs`.
// Optional: BASE_URL=http://localhost:5173 SHOTS=<folder for screenshots>.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'

const base = process.env.BASE_URL || 'http://localhost:5173'
const shots = process.env.SHOTS
const KEY = 'dnd-companion:local-characters:v1'
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('dialog', (dialog) => { errors.push(`unexpected browser dialog: ${dialog.message()}`); dialog.dismiss() })

const step = (text) => console.log(`- ${text}`)
const shot = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true }) }
const stored = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), KEY)
const noSideScroll = async (label) => {
  const [content, viewport] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
  assert.ok(content <= viewport, `${label}: page is ${content}px wide in a ${viewport}px viewport`)
}

try {
  await page.goto(`${base}/companion`)
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  step('empty library explains what to do')
  await page.getByRole('heading', { name: 'No characters yet' }).waitFor()
  await shot('companion-empty')

  step('a stale draft with an unknown class does not crash the builder')
  await page.evaluate(() => localStorage.setItem('spirit-build-companion-new-local',
    JSON.stringify({ classKey: 'artificer', background: 'Hermit', species: 'Robot', abilities: { strength: 99 }, classSkills: 'x' })))
  await page.getByRole('link', { name: 'Create a character' }).click()
  await page.getByRole('heading', { name: 'Give your hero a beginning.' }).waitFor()

  step('Continue without a name says why')
  await page.getByRole('button', { name: /Continue/ }).click()
  await page.getByRole('alert').filter({ hasText: 'Give your character a name' }).waitFor()
  await page.getByLabel('Character name').fill('Walkthrough Wendy')
  await page.getByRole('button', { name: /Continue/ }).click()

  step('choose Fighter, pick skills, then try to switch class')
  await page.getByRole('radio', { name: /Fighter/ }).check()
  await page.getByRole('button', { name: /Continue/ }).click()
  await page.getByRole('heading', { name: 'Where did you come from?' }).waitFor()
  await page.getByRole('button', { name: /Continue/ }).click()
  await page.getByRole('heading', { name: 'Build your strengths.' }).waitFor()
  await page.getByRole('button', { name: /Continue/ }).click()
  await page.getByRole('heading', { name: 'Choose your useful talents.' }).waitFor()
  await page.getByText('Choose 2 more class skills to continue.').waitFor()
  await page.getByRole('checkbox', { name: 'perception' }).check()
  await page.getByText('Choose 1 more class skill to continue.').waitFor()
  await page.getByRole('checkbox', { name: 'survival' }).check()
  await page.getByRole('navigation', { name: 'Character creation steps' }).getByRole('button', { name: /Class/ }).click()
  await page.getByRole('radio', { name: /Wizard/ }).click()
  const confirm = page.getByRole('group', { name: 'Switch to Wizard?' })
  await confirm.waitFor()
  await shot('companion-class-confirm')
  await confirm.getByRole('button', { name: 'Keep Fighter' }).click()
  assert.ok(await page.getByRole('radio', { name: /Fighter/ }).isChecked(), 'Fighter is still selected')
  for (const heading of ['Where did you come from?', 'Build your strengths.', 'Choose your useful talents.']) {
    await page.getByRole('button', { name: /Continue/ }).click()
    await page.getByRole('heading', { name: heading }).waitFor()
  }
  assert.ok(await page.getByRole('checkbox', { name: 'perception' }).isChecked(), 'skills survived keeping the class')
  await page.getByRole('button', { name: /Continue/ }).click()

  step('equip armor, review and save')
  await page.getByRole('heading', { name: 'Pack for the road.' }).waitFor()
  await page.getByRole('checkbox', { name: 'Equip Chain mail' }).check()
  await page.getByRole('checkbox', { name: 'Equip Shield' }).check()
  await page.getByRole('button', { name: /Continue/ }).click()
  await page.getByRole('heading', { name: 'Add your own character art.' }).waitFor()
  await page.getByRole('button', { name: /Continue/ }).click()
  await page.getByRole('heading', { name: 'Ready for your first chapter?' }).waitFor()
  await shot('companion-review')
  await page.getByRole('button', { name: /Save character/ }).click()
  await page.waitForURL(/\/companion\/character\/[\w-]+$/)
  await page.getByRole('heading', { level: 1, name: 'Walkthrough Wendy' }).waitFor()

  let library = await stored()
  assert.equal(library.length, 1)
  const wendy = library[0]
  assert.equal(wendy.sheet.identity.name, 'Walkthrough Wendy')
  assert.equal(wendy.sheet.class, 'Fighter')
  assert.equal(wendy.sheet.ac, 18, 'chain mail and shield')
  const maxHp = wendy.sheet.hp.max

  step('track damage, a condition and notes; they survive a reload')
  await page.getByLabel('Amount').fill('4')
  await page.getByRole('button', { name: 'Take damage' }).click()
  await page.getByRole('status').filter({ hasText: `Took 4 damage. ${maxHp - 4} of ${maxHp} hit points left.` }).waitFor()
  await page.getByLabel('Temporary HP').fill('3')
  await page.getByRole('checkbox', { name: 'Prone' }).check()
  await page.getByLabel('Notes').fill('Owes the ferryman 2 gold.')
  await shot('companion-sheet-tracker')
  await page.reload()
  await page.getByRole('heading', { level: 1, name: 'Walkthrough Wendy' }).waitFor()
  assert.equal(await page.getByLabel('Current HP').inputValue(), String(maxHp - 4))
  assert.equal(await page.getByLabel('Temporary HP').inputValue(), '3')
  assert.ok(await page.getByRole('checkbox', { name: 'Prone' }).isChecked())
  assert.equal(await page.getByLabel('Notes').inputValue(), 'Owes the ferryman 2 gold.')
  await page.getByRole('button', { name: 'Finish a Long Rest' }).click()
  await page.getByRole('button', { name: 'Yes, finish the rest' }).click()
  assert.equal(await page.getByLabel('Current HP').inputValue(), String(maxHp))

  step('joining a cloud campaign is not offered offline')
  assert.equal(await page.getByRole('link', { name: 'Join a campaign' }).count(), 0)
  await page.goto(`${base}/companion/character/${wendy.id}/join`)
  await page.waitForURL(new RegExp(`/companion/character/${wendy.id}$`))

  step('the character appears in the library; duplicate it')
  await page.getByRole('link', { name: /My Characters/ }).click()
  const list = page.getByRole('list', { name: 'Saved characters' })
  await list.getByRole('link', { name: 'Walkthrough Wendy', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Duplicate Walkthrough Wendy' }).click()
  await list.getByRole('link', { name: 'Walkthrough Wendy (copy)', exact: true }).waitFor()
  assert.equal(await list.getByRole('listitem').count(), 2)

  step('the copy is independent')
  await list.getByRole('link', { name: 'Walkthrough Wendy (copy)', exact: true }).click()
  await page.getByLabel('Amount').fill('2')
  await page.getByRole('button', { name: 'Take damage' }).click()
  library = await stored()
  assert.equal(library.find((entry) => entry.sheet.identity.name.endsWith('(copy)')).sheet.hp.current, maxHp - 2)
  assert.equal(library.find((entry) => entry.id === wendy.id).sheet.hp.current, maxHp)
  await page.getByRole('link', { name: /My Characters/ }).click()

  step('export a character, delete it with an inline confirm, import it again')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export Walkthrough Wendy (copy) as a file' }).click(),
  ])
  const file = path.join(os.tmpdir(), `companion-e2e-${Date.now()}.json`)
  await download.saveAs(file)
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).sheet.identity.name, 'Walkthrough Wendy (copy)')

  await page.getByRole('button', { name: 'Delete Walkthrough Wendy (copy)' }).click()
  const ask = page.getByRole('group', { name: 'Delete Walkthrough Wendy (copy)?' })
  await ask.getByRole('button', { name: 'Keep' }).click()
  assert.equal(await list.getByRole('listitem').count(), 2, 'Keep cancels the delete')
  await page.getByRole('button', { name: 'Delete Walkthrough Wendy (copy)' }).click()
  await shot('companion-delete-confirm')
  await ask.getByRole('button', { name: 'Yes, delete' }).click()
  await page.getByRole('status').filter({ hasText: 'Deleted Walkthrough Wendy (copy).' }).waitFor()
  assert.equal(await list.getByRole('listitem').count(), 1)

  await page.getByLabel('Character file to import').setInputFiles(file)
  await page.getByRole('status').filter({ hasText: 'Imported Walkthrough Wendy (copy).' }).waitFor()
  assert.equal(await list.getByRole('listitem').count(), 2)

  step('a file that is not a character is refused with a reason')
  const bad = path.join(os.tmpdir(), `companion-e2e-bad-${Date.now()}.json`)
  fs.writeFileSync(bad, '{"sheet":{"identity":{"name":"Broken"},"level":1}}')
  await page.getByLabel('Character file to import').setInputFiles(bad)
  await page.getByRole('alert').filter({ hasText: 'Import failed' }).waitFor()
  assert.equal(await list.getByRole('listitem').count(), 2)
  fs.rmSync(file); fs.rmSync(bad)
  await shot('companion-library')

  step('add a premade wizard and spend a spell slot')
  await page.getByRole('link', { name: 'Choose a premade' }).click()
  await page.getByRole('heading', { name: 'Premade characters' }).waitFor()
  assert.equal(await page.getByRole('link', { name: /^View / }).count(), 24)
  await shot('companion-premades')
  await page.getByRole('link', { name: 'View Elia Quill' }).click()
  await shot('companion-premade-sheet')
  await page.getByRole('button', { name: 'Add to My Characters' }).click()
  await page.waitForURL(/\/companion\/character\/[\w-]+$/)
  await page.getByRole('button', { name: 'Use a level 1 spell slot' }).click()
  await page.getByText('1 of 2', { exact: true }).first().waitFor()
  await page.reload()
  await page.getByRole('heading', { level: 1, name: 'Elia Quill' }).waitFor()
  await page.getByText('1 of 2', { exact: true }).first().waitFor()
  library = await stored()
  assert.equal(library.length, 3)
  assert.equal(library[0].sheet.spellcasting.slots[1].used, 1)

  step('print layout hides the screen controls')
  await page.emulateMedia({ media: 'print' })
  assert.equal(await page.getByRole('heading', { name: 'At the table' }).isVisible(), false)
  assert.equal(await page.getByRole('button', { name: /Print/ }).isVisible(), false)
  assert.ok(await page.getByRole('heading', { level: 2, name: 'Elia Quill' }).isVisible())
  if (shots) await page.pdf({ path: path.join(shots, 'companion-print.pdf'), format: 'A4' })
  await page.emulateMedia({ media: 'screen' })

  step('no sideways scrolling on a 360px phone')
  await page.setViewportSize({ width: 360, height: 760 })
  for (const route of ['/companion', '/companion/premades', '/companion/premades/cleric-1', '/companion/create', `/companion/character/${wendy.id}`]) {
    await page.goto(base + route)
    await page.getByRole('heading').first().waitFor()
    await noSideScroll(route)
    await shot(`companion-360${route.replace(/[^a-z0-9]+/gi, '-').replace(wendy.id, 'saved')}`)
  }

  assert.deepEqual(errors, [], 'no page errors')
  console.log('Companion walk-through passed.')
} catch (error) {
  if (shots) await page.screenshot({ path: path.join(shots, 'companion-FAILED.png'), fullPage: true }).catch(() => {})
  console.error(error)
  console.error('page errors:', errors)
  process.exitCode = 1
} finally {
  await browser.close()
}

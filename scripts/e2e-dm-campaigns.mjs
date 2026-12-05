// Browser walk-through of the DM Helper campaign import with a fake AI:
// upload a PDF, wait for the breakdown, start a session, read a scene, ask the
// helper, move on, reload and resume. No network and no paid calls.
//   node scripts/e2e-dm-campaigns.mjs
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { chromium } from 'playwright'
import { createDmApi } from '../server/dm/plugin.mjs'
import { OUTLINE_SCHEMA } from '../server/dm/schema.mjs'
import { makePremade, premades } from '../src/data/companion-premades.js'
import { LIBRARY_KEY } from '../src/pages/companion-library.js'

const outline = {
  title: 'The Sunken Bell', credit: 'Test Author', ruleset: 'D&D 5e', level_min: 2, level_max: 3,
  party_size: '3-5', estimated_sessions: '1', overview: 'A bell rings under the lake.\nNobody admits to hearing it.',
  how_it_flows: 'Village, then the lake, then the shrine.', hooks: ['A fisher asks for help'],
  prep_checklist: ['Read the shrine twice'], watch_outs: ['The lake crossing can stall'],
  npcs: [{ name: 'Old Marra', role: 'Fisher', wants: 'Her son back', personality: 'Blunt', voice_tip: 'Speak slowly', secret: 'She rang the bell', first_page: 2 }],
  chapters: [{ title: 'The Village', page_start: 1, page_end: 3, summary: 'Meet Marra.' }, { title: 'The Shrine', page_start: 4, page_end: 6, summary: 'Stop the bell.' }],
}
const scene = (title, extra = {}) => ({
  title, kind: 'social', page_start: 2, page_end: 3, summary: `${title} summary.`, read_aloud: `${title} read aloud.`, dm_notes: 'Run it calmly.',
  npcs: ['Old Marra'], encounters: [{ name: 'Lake eels', creatures: '3 giant eels', tactics: 'They drag swimmers under', difficulty: 'Easy', page: 5 }],
  checks: [{ when: 'Crossing', check: 'Strength (Athletics)', dc: '12', on_success: 'Across', on_failure: 'Swept away' }],
  clues: ['Wet footprints'], rewards: ['A silver key'], if_players: [{ situation: 'They ignore Marra', response: 'She follows them.' }],
  leads_to: [], dm_tip: 'Let them talk.', ...extra,
})
const details = [
  { scenes: [scene('The Dock', { leads_to: [{ title: 'The Shrine', when: 'when they cross' }] })] },
  { scenes: [scene('Flooded Stair')] },
]
let chapterCalls = 0
const fakeAI = {
  async uploadPdf() { return 'file_test' },
  async json({ schema }) {
    await new Promise((wait) => setTimeout(wait, 150))
    return { value: structuredClone(schema === OUTLINE_SCHEMA ? outline : details[chapterCalls++]), usage: { input: 1000, output: 500 } }
  },
  async *ask({ question }) { yield 'Have Marra '; yield question.includes('Flooded Stair') ? 'point at the stair.' : 'shrug.' },
}

const temp = mkdtempSync(join(tmpdir(), 'dm-e2e-'))
const pdf = join(temp, 'bell.pdf')
writeFileSync(pdf, '%PDF-1.7 test')
const api = createDmApi({ root: temp, env: {}, createAI: async () => fakeAI })
const vite = await createServer({
  configFile: false, envFile: false, logLevel: 'error', cacheDir: 'node_modules/.vite-dm-campaigns',
  plugins: [react(), tailwindcss(), { name: 'fake-dm-api', configureServer: (server) => { server.middlewares.use(api) } }],
  server: { host: '127.0.0.1', port: 5199, strictPort: true },
})
await vite.listen()
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  page.setDefaultTimeout(7500)
  page.on('pageerror', (error) => errors.push(error.message))
  const sheet = makePremade(premades.find(({ id }) => id === 'fighter-1'))
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: LIBRARY_KEY,
    value: JSON.stringify([{ id: 'mira', sheet: { ...sheet, level: 3, identity: { ...sheet.identity, name: 'Mira' } } }]),
  })
  await page.goto('http://127.0.0.1:5199/dm-helper')
  await page.getByRole('button', { name: 'Import a campaign' }).click()
  await page.getByRole('heading', { name: 'Your campaigns' }).waitFor()

  await page.getByLabel('Campaign name').fill('Bell')
  await page.getByLabel('Adventure PDF').setInputFiles(pdf)
  await page.getByRole('button', { name: 'Break down this adventure' }).click()
  await page.getByText('Ready · 2 scenes').waitFor({ timeout: 15000 })

  await page.getByRole('button', { name: 'Start a game' }).click()
  await page.getByRole('button', { name: /Mira · Level 3 Fighter/ }).click()
  await page.getByLabel('Campaign', { exact: true }).selectOption({ label: 'The Sunken Bell · Levels 2–3' })
  await page.getByRole('button', { name: 'Start session' }).click()

  await page.getByRole('heading', { name: 'Before you play', level: 2 }).waitFor()
  await page.getByRole('button', { name: 'Party', exact: true }).click()
  await page.getByRole('region', { name: 'Session party' }).getByRole('heading', { name: 'Mira' }).waitFor()
  await page.getByRole('button', { name: 'Scene', exact: true }).click()
  await page.getByText('Read the shrine twice').waitFor()
  await page.getByRole('button', { name: 'Start at The Dock' }).click()
  await page.getByRole('heading', { name: 'The Dock', level: 2 }).waitFor()
  await page.getByText('The Dock read aloud.').waitFor()
  await page.getByText('Strength (Athletics) · DC 12').waitFor()
  await page.getByText('Old Marra').first().waitFor()

  // Run the scene's encounter in the initiative tracker.
  await page.getByRole('button', { name: 'Run this fight' }).click()
  const tools = page.getByRole('group', { name: 'Session tools' })
  const tracker = page.getByRole('region', { name: 'Combat tracker' })
  await tracker.getByRole('heading', { name: 'Set initiative' }).waitFor()
  await tracker.getByLabel('Initiative for Mira', { exact: true }).fill('25')
  await tracker.getByRole('button', { name: 'Roll for the creatures' }).click()
  await tracker.getByRole('button', { name: 'Begin first turn' }).click()
  assert.match(await tracker.getByRole('status').filter({ hasText: 'Acting now' }).innerText(), /Mira/)
  const eel = tracker.getByRole('list', { name: 'Initiative order' }).getByRole('listitem').filter({ hasText: 'giant eels 1' })
  await eel.locator('summary').click()
  await eel.getByLabel('Hit points for giant eels 1').fill('11')
  const board = tracker.getByRole('region', { name: 'Board: The Dock' })
  await board.getByRole('button', { name: /^giant eels 1\. Drag/ }).click()
  await tracker.getByLabel('Damage or healing', { exact: true }).fill('4')
  await tracker.getByRole('button', { name: 'Apply damage' }).click()
  assert.equal(await eel.getByLabel('Hit points for giant eels 1').inputValue(), '7')
  await tools.getByRole('button', { name: 'Dice', exact: true }).click()
  await page.getByRole('button', { name: 'Roll d20' }).click()
  await page.getByLabel('Recent rolls').getByRole('listitem').first().waitFor()
  await tools.getByRole('button', { name: 'Scene', exact: true }).click()
  await page.getByLabel('Wet footprints').check()

  await tools.getByRole('button', { name: 'Notes', exact: true }).click()
  await page.getByLabel('Session notes').fill('They trusted Marra.')
  await tools.getByRole('button', { name: 'Locations', exact: true }).click()
  await page.getByRole('navigation', { name: 'Campaign scenes' }).getByRole('button', { name: 'Flooded Stair', exact: true }).click()
  await page.getByRole('heading', { name: 'Flooded Stair', level: 2 }).waitFor()
  await page.getByLabel('Your question').fill('What now?')
  await page.getByRole('button', { name: 'Ask', exact: true }).click()
  await page.getByText('Have Marra point at the stair.').waitFor()
  await page.screenshot({ path: join(temp, 'scene.png'), fullPage: true })

  await page.reload()
  await page.getByRole('heading', { name: 'Flooded Stair', level: 2 }).waitFor()
  await tools.getByRole('button', { name: 'Notes', exact: true }).click()
  assert.equal(await page.getByLabel('Session notes').inputValue(), 'They trusted Marra.')
  await tools.getByRole('button', { name: /Board & combat/ }).click()
  await tracker.getByRole('heading', { name: 'Round 1', exact: true }).waitFor()
  await eel.locator('summary').click()
  assert.equal(await eel.getByLabel('Hit points for giant eels 1').inputValue(), '7', 'the fight survives a reload')

  await page.goto('http://127.0.0.1:5199/')
  await page.getByRole('link', { name: 'Resume DM session' }).click()
  await page.getByRole('heading', { name: 'Flooded Stair', level: 2 }).waitFor()

  await page.setViewportSize({ width: 360, height: 740 })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  assert.ok(overflow <= 1, `page scrolls sideways by ${overflow}px at 360px wide`)

  assert.deepEqual(errors, [])
  console.log(`PASS: import, breakdown, session start, scene view, fight tracker, dice, helper answer, reload and resume. Screenshot: ${join(temp, 'scene.png')}`)
} finally {
  await browser.close()
  await vite.close()
  if (!process.env.KEEP_E2E_OUTPUT) rmSync(temp, { recursive: true, force: true })
}

// DM Helper campaign import: breakdown pipeline, storage, links and the local
// API, exercised with a fake AI. No network and no paid calls.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { createCampaignStore } from '../server/dm/store.mjs'
import { analyzeCampaign } from '../server/dm/analyze.mjs'
import { assemblePackage, checkOutline, coachQuestion, coachCampaignContext, OUTLINE_SCHEMA, CHAPTER_SCHEMA } from '../server/dm/schema.mjs'
import { createDmApi } from '../server/dm/plugin.mjs'
import { startImportedRun, updateImportedRun, restoreImportedRuns } from '../src/dm/runs.js'

const outline = {
  title: 'The Sunken Bell', credit: 'Test Author', ruleset: 'D&D 5e', level_min: 2, level_max: 3,
  party_size: '3-5', estimated_sessions: '1', overview: 'A bell rings under the lake.', how_it_flows: 'Village, lake, shrine.',
  hooks: ['A fisher asks for help'], prep_checklist: ['Read the shrine twice'], watch_outs: ['The lake crossing can stall'],
  npcs: [{ name: 'Old Marra', role: 'Fisher', wants: 'Her son back', personality: 'Blunt', voice_tip: 'Speak slowly', secret: 'She rang the bell', first_page: 2 }],
  chapters: [
    { title: 'The Village', page_start: 1, page_end: 3, summary: 'Meet Marra.' },
    { title: 'The Shrine', page_start: 4, page_end: 6, summary: 'Stop the bell.' },
  ],
}
const scene = (title, leads = []) => ({
  title, kind: 'social', page_start: 1, page_end: 1, summary: 's', read_aloud: 'r', dm_notes: 'n', npcs: ['old marra', 'Nobody'],
  encounters: [], checks: [], clues: [], rewards: [], if_players: [], leads_to: leads, dm_tip: 't',
})
const details = [
  { scenes: [scene('The Dock', [{ title: 'the tavern', when: 'if they ask around' }, { title: 'The Shrine', when: 'when ready' }]), scene('The Tavern')] },
  { scenes: [scene('Flooded Stair', [{ title: 'Somewhere Unwritten', when: 'never' }])] },
]

function fakeAI({ failOnCall = 0 } = {}) {
  const calls = []
  return {
    calls,
    async uploadPdf() { calls.push('upload'); return 'file_test' },
    async json({ schema, fileId }) {
      assert.equal(fileId, 'file_test')
      calls.push(schema === OUTLINE_SCHEMA ? 'outline' : 'chapter')
      if (calls.length === failOnCall) throw new Error('Simulated outage')
      const value = schema === OUTLINE_SCHEMA ? outline : details[calls.filter((c) => c === 'chapter').length - 1]
      return { value: structuredClone(value), usage: { input: 10, output: 5, cacheRead: 3, cacheWrite: 1 } }
    },
    async *ask({ question, fileId }) { yield 'Say: '; yield fileId ? 'from the book' : question.includes('Flooded Stair') ? 'the stair' : 'overview' },
  }
}
const tempStore = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'dm-campaigns-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return { dir, store: createCampaignStore(join(dir, 'campaign-library')) }
}
const PDF = Buffer.from('%PDF-1.7 test')

test('schemas are strict objects with every property required', () => {
  const walk = (node) => {
    if (node.type === 'object') {
      assert.equal(node.additionalProperties, false)
      assert.deepEqual(node.required, Object.keys(node.properties))
      Object.values(node.properties).forEach(walk)
    }
    if (node.type === 'array') walk(node.items)
  }
  walk(OUTLINE_SCHEMA); walk(CHAPTER_SCHEMA)
})

test('breakdown saves each step, links scenes and resumes without repeating finished work', async (t) => {
  const { store } = tempStore(t)
  const record = store.create({ title: 'Bell', filename: 'bell.pdf', pdf: PDF })

  const flaky = fakeAI({ failOnCall: 4 }) // upload, outline, chapter 1, then chapter 2 fails
  const failed = await analyzeCampaign({ store, id: record.id, ai: flaky })
  assert.equal(failed.status, 'failed')
  assert.equal(failed.error, 'Simulated outage')
  assert.equal(failed.package, null)

  const retry = fakeAI()
  retry.json = async ({ schema }) => { retry.calls.push('chapter'); assert.equal(schema, CHAPTER_SCHEMA); return { value: structuredClone(details[1]), usage: { input: 1 } } }
  const done = await analyzeCampaign({ store, id: record.id, ai: retry })
  assert.deepEqual(retry.calls, ['chapter'], 'only the unfinished section is requested again')
  assert.equal(done.status, 'ready')

  const pkg = store.read(record.id).package
  assert.deepEqual(pkg.scenes.map((s) => s.id), ['c1-s1', 'c1-s2', 'c2-s1'])
  assert.deepEqual(pkg.chapters.map((c) => c.sceneIds), [['c1-s1', 'c1-s2'], ['c2-s1']])
  assert.deepEqual(pkg.scenes[0].npcIds, ['old-marra'], 'names match the roster case-insensitively; unknown names are dropped')
  assert.deepEqual(pkg.scenes[0].leads_to.map((l) => l.sceneId), ['c1-s2', 'c2-s1'], 'scene title, then section title')
  assert.equal(pkg.scenes[2].leads_to[0].sceneId, null, 'unresolved links stay as text')
  assert.equal(done.usage.input, 21)
  assert.equal(store.list()[0].sceneCount, 3)
})

test('outline validation rejects empty or impossible page ranges', () => {
  assert.throws(() => checkOutline({ ...outline, chapters: [] }))
  assert.throws(() => checkOutline({ ...outline, chapters: [{ title: 'X', page_start: 5, page_end: 2, summary: '' }] }))
  assert.doesNotThrow(() => checkOutline(structuredClone(outline)))
})

test('table questions carry the current scene, party and notes, and are bounded', () => {
  const pkg = assemblePackage({ id: 'x', outline: structuredClone(outline), chapters: structuredClone(details) })
  const text = coachQuestion({ pkg, sceneId: 'c2-s1', question: ' What now? ', notes: 'They fled.', party: [{ name: 'Mira', className: 'Rogue', level: 3 }] })
  assert.match(text, /Flooded Stair/)
  assert.match(text, /Mira \(level 3 Rogue\)/)
  assert.match(text, /They fled\./)
  assert.match(text, /What now\?$/)
  assert.throws(() => coachQuestion({ pkg, sceneId: 'c2-s1', question: 'x'.repeat(2001) }))
  assert.throws(() => coachQuestion({ pkg, sceneId: 'c2-s1', question: '  ' }))
  assert.match(coachQuestion({ pkg, sceneId: 'missing', question: 'Hi' }), /adventure overview/)
  assert.match(coachCampaignContext(pkg), /Old Marra/)
})

test('imported runs snapshot the party and only move to scenes that exist', () => {
  const pkg = assemblePackage({ id: 'camp', outline: structuredClone(outline), chapters: structuredClone(details) })
  const party = [{ id: '1', name: 'Mira', className: 'Rogue', level: 3 }]
  const run = startImportedRun(pkg, party)
  party[0].name = 'Changed'
  assert.equal(run.party[0].name, 'Mira')
  assert.equal(run.sceneId, 'c1-s1')
  const moved = updateImportedRun(run, { sceneId: 'c2-s1', notes: 'Crossed the lake' }, pkg)
  assert.deepEqual(moved.visited, ['c1-s1', 'c2-s1'])
  assert.equal(updateImportedRun(moved, { sceneId: 'nope' }, pkg).sceneId, 'c2-s1')
  assert.deepEqual(restoreImportedRuns(JSON.stringify([moved, { junk: true }])), [moved])
  assert.deepEqual(restoreImportedRuns('not json'), [])
  assert.throws(() => startImportedRun(pkg, []))
})

test('local API: upload, poll, ask, and refuse non-PDFs', async (t) => {
  const { dir } = tempStore(t)
  const ai = fakeAI()
  const api = createDmApi({ root: dir, env: {}, createAI: async () => ai })
  const server = createServer((req, res) => api(req, res, () => { res.writeHead(404); res.end() }))
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready))
  t.after(() => server.close())
  const base = `http://127.0.0.1:${server.address().port}/api/dm`

  assert.equal((await (await fetch(`${base}/status`)).json()).configured, true)
  assert.equal((await fetch(`${base}/campaigns?title=Bad`, { method: 'POST', body: 'hello' })).status, 400)
  assert.equal((await fetch(`${base}/campaigns?title=`, { method: 'POST', body: PDF })).status, 400)

  const created = await (await fetch(`${base}/campaigns?title=Bell&filename=bell.pdf`, { method: 'POST', body: PDF })).json()
  let current
  for (let i = 0; i < 100; i++) {
    current = await (await fetch(`${base}/campaigns/${created.id}`)).json()
    if (current.status !== 'analyzing') break
    await new Promise((wait) => setTimeout(wait, 20))
  }
  assert.equal(current.status, 'ready')
  assert.equal(current.package.title, 'The Sunken Bell')
  assert.equal((await (await fetch(`${base}/campaigns`)).json()).campaigns.length, 1)

  const ask = (body) => fetch(`${base}/campaigns/${created.id}/ask`, { method: 'POST', body: JSON.stringify(body) }).then((r) => r.text())
  assert.equal(await ask({ sceneId: 'c2-s1', question: 'Help' }), 'Say: the stair')
  assert.equal(await ask({ sceneId: 'c2-s1', question: 'Help', useSource: true }), 'Say: from the book')
  assert.equal((await fetch(`${base}/campaigns/${created.id}/ask`, { method: 'POST', body: JSON.stringify({ question: '' }) })).status, 400)

  assert.equal((await fetch(`${base}/campaigns/not-an-id`)).status, 404)
  assert.equal((await fetch(`${base}/campaigns/${created.id}`, { method: 'DELETE' })).status, 200)
  assert.equal((await (await fetch(`${base}/campaigns`)).json()).campaigns.length, 0)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from '../server/http.mjs'
import { FileStore } from '../server/store.mjs'
import { TestProvider } from './fixtures.mjs'

test('HTTP membership boundaries, request limits and health redaction', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'questbound-http-'))
  await writeFile(join(dir, 'index.html'), '<!doctype html><title>Client</title>')
  const server = createServer({ store: new FileStore(dir), provider: new TestProvider(), allowedHosts: ['127.0.0.1'], dist: dir })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await rm(dir, { recursive: true, force: true }) })
  const base = `http://127.0.0.1:${server.address().port}`
  assert.equal((await fetch(base + '/classic')).status, 200)
  const post = (path, body, headers = {}) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })
  const health = await (await fetch(base + '/api/health')).json()
  assert.equal(health.aiConfigured, true)
  assert.equal(JSON.stringify(health).includes('key'), false)
  assert.equal((await post('/api/campaigns', { name: 'Road', playerName: 'Billy' }, { Origin: 'https://evil.example' })).status, 403)
  assert.equal((await post('/api/campaigns', { name: 'x'.repeat(40000), playerName: 'Billy' })).status, 413)
  const response = await post('/api/campaigns', { name: 'Road', playerName: 'Billy' })
  assert.equal(response.status, 201)
  const membership = await response.json()
  const path = `/api/campaigns/${membership.campaignId}`
  assert.equal((await fetch(base + path)).status, 401)
  const view = await (await fetch(base + path, { headers: { Authorization: `Bearer ${membership.token}` } })).json()
  assert.equal(view.isHost, true)
  const guest = await (await post('/api/join', { code: view.joinCode, playerName: 'Alex' })).json()
  const guestView = await (await fetch(base + path, { headers: { Authorization: `Bearer ${guest.token}` } })).json()
  assert.equal(guestView.joinCode, undefined)
  const denied = await post(path + '/commands', { id: crypto.randomUUID(), kind: 'pause', paused: true }, { Authorization: `Bearer ${guest.token}` })
  assert.equal(denied.status, 403)
  assert.equal((await fetch(base + '/server/provider.mjs')).status, 404)
  const malformed = await fetch(base + '/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })
  assert.equal(malformed.status, 400)
})

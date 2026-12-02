// Vite plugin that adds the DM Helper's local API to `npm run dev` and
// `npm run preview`. It answers only requests from this computer.
//
//   GET    /api/dm/status
//   GET    /api/dm/campaigns
//   POST   /api/dm/campaigns?title=...&filename=...   (body: the PDF bytes)
//   GET    /api/dm/campaigns/:id
//   POST   /api/dm/campaigns/:id/retry
//   DELETE /api/dm/campaigns/:id
//   POST   /api/dm/campaigns/:id/ask                  (streams plain text)
import { resolve } from 'node:path'
import { loadEnv } from 'vite'
import { createCampaignStore, summary } from './store.mjs'
import { analyzeCampaign } from './analyze.mjs'
import { COACH_SYSTEM, coachCampaignContext, coachQuestion } from './schema.mjs'

const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1']
const MAX_PDF = 100 * 1024 * 1024

function readBody(req, limit) {
  return new Promise((done, fail) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) { fail(new Error('That file is too large.')); req.destroy(); return }
      chunks.push(chunk)
    })
    req.on('end', () => done(Buffer.concat(chunks)))
    req.on('error', fail)
  })
}

export function createDmApi({ root, env = process.env, createAI }) {
  const store = createCampaignStore(resolve(root, 'campaign-library'))
  const running = new Set()
  let ai = null

  async function getAI() {
    if (ai) return ai
    if (createAI) return (ai = await createAI())
    if (!env.ANTHROPIC_API_KEY) throw new Error('No AI key is set up. Add ANTHROPIC_API_KEY to the .env file and restart.')
    process.env.ANTHROPIC_API_KEY ||= env.ANTHROPIC_API_KEY
    const { createAnthropicAI } = await import('./anthropic.mjs')
    return (ai = createAnthropicAI({ model: env.DM_AI_MODEL || 'claude-opus-5-5' }))
  }

  function start(id) {
    if (running.has(id)) return
    running.add(id)
    getAI()
      .then((client) => analyzeCampaign({ store, id, ai: client }))
      .catch((error) => { try { store.write({ ...store.read(id), status: 'failed', error: error.message }) } catch { /* campaign was deleted */ } })
      .finally(() => running.delete(id))
  }

  // A breakdown that was running when the server stopped cannot continue by
  // itself; show it as stopped so the DM can press Retry.
  for (const entry of store.list()) {
    if (entry.status === 'analyzing') store.write({ ...store.read(entry.id), status: 'failed', error: 'The app was closed during the breakdown. Press Retry to continue from where it stopped.' })
  }

  const json = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(body))
  }

  return async function handle(req, res, next) {
    const url = new URL(req.url, 'http://localhost')
    if (!url.pathname.startsWith('/api/dm/')) return next()
    if (!LOOPBACK.includes(req.socket.remoteAddress)) return json(res, 403, { error: 'The DM Helper only answers on the computer running it.' })
    const [, , , resource, id, action] = url.pathname.split('/')
    try {
      if (resource === 'status' && req.method === 'GET') {
        return json(res, 200, { configured: Boolean(createAI || env.ANTHROPIC_API_KEY), model: env.DM_AI_MODEL || 'claude-opus-5-5' })
      }
      if (resource !== 'campaigns') return json(res, 404, { error: 'Not found.' })

      if (!id && req.method === 'GET') return json(res, 200, { campaigns: store.list() })

      if (!id && req.method === 'POST') {
        await getAI()
        const title = (url.searchParams.get('title') || '').trim().slice(0, 100)
        const filename = (url.searchParams.get('filename') || 'adventure.pdf').replace(/[^\w .()-]/g, '_').slice(0, 120)
        if (!title) return json(res, 400, { error: 'Give the campaign a name.' })
        const pdf = await readBody(req, MAX_PDF)
        if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') return json(res, 400, { error: 'That file is not a PDF.' })
        const record = store.create({ title, filename, pdf })
        start(record.id)
        return json(res, 201, summary(record))
      }

      if (id && !action && req.method === 'GET') {
        const record = store.read(id)
        return json(res, 200, { ...summary(record), package: record.package })
      }

      if (id && !action && req.method === 'DELETE') {
        if (running.has(id)) return json(res, 409, { error: 'Wait for the breakdown to finish before deleting.' })
        store.remove(id)
        return json(res, 200, { ok: true })
      }

      if (id && action === 'retry' && req.method === 'POST') {
        const record = store.read(id)
        if (record.status === 'ready') return json(res, 200, summary(record))
        await getAI()
        store.write({ ...record, status: 'analyzing', error: '' })
        start(id)
        return json(res, 202, summary(store.read(id)))
      }

      if (id && action === 'ask' && req.method === 'POST') {
        const record = store.read(id)
        if (!record.package) return json(res, 409, { error: 'This campaign is not ready yet.' })
        const body = JSON.parse((await readBody(req, 64 * 1024)).toString('utf8') || '{}')
        const question = coachQuestion({ pkg: record.package, sceneId: body.sceneId, question: body.question, notes: body.notes, party: body.party })
        const client = await getAI()
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
        try {
          for await (const text of client.ask({
            system: COACH_SYSTEM,
            campaignContext: coachCampaignContext(record.package),
            question,
            fileId: body.useSource === true ? record.fileId : '',
          })) res.write(text)
        } catch (error) { res.write(`\n\n[The helper stopped: ${error.message}]`) }
        return res.end()
      }

      return json(res, 405, { error: 'Not supported.' })
    } catch (error) {
      if (res.headersSent) return res.end()
      const message = error?.message || 'Something went wrong.'
      return json(res, message === 'Unknown campaign.' ? 404 : 400, { error: message })
    }
  }
}

export function dmHelperPlugin() {
  const install = (server) => {
    const { root, mode } = server.config
    server.middlewares.use(createDmApi({ root, env: { ...loadEnv(mode, root, ''), ...process.env } }))
  }
  return { name: 'dm-helper-api', configureServer: install, configurePreviewServer: install }
}

import { createServer as httpServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { networkInterfaces } from 'node:os'
import { Game } from './game.mjs'
import { createCampaign, joinCampaign } from './campaign.mjs'
import { GameError, requireThat } from './errors.mjs'

const json = (res, status, value) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  res.end(JSON.stringify(value))
}
async function body(req) {
  requireThat(req.headers['content-type']?.split(';')[0] === 'application/json', 'Send JSON requests.', 415)
  let size = 0, chunks = []
  for await (const chunk of req) {
    size += chunk.length
    requireThat(size <= 32768, 'Request is too large.', 413)
    chunks.push(chunk)
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    requireThat(value && typeof value === 'object' && !Array.isArray(value), 'Send a JSON object.')
    return value
  } catch (e) { throw e instanceof GameError ? e : new GameError('Invalid JSON request.') }
}
function limiter() {
  const entries = new Map()
  return (key, limit, windowMs) => {
    const now = Date.now()
    if (entries.size > 10000) for (const [k,v] of entries) if (v.until <= now) entries.delete(k)
    const current = entries.get(key)
    if (!current || current.until <= now) entries.set(key, { count: 1, until: now + windowMs })
    else { requireThat(current.count < limit, 'Too many requests. Wait a moment and try again.', 429); current.count++ }
  }
}
export function localHosts() {
  return ['localhost', '127.0.0.1', '[::1]', ...Object.values(networkInterfaces()).flat().filter(Boolean).map(i => i.address)]
}
export function createServer({ store, provider, dist = resolve('dist'), allowedHosts = localHosts(), publicOrigin = '', gameOptions = {} }) {
  const game = new Game(store, provider, gameOptions)
  const rateLimit = limiter()
  const approved = new Set(allowedHosts.map(h => h.toLowerCase()))
  if (publicOrigin) approved.add(new URL(publicOrigin).hostname.toLowerCase())
  return httpServer(async (req, res) => {
    try {
      const host = new URL(`http://${req.headers.host || 'invalid'}`).hostname.toLowerCase()
      requireThat(approved.has(host), 'Unrecognized server address.', 403)
      const url = new URL(req.url, `http://${req.headers.host}`)
      if (url.pathname.startsWith('/api/')) {
        const ip = req.socket.remoteAddress
        rateLimit(`requests:${ip}`, 500, 60000)
        if (req.method !== 'GET') {
          const origin = req.headers.origin
          requireThat(!origin || origin === `http://${req.headers.host}` || origin === `https://${req.headers.host}` || publicOrigin && origin === publicOrigin, 'Cross-origin requests are not allowed.', 403)
        }
        if (req.method === 'GET' && url.pathname === '/api/health') return json(res, 200, { ok: true, aiConfigured: provider.configured, storage: store.constructor.name === 'FileStore' ? 'local' : 'supabase' })
        if (req.method === 'POST' && ['/api/campaigns','/api/join'].includes(url.pathname)) {
          rateLimit(`entry:${ip}`, 30, 60000)
          const input = await body(req)
          return json(res, 201, await (url.pathname === '/api/join' ? joinCampaign(store, input) : createCampaign(store, input)))
        }
        const match = /^\/api\/campaigns\/([\da-f-]{36})(\/commands)?$/i.exec(url.pathname)
        requireThat(match, 'API route not found.', 404)
        const token = req.headers.authorization?.replace(/^Bearer /, '')
        if (req.method === 'GET' && !match[2]) return json(res, 200, await game.view(match[1], token))
        if (req.method === 'POST' && match[2]) {
          const command = await body(req)
          await game.view(match[1], token) // authenticate before consuming a member's quota
          rateLimit(`member:${token}`, 30, 60000)
          return json(res, 200, await game.command(match[1], token, command))
        }
        throw new GameError('Method not allowed.', 405)
      }
      requireThat(req.method === 'GET' || req.method === 'HEAD', 'Method not allowed.', 405)
      const decoded = decodeURIComponent(url.pathname)
      const target = resolve(dist, '.' + decoded)
      requireThat(target.startsWith(resolve(dist) + sep) || target === resolve(dist), 'File not found.', 404)
      // Only public build artifacts and explicitly known client routes are served.
      const clientRoute = ['/', '/ai', '/classic', '/create', '/player', '/dm'].includes(decoded)
      const file = clientRoute ? resolve(dist, 'index.html') : target
      let data
      try { data = await readFile(file) } catch { throw new GameError('Page not found. Build the client with npm run build first.', 404) }
      const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }[extname(file)]
      requireThat(type, 'File not found.', 404)
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': type === 'text/html' ? 'no-cache' : 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' })
      res.end(req.method === 'HEAD' ? undefined : data)
    } catch (error) {
      const status = error instanceof GameError ? error.status : 500
      if (!res.headersSent) json(res, status, { error: error instanceof GameError ? error.message : 'The server could not complete this request. Try again.' })
      else res.end()
    }
  })
}

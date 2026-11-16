import { mkdir, readFile, writeFile, rename, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { requireThat, GameError } from './errors.mjs'

const queues = new Map()
const validId = id => requireThat(typeof id === 'string' && /^[\da-f-]{36}$/i.test(id), 'Invalid campaign ID.')
async function locked(key, run) {
  const previous = queues.get(key) || Promise.resolve()
  const next = previous.catch(() => {}).then(run)
  queues.set(key, next)
  try { return await next } finally { if (queues.get(key) === next) queues.delete(key) }
}

// One process per data directory. Entry point holds an exclusive lifetime lock.
export class FileStore {
  constructor(directory) { this.directory = directory }
  path(id) { validId(id); return join(this.directory, `${id}.json`) }
  async read(id) {
    try { return JSON.parse(await readFile(this.path(id), 'utf8')) }
    catch (e) { if (e.code === 'ENOENT') throw new GameError('Campaign not found.', 404); throw e }
  }
  async write(doc) {
    await mkdir(this.directory, { recursive: true })
    const target = this.path(doc.id)
    const temp = `${target}.${randomUUID()}.tmp`
    await writeFile(temp, JSON.stringify(doc), { mode: 0o600 })
    await rename(temp, target)
  }
  async create(doc) { await this.write({ ...doc, revision: 0 }) }
  async cas(id, revision, next) {
    return locked(this.path(id), async () => {
      if ((await this.read(id)).revision !== revision) return false
      await this.write({ ...next, id, revision: revision + 1 })
      return true
    })
  }
  async findByCode(codeHash) {
    await mkdir(this.directory, { recursive: true })
    for (const file of await readdir(this.directory)) {
      if (!/^[\da-f-]{36}\.json$/i.test(file)) continue
      const doc = await this.read(file.slice(0, -5))
      if (doc.codeHash === codeHash) return doc
    }
    throw new GameError('Campaign code not found.', 404)
  }
}

// The whole document is committed in a single conditional row update.
export class SupabaseStore {
  constructor(url, key, request = fetch) {
    this.url = `${url.replace(/\/$/, '')}/rest/v1/ai_campaigns`
    this.headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
    this.request = request
  }
  async query(query, options = {}) {
    const response = await this.request(`${this.url}${query}`, { ...options, headers: { ...this.headers, ...options.headers }, signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw new GameError('Campaign storage is unavailable. Check the AI campaign migration and server credentials.', 503)
    const raw = await response.text()
    return raw ? JSON.parse(raw) : []
  }
  async read(id) {
    validId(id)
    const rows = await this.query(`?id=eq.${id}&select=document,revision`)
    if (!rows[0]) throw new GameError('Campaign not found.', 404)
    return { ...rows[0].document, revision: rows[0].revision }
  }
  async findByCode(hash) {
    requireThat(/^[\da-f]{64}$/.test(hash), 'Invalid code.')
    const rows = await this.query(`?code_hash=eq.${hash}&select=document,revision`)
    if (!rows[0]) throw new GameError('Campaign code not found.', 404)
    return { ...rows[0].document, revision: rows[0].revision }
  }
  async create(doc) {
    await this.query('', { method: 'POST', body: JSON.stringify({ id: doc.id, code_hash: doc.codeHash, revision: 0, document: doc }), headers: { Prefer: 'return=minimal' } })
  }
  async cas(id, revision, next) {
    validId(id)
    const rows = await this.query(`?id=eq.${id}&revision=eq.${revision}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ revision: revision + 1, document: { ...next, revision: revision + 1 } }) })
    return rows.length === 1
  }
}

export const NO_CHANGE = Symbol('no campaign mutation')
export async function mutate(store, id, change) {
  for (let i = 0; i < 12; i++) {
    const doc = await store.read(id)
    const result = await change(doc)
    if (result === NO_CHANGE) return null
    if (await store.cas(id, doc.revision, doc)) return result
  }
  throw new GameError('The campaign is busy. Please try again.', 409)
}

import { loadEnvFile } from 'node:process'
import { mkdir, open, readFile, unlink } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { FileStore, SupabaseStore } from './store.mjs'
import { OpenAIProvider } from './provider.mjs'
import { createServer } from './http.mjs'

try { loadEnvFile(resolve('.env')) } catch (e) { if (e.code !== 'ENOENT') throw e }
const provider = new OpenAIProvider({ key: process.env.OPENAI_API_KEY, model: process.env.OPENAI_MODEL })
let store, release = async () => {}
if (process.env.AI_STORAGE === 'supabase') {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Supabase mode needs server-only SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Apply supabase/ai-campaigns.sql first.')
  store = new SupabaseStore(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
} else {
  const directory = resolve(process.env.AI_DATA_DIR || '.questbound-data')
  await mkdir(directory, { recursive: true })
  const lockPath = join(directory, 'server.lock')
  const instance = randomUUID()
  async function claimLock() {
    const file = await open(lockPath, 'wx', 0o600)
    await file.writeFile(JSON.stringify({ pid: process.pid, instance })); await file.close()
  }
  try { await claimLock() } catch (e) {
    if (e.code !== 'EEXIST') throw e
    const old = JSON.parse(await readFile(lockPath, 'utf8'))
    let alive = true
    try { process.kill(old.pid, 0) } catch (err) { if (err.code === 'ESRCH') alive = false }
    if (alive) throw new Error('Another server is using this save directory. Stop it before starting a second server.')
    await unlink(lockPath); await claimLock()
  }
  release = async () => {
    try { if (JSON.parse(await readFile(lockPath, 'utf8')).instance === instance) await unlink(lockPath) } catch {}
  }
  store = new FileStore(directory)
}
const port = Number(process.env.PORT || 8787)
const server = createServer({ store, provider, publicOrigin: process.env.PUBLIC_ORIGIN || '' })
server.on('error', async e => { console.error(`Could not start server: ${e.code || 'unknown error'}`); await release(); process.exitCode = 1 })
server.listen(port, process.env.HOST || '0.0.0.0', () => {
  console.log(`Questbound AI DM: http://localhost:${port}`)
  console.log(`Storage: ${process.env.AI_STORAGE === 'supabase' ? 'Supabase' : 'local persistent saves'}`)
  console.log(provider.configured ? 'AI provider configured.' : 'AI is not configured. Add OPENAI_API_KEY and OPENAI_MODEL to .env and restart. Lobby and character creation are available.')
})
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  server.close(async () => { await release(); process.exit(0) })
  server.closeIdleConnections()
})

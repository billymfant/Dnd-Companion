// Disk storage for imported campaigns. One folder per campaign under
// campaign-library/ (gitignored): the source PDF and a campaign.json record.
import { mkdirSync, readFileSync, writeFileSync, renameSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export function createCampaignStore(root) {
  const folder = (id) => {
    if (!ID.test(id)) throw new Error('Unknown campaign.')
    return join(root, id)
  }
  const recordPath = (id) => join(folder(id), 'campaign.json')

  function read(id) {
    try { return JSON.parse(readFileSync(recordPath(id), 'utf8')) }
    catch { throw new Error('Unknown campaign.') }
  }

  // Write to a temporary file first so a crash never leaves half a record.
  function write(record) {
    const target = recordPath(record.id)
    writeFileSync(`${target}.tmp`, JSON.stringify(record))
    renameSync(`${target}.tmp`, target)
    return record
  }

  return {
    read,
    write,
    pdfPath: (id) => join(folder(id), 'source.pdf'),
    create({ title, filename, pdf }) {
      const id = randomUUID()
      mkdirSync(folder(id), { recursive: true })
      writeFileSync(join(folder(id), 'source.pdf'), pdf)
      return write({
        id, title, filename, createdAt: new Date().toISOString(),
        status: 'analyzing', progress: { done: 0, total: 0, label: 'Starting' }, error: '',
        fileId: '', outline: null, chapters: [], package: null,
        usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      })
    },
    list() {
      if (!existsSync(root)) return []
      return readdirSync(root).filter((name) => ID.test(name)).flatMap((id) => {
        try { return [summary(read(id))] } catch { return [] }
      }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },
    remove(id) { rmSync(folder(id), { recursive: true, force: true }) },
  }
}

export function summary(record) {
  return {
    id: record.id, title: record.package?.title || record.title, filename: record.filename,
    createdAt: record.createdAt, status: record.status, progress: record.progress, error: record.error,
    usage: record.usage,
    levelMin: record.package?.level_min ?? null, levelMax: record.package?.level_max ?? null,
    partySize: record.package?.party_size ?? null,
    sceneCount: record.package?.scenes.length ?? 0,
  }
}

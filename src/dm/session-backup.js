import { campaign, restoreRuns } from '../data/high-forest.js'
import { findLocalCampaign } from '../data/local-campaigns.js'
import { restoreImportedRuns } from './runs.js'

const format = 'dnd-companion-session'
export const MAX_SESSION_BACKUP_BYTES = 5 * 1024 * 1024
const builtIn = (id) => id === campaign.id || Boolean(findLocalCampaign(id))
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

function validCampaign(pkg, run) {
  if (!record(pkg) || pkg.id !== run.campaignId || typeof pkg.title !== 'string' ||
    typeof pkg.overview !== 'string' || typeof pkg.how_it_flows !== 'string' ||
    !Array.isArray(pkg.scenes) || !Array.isArray(pkg.chapters) || !Array.isArray(pkg.npcs)) return false
  const sceneIds = new Set(pkg.scenes.map((entry) => entry?.id))
  if (!sceneIds.has(run.sceneId)) return false
  return pkg.scenes.every((entry) => entry && typeof entry.title === 'string' &&
    ['npcIds', 'encounters', 'checks', 'clues', 'rewards', 'if_players', 'leads_to'].every((key) => Array.isArray(entry[key])) &&
    entry.leads_to.every((link) => record(link) && (!link.sceneId || sceneIds.has(link.sceneId)))) &&
    pkg.chapters.every((chapter) => Array.isArray(chapter?.sceneIds) && chapter.sceneIds.every((id) => sceneIds.has(id))) &&
    pkg.npcs.every((npc) => record(npc) && typeof npc.name === 'string')
}

export function makeSessionBackup(run, pkg = run.packageSnapshot) {
  if (!builtIn(run.campaignId) && !validCampaign(pkg, run)) throw new Error('The imported campaign breakdown is needed to export this session.')
  const { packageSnapshot: _snapshot, ...session } = run
  return { format, version: 1, session, ...(!builtIn(run.campaignId) && { campaignPackage: pkg }) }
}

export function readSessionBackup(raw) {
  let data
  try { data = JSON.parse(raw) } catch { throw new Error('This file is not valid JSON.') }
  if (data?.format !== format || data.version !== 1 || !record(data.session)) throw new Error('Choose a DM Helper session backup.')
  const { session } = data
  if (!Array.isArray(session.party) || !session.party.length || !session.party.every((hero) =>
    record(hero) && typeof hero.name === 'string' && Number.isInteger(hero.level) && hero.level > 0 && hero.level <= 20)) {
    throw new Error('This backup has an invalid party.')
  }
  const forest = session.campaignId === campaign.id
  const source = JSON.stringify([session])
  const [restored] = forest ? restoreRuns(source) : restoreImportedRuns(source)
  if (!restored) throw new Error('This backup has an invalid session.')
  const local = findLocalCampaign(session.campaignId)
  if (local && !local.scenes.some(({ id }) => id === session.sceneId)) {
    throw new Error('This campaign scene is unavailable.')
  }
  if (!builtIn(session.campaignId) && !validCampaign(data.campaignPackage, restored)) {
    throw new Error('The backup is missing a usable campaign breakdown.')
  }
  // A restored copy is a new session; it is not connected to the original's table.
  const { packageSnapshot: _snapshot, roomId: _room, ...run } = restored
  return { forest, run: { ...run, id: crypto.randomUUID(),
    ...(!builtIn(session.campaignId) && { packageSnapshot: data.campaignPackage }) } }
}

export function downloadSessionBackup(backup, title) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const json = JSON.stringify(backup, null, 2)
  const file = new Blob([json], { type: 'application/json' })
  if (file.size > MAX_SESSION_BACKUP_BYTES) throw new Error('This session is too large to export.')
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `${slug || 'campaign'}-session.json`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

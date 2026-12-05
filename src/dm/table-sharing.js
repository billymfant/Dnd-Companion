import { restoreBoard } from './board.js'

const imagePath = /^\/(?:assets|campaign-art|src\/assets\/scenes)\/[a-z\d/_-]+\.(?:png|webp|jpe?g|avif)$/i
const safeArt = (url) => typeof url === 'string' && imagePath.test(url) ? url : null
const text = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : ''

export function makeSharedView({ kind, campaignTitle, title, readAloud, picture, board, saved }) {
  const image = safeArt(board)
  const header = { campaignTitle: text(campaignTitle, 200), title: text(title, 200) }
  if (kind !== 'board' && !image) return { kind: 'scene', ...header, readAloud: text(readAloud, 8000), picture: safeArt(picture) }

  const { cols, grid, tokens } = restoreBoard(saved)
  return { kind: 'board', ...header, board: image, boardState: { cols, grid,
    tokens: tokens.slice(0, 100).map(({ kind, name, label, x, y }, index) => ({
      id: String(index + 1), kind, name: text(name, 80), label: text(label, 12), x, y,
    })),
  } }
}

// The room is a target only while it is known to be playing this session.
export const publishTargets = ({ roomId, roomLive = false, anonymous }) =>
  [...(roomId && roomLive ? ['room'] : []), ...(anonymous ? ['link'] : [])]

export function readSharedLink(hash) {
  const token = hash.slice(1)
  return /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(token) ? token : null
}

async function rpc(name, args) {
  const { supabase } = await import('../lib/supabase.js')
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw new Error(error.message)
  return data
}

export function manageLiveTable(runId, action, view) {
  return rpc('manage_live_table', { p_run: runId, p_action: action, ...(view && { p_view: view }) })
}

export function readLiveTable(token) {
  return rpc('read_live_table', { p_token: token })
}

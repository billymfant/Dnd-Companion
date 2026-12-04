// Persistent table rooms: RPC wrappers plus the pure helpers the room screens use.
// Loads the Supabase client lazily and touches no browser globals at module load.
import { applyCampaignSheets, campaignSheetFromHero } from './campaign-characters.js'
import { readSharedLink } from './table-sharing.js'

const INVITE_KEY = 'dnd-companion:pending-room-invite:v1'

async function rpc(name, args) {
  const { supabase } = await import('../lib/supabase.js')
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw new Error(error.message)
  return data
}

export function roomPartyPayload(party) {
  return party.flatMap((hero) => {
    const sheet = campaignSheetFromHero(hero)
    return sheet ? [{ id: hero.id, sheet }] : []
  })
}

export const createTableRoom = (name, runId, title, party) =>
  rpc('create_table_room', { p_name: name, p_run: runId, p_title: title, p_party: roomPartyPayload(party) })
export const attachTableRoom = (roomId, runId, title, party) =>
  rpc('attach_table_room', { p_room: roomId, p_run: runId, p_title: title, p_party: roomPartyPayload(party) })
export const listTableRooms = () => rpc('list_table_rooms')
export const peekTableRoom = (token) => rpc('peek_table_room', { p_token: token })
export const joinTableRoom = (token, name) => rpc('join_table_room', { p_token: token, p_name: name })
export const leaveTableRoom = (roomId) => rpc('leave_table_room', { p_room: roomId })
export const readTableRoom = (roomId) => rpc('read_table_room', { p_room: roomId })
export const manageTableRoom = (roomId, action, arg) =>
  rpc('manage_table_room', { p_room: roomId, p_action: action, ...(arg !== undefined && { p_arg: arg }) })
export const manageRoomHero = (heroRowId, action, userId) =>
  rpc('manage_room_hero', { p_hero: heroRowId, p_action: action, ...(userId && { p_user: userId }) })
export const offerRoomHero = (roomId, sheet) => rpc('offer_room_hero', { p_room: roomId, p_sheet: sheet })

export function roomRows(room) {
  return (room?.heroes ?? []).filter((hero) => hero.status === 'accepted' && hero.sheet)
    .map((hero) => ({ id: hero.id, hero_id: hero.heroId, sheet: hero.sheet, revision: hero.revision,
      level_awarded: hero.levelAwarded, claimed: hero.holder != null }))
}

export const partyFromRoom = (room) => applyCampaignSheets([], roomRows(room))

export function mergeRoomParty(party, roomParty) {
  const own = new Set(roomParty.map((hero) => hero.id))
  return [...roomParty, ...party.filter((hero) => !own.has(hero.id))]
}

export function lobbyState(room) {
  const heroes = room?.heroes ?? []
  const mine = heroes.find((hero) => hero.status === 'accepted' && hero.mine) ?? null
  const offer = heroes.find((hero) => hero.status === 'offered' && hero.mine) ?? null
  const accepted = heroes.filter((hero) => hero.status === 'accepted')
  return {
    mine, offer,
    free: accepted.filter((hero) => hero.holder == null),
    taken: accepted.filter((hero) => hero.holder != null),
    canTake: !mine && !offer,
    canRelease: Boolean(mine) && !room.playing,
    canOffer: !mine && !offer,
  }
}

export const inviteLink = (token, origin) => `${origin}/tables/join#${token}`

// Storage can be blocked (private mode); an invite that cannot be remembered is simply not remembered.
export function rememberInvite(token, storage = globalThis.localStorage) {
  try { storage.setItem(INVITE_KEY, token) } catch { /* Nothing to remember on this device. */ }
}
export function forgetInvite(storage = globalThis.localStorage) {
  try { storage.removeItem(INVITE_KEY) } catch { /* Nothing was remembered. */ }
}
export function pendingInvite(storage = globalThis.localStorage) {
  try {
    const value = storage.getItem(INVITE_KEY)
    return value ? readSharedLink('#' + value) : null
  } catch { return null }
}

// Where a sign-in may send the player back to: only known in-app screens.
const UUID = '[\\da-f]{8}-(?:[\\da-f]{4}-){3}[\\da-f]{12}'
const RETURN_PATH = new RegExp(`^/(?:dm-helper|tables|tables/join#${UUID}|tables/${UUID}(?:\\?hero=${UUID})?)$`, 'i')
export const returnPathAllowed = (path) =>
  typeof path === 'string' && (RETURN_PATH.test(path) || /^\/realm[\w/-]*$/.test(path))

const JOIN_FALLBACK = 'Could not join this table. Try again.'
export function joinMessage(error) {
  const message = String(error?.message ?? '')
  return /no longer valid|full|run this table/.test(message) ? message : JOIN_FALLBACK
}

// A room read that failed: answers that will not change by asking again, or a dropped connection.
export function readFailure(failure) {
  const message = String(failure?.message ?? '').trim()
  return message === 'Sign in to open this table.' ? 'signed-out' : message === 'Table unavailable.' ? 'unavailable' : 'offline'
}

const FALLBACK = 'Something went wrong. Try again.'
const TECHNICAL = /schema cache|function|violates|syntax|jwt|fetch|network/i
// Server messages are plain sentences; anything that reads like plumbing becomes one calm line.
export function plainError(failure, fallback = FALLBACK) {
  const message = String(failure?.message ?? '').trim()
  return !message || TECHNICAL.test(message) ? fallback : message
}

export const roomSyncEnabled =({ user, ready, roomId, configured, preview }) =>
  Boolean(user && ready && roomId && configured && !preview)

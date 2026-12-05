// Persistent table rooms: RPC wrappers plus the pure helpers the room screens use.
// Loads the Supabase client lazily and touches no browser globals at module load.
import { applyCampaignSheets, campaignSheetFromHero, safeRoomSheet } from './campaign-characters.js'
import { readSharedLink } from './table-sharing.js'

// Lives next to validateSheet's other campaign helpers; exported here for the room screens.
export { safeRoomSheet }

const INVITE_KEY = 'dnd-companion:pending-room-invite:v1'
const DM_INVITE_KEY = 'dnd-companion:pending-dm-invite:v1'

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
export async function offerRoomHero(roomId, sheet) {
  const shared = safeRoomSheet(sheet)
  if (!shared) throw new Error('That character cannot be offered.')
  return rpc('offer_room_hero', { p_room: roomId, p_sheet: shared })
}

const heroesOf = (room) => Array.isArray(room?.heroes) ? room.heroes.filter((hero) => hero && typeof hero === 'object') : []

// Only heroes whose sheet reads cleanly are synced into a session.
export function roomRows(room) {
  return heroesOf(room).flatMap((hero) => {
    const sheet = hero.status === 'accepted' && hero.sheet ? safeRoomSheet(hero.sheet) : null
    return sheet ? [{ id: hero.id, hero_id: hero.heroId, sheet, revision: hero.revision,
      level_awarded: hero.levelAwarded, claimed: hero.holder != null }] : []
  })
}

// A room as read from the server, with every shared sheet cleaned. A sheet that cannot be read is
// dropped and the hero is marked, so lists show it by name only.
export function readableRoom(room) {
  if (!room || typeof room !== 'object') return room ?? null
  return { ...room, members: Array.isArray(room.members) ? room.members : [],
    heroes: heroesOf(room).map((hero) => {
      const name = typeof hero.name === 'string' && hero.name ? hero.name : 'Unnamed character'
      if (hero.sheet === undefined) return { ...hero, name }
      const sheet = safeRoomSheet(hero.sheet)
      if (sheet) return { ...hero, name, sheet }
      const { sheet: _unreadable, ...rest } = hero
      return { ...rest, name, unreadable: true }
    }) }
}
export const UNREADABLE_SHEET = "This character's sheet could not be read."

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
export const dmInvitePath = (runId) => `/dm-helper?run=${runId}&invite=1`

// An invite whose date has passed. A missing or unreadable date is left to the server to judge.
export function inviteExpired(invite, now = Date.now()) {
  const until = Date.parse(invite?.expiresAt ?? '')
  return Number.isFinite(until) && until <= now
}

// The DM's tables for a session: the one already playing it, and every table this session could use.
export function tablesForRun(rooms, runId) {
  const choices = Array.isArray(rooms) ? rooms.filter((room) => room?.role === 'dm') : []
  return { connected: (runId && choices.find((room) => room.runId === runId)) || null, choices }
}

// Whether a session's table is known to be playing this session: 'live', 'checking' (first read
// pending), 'off' (moved on, gone, or not reachable from here) or 'none' (no table).
export function roomLinkState({ roomId, runId, room, missing, enabled }) {
  if (!roomId) return 'none'
  if (!enabled || missing) return 'off'
  if (!room) return 'checking'
  return room.runId === runId ? 'live' : 'off'
}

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

// Account emails can open a fresh tab, so history state alone cannot carry the DM's session.
export function rememberDmInvite(runId, storage = globalThis.localStorage) {
  try { storage.setItem(DM_INVITE_KEY, JSON.stringify({ runId, until: Date.now() + 24 * 60 * 60 * 1000 })) } catch { /* Continue without a return path. */ }
}
export function forgetDmInvite(storage = globalThis.localStorage) {
  try { storage.removeItem(DM_INVITE_KEY) } catch { /* Storage is optional. */ }
}
export function pendingDmInvite(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(DM_INVITE_KEY))
    return saved?.until > Date.now() ? readSharedLink(`#${saved.runId}`) : null
  } catch { return null }
}

// Where a sign-in may send the player back to: only known in-app screens.
const UUID = '[\\da-f]{8}-(?:[\\da-f]{4}-){3}[\\da-f]{12}'
const RETURN_PATH = new RegExp(`^/(?:dm-helper(?:\\?run=${UUID}&invite=1)?|tables|tables/join#${UUID}|tables/${UUID}(?:\\?hero=${UUID})?)$`, 'i')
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

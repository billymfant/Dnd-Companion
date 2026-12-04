import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../realm/AuthProvider.jsx'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { saveCampaignCharacter } from './campaign-characters.js'
import { plainError, readableRoom, readFailure, readTableRoom, roomLinkState, roomRows, roomSyncEnabled } from './rooms.js'

const POLL_MS = 2500
const SYNC_ERROR = 'Could not reach the table. Retrying…'
// Only the server's own "no such table for you" answer; a lost sign-in reads as a sync error.
const isMissing = (failure) => readFailure(failure) === 'unavailable'

// Polls the run's table room while the DM is signed in and the cloud is on. Nothing runs otherwise.
export default function useTableRoom({ roomId, runId, onSync }) {
  const { user, ready } = useAuth()
  const enabled = roomSyncEnabled({ user, ready, roomId, configured: isSupabaseConfigured, preview: isLocalPreview })
  const [room, setRoom] = useState(null)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState('')
  const current = useRef([])
  const queue = useRef(Promise.resolve())
  const writes = useRef(0)
  const generation = useRef(0)
  const latest = useRef({ onSync, runId, roomId, enabled })
  latest.current = { onSync, runId, roomId, enabled }

  const rowsOf = (next) => next?.runId === latest.current.runId ? roomRows(next) : []

  function receive(read, sync = true) {
    const next = readableRoom(read)
    const rows = rowsOf(next)
    const changed = rows.filter((row) => row.revision !== current.current.find(({ id }) => id === row.id)?.revision)
    current.current = rows
    setRoom(next)
    if (sync && changed.length) latest.current.onSync(changed)
  }

  useEffect(() => {
    current.current = []
    setRoom(null)
    setMissing(false)
    setError('')
    if (!enabled) return
    let active = true
    let timer
    // Keeps polling even when the table reads as missing, so the panel recovers by itself.
    async function refresh() {
      try {
        if (writes.current === 0) {
          const started = generation.current
          const next = await readTableRoom(roomId)
          // A write that started (and maybe finished) during this read makes the response stale.
          if (active && writes.current === 0 && generation.current === started) {
            receive(next)
            setMissing(false)
            setError('')
          }
        }
      } catch (failure) {
        if (active) fail(failure)
      } finally {
        if (active) timer = window.setTimeout(refresh, POLL_MS)
      }
    }
    refresh()
    return () => { active = false; window.clearTimeout(timer) }
  }, [enabled, roomId, runId])

  function fail(failure) {
    if (isMissing(failure)) {
      setMissing(true)
      setRoom(null)
      setError('')
      current.current = []
    } else setError(SYNC_ERROR)
  }

  function changeHero(heroId, update) {
    if (!enabled || !current.current.some(({ hero_id }) => hero_id === heroId)) return
    generation.current++
    writes.current++
    queue.current = queue.current.then(async () => {
      const row = current.current.find(({ hero_id }) => hero_id === heroId)
      if (!row) return
      const sheet = update(row.sheet)
      const revision = await saveCampaignCharacter(row, sheet)
      current.current = current.current.map((item) => item.id === row.id ? { ...item, sheet, revision } : item)
      setError('')
    }).catch(async (failure) => {
      setError(plainError(failure))
      try {
        const fresh = await readTableRoom(latest.current.roomId)
        receive(fresh, false)
        latest.current.onSync(rowsOf(readableRoom(fresh)))
      } catch { /* The next poll will retry. */ }
    }).finally(() => { writes.current-- })
  }

  // Runs one RPC, then reads the room again so the panel shows the result at once.
  async function act(fn) {
    generation.current++
    writes.current++
    try {
      const result = await fn()
      await refresh()
      return result
    } finally { writes.current-- }
  }

  async function refresh() {
    if (!latest.current.enabled) return null
    try {
      const next = await readTableRoom(latest.current.roomId)
      receive(next)
      setMissing(false)
      setError('')
      return next
    } catch (failure) {
      fail(failure)
      return null
    }
  }

  if (!enabled) return { enabled: false, room: null, rows: [], error: '', missing: false, link: roomLinkState({ roomId, runId, enabled }), act, changeHero, refresh }
  const shownRoom = missing ? null : room
  return { enabled, room: shownRoom, rows: rowsOf(shownRoom), error, missing,
    link: roomLinkState({ roomId, runId, room: shownRoom, missing, enabled }), act, changeHero, refresh }
}

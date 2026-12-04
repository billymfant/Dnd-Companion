import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../realm/AuthProvider.jsx'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { saveCampaignCharacter } from './campaign-characters.js'
import { readTableRoom, roomRows, roomSyncEnabled } from './rooms.js'

const POLL_MS = 2500
const SYNC_ERROR = 'Could not reach the table. Retrying…'
const isMissing = (failure) => /unavailable/i.test(String(failure?.message ?? ''))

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
  const latest = useRef({ onSync, runId, roomId })
  latest.current = { onSync, runId, roomId }

  const rowsOf = (next) => next?.runId === latest.current.runId ? roomRows(next) : []

  function receive(next, sync = true) {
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
    async function refresh() {
      let stop = false
      try {
        if (writes.current === 0) {
          const next = await readTableRoom(roomId)
          if (active && writes.current === 0) {
            receive(next)
            setMissing(false)
            setError('')
          }
        }
      } catch (failure) {
        if (!active) return
        if (isMissing(failure)) {
          stop = true
          setMissing(true)
          setRoom(null)
          current.current = []
        } else setError(SYNC_ERROR)
      } finally {
        if (active && !stop) timer = window.setTimeout(refresh, POLL_MS)
      }
    }
    refresh()
    return () => { active = false; window.clearTimeout(timer) }
  }, [enabled, roomId, runId])

  function changeHero(heroId, update) {
    if (!enabled || !current.current.some(({ hero_id }) => hero_id === heroId)) return
    writes.current++
    queue.current = queue.current.then(async () => {
      const row = current.current.find(({ hero_id }) => hero_id === heroId)
      if (!row) return
      const sheet = update(row.sheet)
      const revision = await saveCampaignCharacter(row, sheet)
      current.current = current.current.map((item) => item.id === row.id ? { ...item, sheet, revision } : item)
      setError('')
    }).catch(async (failure) => {
      setError(failure.message)
      try {
        const fresh = await readTableRoom(latest.current.roomId)
        receive(fresh, false)
        latest.current.onSync(rowsOf(fresh))
      } catch { /* The next poll will retry. */ }
    }).finally(() => { writes.current-- })
  }

  // Runs one RPC, then reads the room again so the panel shows the result at once.
  async function act(fn) {
    writes.current++
    try {
      const result = await fn()
      await refresh()
      return result
    } finally { writes.current-- }
  }

  async function refresh() {
    if (!enabled) return null
    try {
      const next = await readTableRoom(latest.current.roomId)
      receive(next)
      setMissing(false)
      setError('')
      return next
    } catch (failure) {
      if (isMissing(failure)) { setMissing(true); setRoom(null); current.current = [] }
      else setError(SYNC_ERROR)
      return null
    }
  }

  if (!enabled) return { enabled: false, room: null, rows: [], error: '', missing: false, act, changeHero, refresh }
  const shownRoom = missing ? null : room
  return { enabled, room: shownRoom, rows: rowsOf(shownRoom), error, missing, act, changeHero, refresh }
}

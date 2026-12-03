import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../realm/AuthProvider.jsx'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { listCampaignCharacters, manageCampaignCharacter, saveCampaignCharacter, seedCampaignCharacters } from './campaign-characters.js'

export default function useCampaignParty({ runId, title, party, onSync }) {
  const { user, ready } = useAuth()
  const enabled = Boolean(ready && user && isSupabaseConfigured && !isLocalPreview)
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const current = useRef([])
  const queue = useRef(Promise.resolve())
  const writes = useRef(0)
  const latest = useRef({ party, onSync })
  latest.current = { party, onSync }

  function receive(next, sync = true) {
    const changed = next.filter((row) => row.revision !== current.current.find(({ id }) => id === row.id)?.revision)
    current.current = next
    setRows(next)
    if (sync && changed.length) latest.current.onSync(changed)
  }

  useEffect(() => {
    if (!enabled) return
    let active = true
    let timer
    let seeded = false
    async function refresh() {
      try {
        if (!seeded) {
          await seedCampaignCharacters(runId, title, latest.current.party)
          seeded = true
        }
        if (writes.current === 0) {
          const next = await listCampaignCharacters(runId)
          if (active && writes.current === 0) receive(next)
        }
      } catch {
        if (active) setError('Campaign character sync is unavailable. Check the hosted setup and retry.')
      } finally {
        if (active) timer = window.setTimeout(refresh, 2500)
      }
    }
    refresh()
    return () => { active = false; window.clearTimeout(timer) }
  }, [enabled, runId, title])

  function changeHero(heroId, update) {
    if (!current.current.some(({ hero_id }) => hero_id === heroId)) return
    writes.current++
    queue.current = queue.current.then(async () => {
      const row = current.current.find(({ hero_id }) => hero_id === heroId)
      if (!row) return
      const sheet = update(row.sheet)
      const revision = await saveCampaignCharacter(row, sheet)
      receive(current.current.map((item) => item.id === row.id ? { ...item, sheet, revision } : item), false)
      setError('')
    }).catch(async (failure) => {
      setError(failure.message)
      try {
        const fresh = await listCampaignCharacters(runId)
        receive(fresh, false)
        latest.current.onSync(fresh)
      } catch { /* The next poll will retry. */ }
    }).finally(() => { writes.current-- })
  }

  async function manage(row, action) {
    writes.current++
    try {
      const result = await manageCampaignCharacter(row.id, action)
      const next = await listCampaignCharacters(runId)
      receive(next)
      setError('')
      return result
    } finally { writes.current-- }
  }

  return { enabled, rows, error, manage, changeHero }
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { friendlyError, loadRealm, touchRealm } from './api.js'

export function useRealm(id, userId) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [unseen, setUnseen] = useState(false)
  const captured = useRef(false)
  const alive = useRef(true)
  const running = useRef(null)
  const refresh = useCallback(async () => {
    if (running.current) return running.current
    const work = (async () => {
      try {
        const next = await loadRealm(id)
        if (!alive.current) return
        if (!captured.current) {
          const me = next.members.find(m => m.user_id === userId)
          setUnseen(Boolean(me?.last_read_sequence && next.events.some(e => e.id > me.last_read_sequence && e.kind === 'spirit')))
          captured.current = true
        }
        setData(next); setError('')
        return next
      } catch (e) { if (alive.current) setError(friendlyError(e)) }
      finally { if (alive.current) setLoading(false); running.current = null }
    })()
    running.current = work
    return work
  }, [id, userId])
  useEffect(() => {
    alive.current = true; captured.current = false; setData(null); setLoading(true)
    refresh()
    let debounce
    const schedule = () => { clearTimeout(debounce); debounce = setTimeout(refresh, 200) }
    let channel = supabase.channel(`realm-${id}-${crypto.randomUUID()}`)
    for (const table of ['realms','realm_members','realm_heroes','realm_events']) channel = channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `${table === 'realms' ? 'id' : 'realm_id'}=eq.${id}` }, schedule)
    channel.subscribe(status => { if (status === 'SUBSCRIBED') refresh() })
    const pulse = () => { touchRealm(id, document.visibilityState === 'visible').catch(() => {}); refresh() }
    pulse()
    const interval = setInterval(pulse, 35000)
    document.addEventListener('visibilitychange', pulse)
    return () => { alive.current = false; clearTimeout(debounce); clearInterval(interval); document.removeEventListener('visibilitychange', pulse); supabase.removeChannel(channel); touchRealm(id, false).catch(() => {}) }
  }, [id, refresh])
  const markRead = useCallback((sequence) => { setUnseen(false); touchRealm(id, true, sequence).catch(() => {}) }, [id])
  return { data, error, loading, refresh, unseen, markRead }
}

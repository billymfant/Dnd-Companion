import { useEffect, useRef, useState, useCallback } from 'react'
import { aiRequest, submitCommand } from '../lib/ai.js'

export function useAICampaign(membership) {
  const [campaign, setCampaign] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [connected, setConnected] = useState(false)
  const active = useRef(membership?.token)
  active.current = membership?.token
  const accept = useCallback((value, token) => {
    if (active.current !== token) return
    setCampaign(old => !old || old.id !== value.id || value.revision >= old.revision ? value : old)
    setConnected(true)
  }, [])
  const refresh = useCallback(async () => {
    if (!membership) return
    try {
      const value = await aiRequest(`/campaigns/${membership.campaignId}`, {}, membership)
      accept(value, membership.token)
    } catch (e) { if (active.current === membership.token) { setConnected(false); setError(e.message) } }
  }, [membership, accept])
  useEffect(() => {
    setCampaign(null); setError(''); setConnected(false)
    if (!membership) return
    let stopped = false, timer
    async function poll() {
      await refresh()
      if (!stopped) timer = setTimeout(poll, 1500)
    }
    poll()
    return () => { stopped = true; clearTimeout(timer) }
  }, [refresh, membership])
  async function command(value) {
    setSending(true); setError('')
    try {
      const result = await submitCommand(membership, value)
      accept(result, membership.token)
      return true
    } catch (e) { setError(e.message); await refresh(); return false }
    finally { setSending(false) }
  }
  return { campaign, error, sending, connected, command, refresh, clearError: () => setError('') }
}

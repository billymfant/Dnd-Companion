import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { useAuth } from '../realm/AuthProvider.jsx'
import { manageTableRoom } from './rooms.js'
import { makeSharedView, manageLiveTable, publishTargets } from './table-sharing.js'

export default function LiveTableShare({ runId, scene, board, roomId = null }) {
  const { user, ready } = useAuth()
  const available = isSupabaseConfigured && !isLocalPreview
  const [room, setRoom] = useState(null)
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmStop, setConfirmStop] = useState(false)
  const [shownTitle, setShownTitle] = useState('')

  useEffect(() => {
    if (!available || !user) return
    let active = true
    setPending('status')
    manageLiveTable(runId, 'status').then((current) => {
      if (active) setRoom(current)
    }).catch(() => {
      if (active) setError('Could not check the live table. Try starting it again.')
    }).finally(() => {
      if (active) setPending('')
    })
    return () => { active = false }
  }, [available, user?.id, runId])

  async function change(action, view) {
    setPending(action)
    setError('')
    setNotice('')
    try {
      const current = await manageLiveTable(runId, action, view)
      setRoom(current)
      if (action === 'publish' && !current) setError('This link has expired. Start a new live table.')
      if (action === 'stop') setConfirmStop(false)
    } catch (failure) {
      const detail = /schema cache|could not find the function/i.test(failure.message)
      setError(detail ? 'Live sharing hasn’t been set up on this deployment.' : 'Could not update the live table. Try again.')
    } finally { setPending('') }
  }

  const targets = publishTargets({ roomId, anonymous: Boolean(room) })
  const expired = 'This link has expired. Start a new live table.'
  const linkFailed = (failure) => /schema cache|could not find the function/i.test(failure.message)
    ? 'Live sharing hasn’t been set up on this deployment.' : 'Could not update the live table. Try again.'

  // Sends one view to every target; a failure on one never hides the other's success.
  async function publish(view) {
    setPending('publish')
    setError('')
    setNotice('')
    const results = await Promise.allSettled(targets.map(async (target) => {
      if (target === 'room') return manageTableRoom(roomId, 'publish', view)
      const current = await manageLiveTable(runId, 'publish', view)
      setRoom(current)
      if (!current) throw new Error(expired)
    }))
    if (results.some(({ status }) => status === 'fulfilled')) setShownTitle(view.title)
    setError(results.flatMap((result, index) => result.status === 'fulfilled' ? [] :
      [targets[index] === 'room' ? 'Could not update the table. Try again.' :
        result.reason.message === expired ? expired : linkFailed(result.reason)]).join(' '))
    setPending('')
  }

  const playerLink = room && new URL(`/table/live#${room.token}`, window.location.origin).href

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(playerLink)
      setNotice('Player link copied.')
    } catch {
      setNotice('Open the player view and copy its address.')
    }
  }

  return <section className="grid gap-2 rounded-lg border border-panel-2 bg-panel p-3" aria-label="Live player link">
    <h3 className="text-lg text-gold">Live player link</h3>
    {!available ? <p className="text-sm text-muted">Remote sharing is available on the hosted app with Supabase configured.</p> :
      !ready ? <p role="status">Checking your sign-in…</p> :
      !user ? <Link className="sr-secondary justify-self-start" to="/account" state={{ from: '/dm-helper' }}>Sign in to share a live table</Link> :
      <>
        {targets.length > 0 && <>
          <p className="text-sm text-muted">{targets.includes('room')
            ? ((shownTitle || room?.title) ? `Players at your table are seeing ${shownTitle || room?.title}.` : 'Players at your table are waiting for you to share a location.')
            : room.title ? `Players are seeing ${room.title}.` : 'Players are waiting for you to share a location.'}</p>
          <div className="flex flex-wrap gap-2">
            {scene && <button type="button" className="dm-control" disabled={Boolean(pending) || confirmStop}
              onClick={() => publish(makeSharedView(scene))}>Show to players</button>}
            {board && <button type="button" className="dm-control" disabled={Boolean(pending) || confirmStop}
              onClick={() => publish(makeSharedView({ ...scene, ...board }))}>Show board to players</button>}
          </div>
        </>}
        {roomId && <h4 className="text-base text-gold">Link for a shared screen (no sign-in)</h4>}
        {!room ? <div>
          <button type="button" className="dm-control" disabled={Boolean(pending)} onClick={() => change('start')}>
            {pending === 'start' ? 'Starting…' : 'Share live table'}
          </button>
        </div> : <>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="dm-control" onClick={copyLink}>Copy player link</button>
            <a className="dm-control" href={playerLink} target="_blank" rel="noopener noreferrer">Open player view ↗</a>
            {!confirmStop && <button type="button" className="dm-control" disabled={Boolean(pending)}
              onClick={() => setConfirmStop(true)}>Stop sharing</button>}
          </div>
          {confirmStop && <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Stop sharing?">
            <p>Stopping sharing turns off this player link.</p>
            <button type="button" className="dm-control" disabled={Boolean(pending)} onClick={() => change('stop')}>Turn off link</button>
            <button type="button" className="dm-control" disabled={Boolean(pending)} onClick={() => setConfirmStop(false)}>Keep sharing</button>
          </div>}
        </>}
      </>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
  </section>
}

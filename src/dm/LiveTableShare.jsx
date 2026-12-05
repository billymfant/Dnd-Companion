import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { useAuth } from '../realm/AuthProvider.jsx'
import { dmInvitePath, manageTableRoom } from './rooms.js'
import { makeSharedView, manageLiveTable, publishTargets } from './table-sharing.js'

// roomLink says whether the session's table is playing this session ('live'); only then does it get the view.
export default function LiveTableShare({ runId, scene, board, roomId = null, roomLink = 'none', roomView, preferBoard }) {
  const { user, ready } = useAuth()
  const available = isSupabaseConfigured && !isLocalPreview
  const [room, setRoom] = useState(null)
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmStop, setConfirmStop] = useState(false)
  const [published, setPublished] = useState(null)

  const roomTitle = roomView?.title
  const roomKind = roomView?.kind
  useEffect(() => { setPublished(null) }, [roomId, roomLink, roomTitle, roomKind])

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

  const linkFailed = (failure) => /schema cache|could not find the function/i.test(failure.message)
    ? 'Live sharing hasn’t been set up on this deployment.' : 'Could not update the live table. Try again.'

  async function change(action, view) {
    setPending(action)
    setError('')
    setNotice('')
    try {
      const current = await manageLiveTable(runId, action, view)
      setRoom(current)
      if (action === 'stop') setConfirmStop(false)
    } catch (failure) {
      setError(linkFailed(failure))
    } finally { setPending('') }
  }

  const targets = publishTargets({ roomId, roomLive: roomLink === 'live', anonymous: Boolean(room) })
  const roomAdrift = Boolean(roomId) && roomLink === 'off'
  const expired = 'This link has expired. Start a new live table.'

  // Sends one view to every target; a failure on one never hides the other's success.
  async function publish(view) {
    setPending(view.kind)
    setError('')
    setNotice('')
    const results = await Promise.allSettled(targets.map(async (target) => {
      if (target === 'room') return manageTableRoom(roomId, 'publish', view)
      const current = await manageLiveTable(runId, 'publish', view)
      setRoom(current)
      if (!current) throw new Error(expired)
    }))
    if (targets.includes('room') && results[targets.indexOf('room')].status === 'fulfilled') setPublished(view)
    setError(results.flatMap((result, index) => result.status === 'fulfilled' ? [] :
      [targets[index] === 'room' ? 'Could not update the table. Try again.' :
        result.reason.message === expired ? expired : linkFailed(result.reason)]).join(' '))
    setPending('')
  }

  const playerLink = room && new URL(`/table/live#${room.token}`, window.location.origin).href
  const tableLive = targets.includes('room')
  const visibleView = tableLive ? published ?? roomView : room?.view
  const visibleTitle = visibleView?.title ?? (!tableLive ? room?.title : null)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(playerLink)
      setNotice('Spectator link copied.')
    } catch {
      setNotice('Open the spectator screen and copy its address.')
    }
  }

  return <section className="dm-sharing" aria-label="Share with players">
    {targets.length > 0 && <>
      <p className="dm-sharing-status" role="status">{pending === 'scene' || pending === 'board' ? 'Updating player view…' : visibleTitle
        ? <>Showing <strong>{visibleTitle}</strong>{visibleView?.kind === 'board' && ' · board'}</>
        : 'Player view waiting'}</p>
      <div className="dm-sharing-actions">
        {scene && <button type="button" className={preferBoard ? 'dm-control' : 'dm-control dm-share-primary'} disabled={Boolean(pending) || confirmStop} aria-busy={pending === 'scene'}
          onClick={() => publish(makeSharedView(scene))}>Show to players</button>}
        {board && <button type="button" className={preferBoard ? 'dm-control dm-share-primary' : 'dm-control'} disabled={Boolean(pending) || confirmStop} aria-busy={pending === 'board'}
          onClick={() => publish(makeSharedView({ ...scene, ...board, kind: 'board' }))}>Show board to players</button>}
      </div>
    </>}
    <details className="dm-sharing-menu">
      <summary className="dm-control">{targets.length ? 'Links' : 'Share with players'}</summary>
      <div className="dm-sharing-options">
        {!available ? <p>Remote sharing is available on the hosted app with Supabase configured.</p> :
          !ready ? <p role="status">Checking your sign-in…</p> :
          !user ? <Link className="sr-secondary justify-self-start" to="/account" state={{ from: dmInvitePath(runId), guestRunId: runId }}>Sign in to share with players</Link> : <>
            {roomAdrift && <p>Open the linked table from Party to share with its players.</p>}
            <p className="text-sm text-muted">Spectators can open this link without signing in.</p>
            {room ? <div className="flex flex-wrap gap-2">
              <button type="button" className="dm-control" onClick={copyLink}>Copy spectator link</button>
              <a className="dm-control" href={playerLink} target="_blank" rel="noopener noreferrer">Open spectator screen ↗</a>
              {!confirmStop && <button type="button" className="dm-control" disabled={Boolean(pending)} onClick={() => setConfirmStop(true)}>Stop sharing</button>}
            </div> : <button type="button" className="dm-control justify-self-start" disabled={Boolean(pending)} aria-busy={pending === 'start'} onClick={() => change('start')}>
              {pending === 'start' ? 'Starting…' : 'Create spectator link'}
            </button>}
            {confirmStop && <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Stop sharing?">
              <p>Stopping sharing turns off this spectator link.</p>
              <button type="button" className="dm-control" disabled={Boolean(pending)} aria-busy={pending === 'stop'} onClick={() => change('stop')}>Turn off link</button>
              <button type="button" className="dm-control" disabled={Boolean(pending)} onClick={() => setConfirmStop(false)}>Keep sharing</button>
            </div>}
          </>}
        {notice && <p role="status">{notice}</p>}
      </div>
    </details>
    {error && <p className="dm-sharing-feedback" role="alert">{error}</p>}
  </section>
}

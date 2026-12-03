import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Board from '../dm/Board.jsx'
import { makeSharedView, readLiveTable, readSharedLink } from '../dm/table-sharing.js'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'

export default function LivePlayerTable() {
  const { hash } = useLocation()
  const token = readSharedLink(hash)
  return <PlayerView key={token} token={token} />
}

function PlayerView({ token }) {
  const [room, setRoom] = useState(undefined)
  const [offline, setOffline] = useState(false)
  const available = isSupabaseConfigured && !isLocalPreview

  useEffect(() => {
    if (!token || !available) return
    let active = true
    let timer
    async function refresh() {
      try {
        const next = await readLiveTable(token)
        if (active) { setRoom(next); setOffline(false) }
      } catch {
        if (active) setOffline(true)
      } finally {
        if (active) timer = window.setTimeout(refresh, 2000)
      }
    }
    refresh()
    return () => { active = false; window.clearTimeout(timer) }
  }, [token, available])

  if (!token || room === null) return <main className="player-table"><h1>This link is closed</h1><p>Ask your DM for a current player link.</p></main>
  if (!available) return <main className="player-table"><h1>Live sharing is unavailable on this site</h1></main>
  if (!room?.view) return <main className="player-table" role="status">
    <h1>{offline ? 'Reconnecting to your table…' : 'Waiting for the DM to share a location'}</h1>
  </main>

  const { campaignTitle, title, readAloud, picture, board, boardState } = room.view
  const view = makeSharedView({ campaignTitle, title, readAloud, picture, board, saved: boardState })
  return <main className="player-table">
    <header aria-live="polite">
      <p className="text-sm text-muted">{view.campaignTitle}</p>
      <h1>{view.title}</h1>
    </header>
    {offline && <p role="status">Reconnecting… Showing the last received view.</p>}
    {view.kind === 'board' ? <Board key={view.board} url={view.board} title={view.title} saved={view.boardState} /> : <>
      {view.picture && <img className="dm-scene-art" src={view.picture} alt={`Illustration of ${view.title}`} />}
      {view.readAloud && <blockquote>{view.readAloud}</blockquote>}
    </>}
  </main>
}

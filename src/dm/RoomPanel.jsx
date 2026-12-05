import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import DeleteControl from '../components/DeleteControl.jsx'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { useAuth } from '../realm/AuthProvider.jsx'
import { field } from './PartyPanel.jsx'
import { RoomInvite, RoomMembers, RoomOffers } from './RoomPanelParts.jsx'
import { attachTableRoom, createTableRoom, dmInvitePath, listTableRooms, manageTableRoom, plainError, tablesForRun } from './rooms.js'

const box = 'grid gap-3 rounded-lg border border-panel-2 bg-panel p-3'

// The DM is told when the migrations are missing; everything else uses the shared mapping.
function plain(failure, fallback) {
  if (/schema cache|could not find the function/i.test(String(failure?.message ?? ''))) return 'Table rooms haven’t been set up on this deployment.'
  return plainError(failure, fallback)
}

// The DM's side of a table room: create or reattach it, invite players, manage who holds which hero.
export default function RoomPanel({ roomId, runId, title, party, onRoom, shared }) {
  const { user, ready } = useAuth()
  const [name, setName] = useState(title ?? '')
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [disconnecting, setDisconnecting] = useState(false)
  const [tables, setTables] = useState(null)
  const [tablesError, setTablesError] = useState(false)
  const [choice, setChoice] = useState('')
  const inFlight = useRef(false)
  const busy = Boolean(pending)
  // A table that reads again clears a half-made disconnect choice.
  useEffect(() => { if (!shared.missing) setDisconnecting(false) }, [shared.missing])
  // Without a table, look once for the DM's tables: this session may already have one (an upgrade,
  // a failed connect at start, a disconnect), or the DM may want to bring an existing table.
  const looking = isSupabaseConfigured && !isLocalPreview && ready && Boolean(user) && !roomId
  useEffect(() => {
    setTables(null)
    setTablesError(false)
    if (!looking) return undefined
    let active = true
    listTableRooms().then((list) => { if (active) setTables(list ?? []) }, () => { if (active) setTablesError(true) })
    return () => { active = false }
  }, [looking, user?.id, runId])

  // One action at a time, so a fast second click (a second delete, say) is never sent.
  async function run(key, fn, after) {
    if (inFlight.current) return false
    inFlight.current = true
    setPending(key)
    setError('')
    setNotice('')
    try {
      const result = await (after ? fn() : shared.act(fn))
      if (after) await after(result)
      return true
    } catch (failure) {
      setError(plain(failure, 'Could not update the table. Try again.'))
      return false
    } finally {
      inFlight.current = false
      setPending('')
    }
  }

  const room = shared.room
  const { connected, choices } = tablesForRun(tables, runId)
  const picked = choices.some(({ id }) => id === choice) ? choice : choices[0]?.id
  let body
  if (!isSupabaseConfigured || isLocalPreview) body = <p className="text-sm text-muted">Open the hosted app to invite players to a table.</p>
  else if (!ready) body = <p role="status">Checking your sign-in…</p>
  else if (!user) body = <>
    <p>Sign in to create a table invite so players can join and claim a hero.</p>
    <Link className="sr-secondary justify-self-start" to="/account" state={{ from: dmInvitePath(runId), guestRunId: runId }}>Sign in to invite players</Link>
  </>
  else if (!roomId && connected) body = <div className="grid gap-2">
    <p>This session already has a table: {connected.name}.</p>
    <button type="button" className="dm-control justify-self-start" onClick={() => onRoom(connected.id)}>Connect</button>
  </div>
  else if (!roomId) body = <>
    <form className="grid gap-2" onSubmit={(event) => {
      event.preventDefault()
      run('create', () => createTableRoom(name.trim() || title, runId, title, party), (id) => onRoom(id))
    }}>
      <label className="grid gap-1 text-sm">Table name
        <input className={field} value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
      </label>
      <button type="submit" className="dm-control justify-self-start" disabled={busy}>
        {pending === 'create' ? 'Creating…' : 'Create a table room'}
      </button>
    </form>
    {!tables && <p role="status" className="text-sm text-muted">{tablesError ? 'Could not load existing tables.' : 'Checking for existing tables…'}</p>}
    {choices.length > 0 && <form className="grid gap-2" onSubmit={(event) => {
      event.preventDefault()
      const id = picked
      run('connect', () => attachTableRoom(id, runId, title, party), () => onRoom(id))
    }}>
      <label className="grid gap-1 text-sm">Use an existing table
        <select className={field} value={picked} disabled={busy} onChange={(event) => setChoice(event.target.value)}>
          {choices.map((table) => <option key={table.id} value={table.id}>
            {table.campaignTitle ? `${table.name} · ${table.campaignTitle}` : table.name}</option>)}
        </select>
      </label>
      <p className="text-sm text-muted">Its players stay. The table follows this session from now on.</p>
      <button type="submit" className="dm-control justify-self-start" disabled={busy}>
        {pending === 'connect' ? 'Connecting…' : 'Connect'}
      </button>
    </form>}
  </>
  else if (shared.missing) body = <>
    <p role="status">This table belongs to another account or was deleted.</p>
    {!disconnecting ? <button type="button" className="dm-control justify-self-start"
      onClick={() => setDisconnecting(true)}>Disconnect this session</button> :
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Disconnect this session?">
        <p>This session will stop syncing with that table. The table and its heroes are not deleted.</p>
        <button type="button" className="dm-control" onClick={() => {
          setDisconnecting(false)
          onRoom(null)
        }}>Disconnect</button>
        <button type="button" className="dm-control" onClick={() => setDisconnecting(false)}>Keep trying</button>
      </div>}
  </>
  else if (!room) body = <p role="status">Opening the table…</p>
  else if (room.runId !== runId) body = <>
    <p role="status">This table has moved on to {room.campaignTitle}.</p>
    <button type="button" className="dm-control justify-self-start" disabled={busy}
      onClick={() => run('attach', () => attachTableRoom(roomId, runId, title, party))}>
      Use this session for the table again
    </button>
  </>
  else body = <>
    <RoomInvite room={room} busy={busy} run={run} onNotice={setNotice} />
    <RoomMembers room={room} busy={busy} run={run} />
    <RoomOffers room={room} busy={busy} run={run} />
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="dm-control" disabled={busy}
        onClick={() => run('playing', () => manageTableRoom(roomId, room.playing ? 'lobby' : 'start'))}>
        {room.playing ? 'Back to lobby' : 'Start play'}
      </button>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={Boolean(room.shareSheets)} disabled={busy}
          onChange={(event) => run('sheets', () => manageTableRoom(roomId, 'share_sheets', event.target.checked))} />
        Players can see each other's sheets
      </label>
    </div>
    <DeleteControl name={room.name} label="Delete this table" buttonClass="dm-control" className="flex flex-wrap items-center gap-2"
      description="Players lose access to this table and its heroes. Your session stays on this device."
      onDelete={() => run('delete', () => manageTableRoom(roomId, 'delete'), () => onRoom(null))} />
  </>

  return <section className={box} aria-label="Table room">
    <h3 className="text-lg text-gold">{room && room.runId === runId ? room.name : 'Table room'}</h3>
    {body}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
  </section>
}

import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../realm/AuthProvider.jsx'
import { RealmHeader } from '../realm/components.jsx'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import {
  forgetDmInvite, forgetInvite, joinMessage, joinTableRoom, leaveTableRoom, listTableRooms, lobbyState, peekTableRoom,
  readableRoom, readFailure, readTableRoom, rememberInvite, safeRoomSheet, UNREADABLE_SHEET,
} from '../dm/rooms.js'
import { readSharedLink } from '../dm/table-sharing.js'
import { addEntry, readLibrary, writeLibrary } from './companion-library.js'
import RoomHeroSheet from './RoomHeroSheet.jsx'
import { Lobby, TableView } from './TableRoomParts.jsx'

const POLL_MS = 2500
const INVITE_GONE = 'This invite is no longer valid. Ask your DM for a new one.'
const PEEK_FAILED = 'Could not open the invite. Try again.'
// The server's final answers to an invite; anything else may work on a second try.
const DEFINITIVE = /no longer valid|full|run this table/
const COPY_SAVED = 'Saved to your characters on this device. The copy does not change with the table.'
const TABS = [['lobby', 'Lobby'], ['hero', 'My character'], ['table', 'Shared view']]

// /tables, /tables/join#<token> and /tables/:id for signed-in players.
export default function TableRoom() {
  const { user, ready } = useAuth()
  const { id } = useParams()
  const location = useLocation()
  const joining = location.pathname === '/tables/join'
  const token = joining ? readSharedLink(location.hash) : null
  const from = location.pathname + location.search + location.hash
  const available = isSupabaseConfigured && !isLocalPreview

  // A signed-out player keeps the invite through sign-up and email confirmation.
  useEffect(() => {
    if (available && ready && !user && token) {
      forgetDmInvite()
      rememberInvite(token)
    }
  }, [available, ready, user, token])

  return <div className="sr-app">
    <RealmHeader back={id ? '/tables' : '/menu'} />
    {!available ? <main className="sr-main"><p>Tables are available on the hosted app.</p></main> :
      !ready ? <main className="sr-main"><p role="status">Opening your tables…</p></main> :
      !user ? <SignIn from={from} invited={Boolean(token)} /> :
      joining ? <JoinTable key={token} token={token} name={user.user_metadata?.display_name ?? ''} /> :
      id ? <Room key={`${user.id}:${id}`} id={id} from={from} /> :
      <MyTables key={user.id} />}
  </div>
}

function SignIn({ from, invited = false }) {
  return <main className="sr-main space-y-3">
    <h1 className="text-3xl text-gold">{invited ? 'Join your table' : 'Your tables'}</h1>
    {invited && <p>Sign in or create an account to join the table and choose your hero.</p>}
    <div className="flex flex-wrap gap-2">
      <Link className="sr-button" to="/account" state={{ from }}>Sign in to continue</Link>
      {invited && <Link className="sr-secondary" to="/account?mode=register" state={{ from }}>Create an account</Link>}
    </div>
  </main>
}

function JoinTable({ token, name: accountName }) {
  const navigate = useNavigate()
  const [peek, setPeek] = useState(undefined)
  const [name, setName] = useState(accountName.slice(0, 60))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  // A final answer ends the invite; anything else keeps the screen and offers the same step again.
  function fail(failure, text, retry) {
    if (DEFINITIVE.test(String(failure?.message ?? ''))) {
      forgetInvite()
      setError({ text: joinMessage(failure) })
    } else setError({ text, retry })
  }
  const peekAgain = () => { setError(null); setAttempt((count) => count + 1) }

  useEffect(() => {
    let active = true
    if (!token) { fail(new Error(INVITE_GONE)); return undefined }
    peekTableRoom(token).then((next) => {
      if (!active) return
      if (next) setPeek(next)
      else fail(new Error(INVITE_GONE))
    }, (failure) => { if (active) fail(failure, PEEK_FAILED, 'peek') })
    return () => { active = false }
  }, [token, attempt])

  async function join() {
    setBusy(true)
    setError(null)
    try {
      const id = await joinTableRoom(token, name.trim())
      forgetInvite()
      navigate(`/tables/${id}`, { replace: true })
    } catch (failure) {
      fail(failure, joinMessage(failure), 'join')
      setBusy(false)
    }
  }

  const retry = error?.retry && <div className="space-y-3">
    <p role="alert">{error.text}</p>
    <button type="button" className="sr-secondary" disabled={busy} aria-busy={busy} onClick={error.retry === 'peek' ? peekAgain : join}>Try again</button>
  </div>
  return <main className="sr-main space-y-4">
    {error && !error.retry ? <>
      <h1 className="text-3xl text-gold">Join a table</h1>
      <p role="alert">{error.text}</p>
      <Link className="sr-button" to="/tables">My tables</Link>
    </> : !peek ? retry || <p role="status">Opening the invite…</p> : <>
      <h1 className="text-3xl text-gold">{`Join ${peek.name}?`}</h1>
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); join() }}>
        <label className="sr-field">Your name
          <input value={name} maxLength={60} required autoComplete="nickname" onChange={(event) => setName(event.target.value)} />
        </label>
        <button className="sr-button" disabled={busy} aria-busy={busy}>Join table</button>
      </form>
      {retry}
    </>}
  </main>
}

function MyTables() {
  const [rooms, setRooms] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    listTableRooms().then((next) => { if (active) setRooms(next ?? []) },
      () => { if (active) setError('Could not load your tables. Try again.') })
    return () => { active = false }
  }, [])
  return <main className="sr-main space-y-4">
    <h1 className="text-3xl text-gold">My tables</h1>
    {error ? <p role="alert">{error}</p> : !rooms ? <p role="status">Loading your tables…</p> :
      rooms.length === 0 ? <p>Open the invite link from your DM to join a table.</p> :
      <ul className="cl-list">{rooms.map((room) => <li className="cl-card" key={room.id}>
        <h2 className="text-xl"><Link to={`/tables/${room.id}`}>{room.name}</Link></h2>
        {room.campaignTitle && <p>{room.campaignTitle}</p>}
        <p className="text-muted">{room.role === 'dm' ? 'You run this table' : room.heroName ? `Your hero: ${room.heroName}` : 'No hero yet'}</p>
      </li>)}</ul>}
  </main>
}

// Rooms are read through readableRoom, so a hero reaching here has a cleaned sheet; cleaned once more to be sure.
const heroRow = (room, hero) => ({ id: hero.id, hero_id: hero.heroId, sheet: safeRoomSheet(hero.sheet), revision: hero.revision,
  level_awarded: hero.levelAwarded, campaign_title: room.campaignTitle })

function Room({ id, from }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [room, setRoom] = useState(null)
  const [status, setStatus] = useState('loading')
  const [tab, setTab] = useState(null)
  const reload = useRef(async () => {})

  useEffect(() => {
    let active = true
    let timer
    let latest = 0
    async function refresh() {
      const request = ++latest
      window.clearTimeout(timer)
      let again = true
      try {
        const next = await readTableRoom(id)
        if (active && request === latest) {
          const current = readableRoom(next)
          setRoom(current)
          setStatus('ok')
          return current
        }
      } catch (failure) {
        const kind = readFailure(failure)
        again = kind === 'offline'
        if (active && request === latest) setStatus(kind)
      } finally {
        if (active && request === latest && again) timer = window.setTimeout(refresh, POLL_MS)
      }
    }
    reload.current = refresh
    refresh()
    return () => { active = false; window.clearTimeout(timer) }
  }, [id])

  const onChanged = () => reload.current()
  if (status === 'signed-out') return <SignIn from={from} />
  if (status === 'unavailable') return <main className="sr-main space-y-3">
    <p role="alert">This table is unavailable to your account.</p>
    <Link className="sr-button" to="/tables">My tables</Link>
  </main>
  const reconnecting = status === 'offline' && <p role="status">Reconnecting…</p>
  if (!room) return <main className="sr-main">{reconnecting || <p role="status">Opening the table…</p>}</main>

  const heroId = params.get('hero')
  if (heroId) {
    const hero = room.heroes.find((entry) => entry.id === heroId)
    const back = `/tables/${id}`
    if (!hero?.sheet) return <main className="sr-main space-y-3">
      <p>{hero?.unreadable ? UNREADABLE_SHEET : 'This character is unavailable to your account.'}</p>
      <Link className="sr-button" to={back}>{`Back to ${room.name}`}</Link>
    </main>
    const editable = hero.status === 'accepted' && (hero.mine || room.role === 'dm')
    return <>{reconnecting}<RoomHeroSheet row={heroRow(room, hero)} readOnly={!editable} back={back}
      backLabel={`Back to ${room.name}`} onSaved={onChanged} /></>
  }

  const { mine } = lobbyState(room)
  const shown = tab ?? (room.playing && (room.role === 'dm' || mine) ? 'table' : 'lobby')
  async function leave() {
    await leaveTableRoom(room.id)
    navigate('/tables', { replace: true })
  }
  // The DM has no hero of their own here; their heroes are edited from the session.
  const tabs = room.role === 'dm' ? TABS.filter(([key]) => key !== 'hero') : TABS
  return <main>
    <div className="sr-main sr-table-heading">
      <header className="sr-workspace-heading">
        <div>
          {room.campaignTitle && <p className="text-sm text-gold">{room.campaignTitle}</p>}
          <h1>{room.name}</h1>
        </div>
        <p className={room.playing ? 'text-sm text-sage' : 'text-sm text-muted'}>{room.playing ? 'Session in progress' : 'Waiting to start'}</p>
      </header>
      {reconnecting}
      <div className="sr-workspace-tabs" role="group" aria-label="Table sections">
        {tabs.map(([key, label]) => <button key={key} type="button" className="dm-control"
          aria-pressed={shown === key} onClick={() => setTab(key)}>{label}</button>)}
      </div>
    </div>
    {shown === 'lobby' ? <Lobby room={room} onChanged={onChanged} onLeave={leave} onHeroTaken={() => setTab('hero')} /> :
      shown === 'table' ? <TableView view={room.view} /> :
      mine?.sheet ? <MyHero room={room} hero={mine} onSaved={onChanged} /> :
      <div className="sr-main pt-6"><p>{mine?.unreadable ? UNREADABLE_SHEET : 'Take a hero in the lobby first.'}</p></div>}
  </main>
}

function MyHero({ room, hero, onSaved }) {
  const [notice, setNotice] = useState(null)
  function saveCopy(sheet) {
    try {
      writeLibrary(addEntry(readLibrary(), sheet).entries)
      setNotice({ text: COPY_SAVED })
    } catch {
      setNotice({ text: 'Could not save on this device. Free some browser storage and try again.', error: true })
    }
  }
  return <RoomHeroSheet row={heroRow(room, hero)} back="/tables" backLabel="My tables" onSaved={onSaved} notice={notice}
    landmark={false}>
    {(sheet) => <button type="button" className="sr-button" onClick={() => saveCopy(sheet)}>Save a copy to my library</button>}
  </RoomHeroSheet>
}

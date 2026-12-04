import { useState } from 'react'
import { Link } from 'react-router-dom'
import Board from '../dm/Board.jsx'
import { lobbyState, manageRoomHero, offerRoomHero } from '../dm/rooms.js'
import { makeSharedView } from '../dm/table-sharing.js'
import { readLibrary } from './companion-library.js'

const FALLBACK = 'Something went wrong. Try again.'
// Server messages are plain sentences; anything that reads like plumbing becomes one calm line.
export function plainError(failure) {
  const message = String(failure?.message ?? '').trim()
  return !message || /schema cache|function|JWT|fetch/i.test(message) ? FALLBACK : message
}

// Heroes, holders and the player's own choices: take, give back, bring a character, leave.
export function Lobby({ room, onChanged, onLeave }) {
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [library] = useState(() => readLibrary())
  const state = lobbyState(room)
  const player = room.role === 'player'
  const holderName = (holder) => room.members.find(({ userId }) => userId === holder)?.name ?? 'another player'
  const heroes = room.heroes.filter((hero) => hero.status === 'accepted')

  async function act(key, work) {
    setPending(key)
    setError('')
    try { await work() } catch (failure) { setError(plainError(failure)) } finally { setPending('') }
  }
  const change = (key, work) => act(key, async () => { await work(); await onChanged() })

  function offer(event) {
    event.preventDefault()
    const entry = library.find(({ id }) => id === new FormData(event.currentTarget).get('character'))
    if (entry) void change('offer', () => offerRoomHero(room.id, entry.sheet))
  }

  return <main className="sr-main pt-6 space-y-5">
    <section aria-labelledby="room-heroes" className="space-y-3">
      <h2 id="room-heroes" className="text-2xl text-gold">Heroes</h2>
      {heroes.length === 0 ? <p className="text-muted">No heroes at this table yet.</p> :
        <ul className="cl-list">{heroes.map((hero) => <li className="cl-card space-y-2" key={hero.id}>
          <h3 className="text-xl">{hero.name}</h3>
          <p>{hero.className} · Level {hero.level}</p>
          <p className="text-muted">{hero.holder ? `Held by ${holderName(hero.holder)}` : 'Free'}</p>
          <div className="flex flex-wrap gap-2">
            {player && !hero.holder && state.canTake && <button type="button" className="dm-control" disabled={Boolean(pending)}
              aria-label={`Take ${hero.name}`} onClick={() => change('take', () => manageRoomHero(hero.id, 'take'))}>Take</button>}
            {hero.mine && state.canRelease && <button type="button" className="dm-control" disabled={Boolean(pending)}
              aria-label={`Give back ${hero.name}`} onClick={() => change('release', () => manageRoomHero(hero.id, 'release'))}>Give back</button>}
            {hero.sheet && !hero.mine && <Link className="dm-control" to={`?hero=${hero.id}`}
              aria-label={`View sheet for ${hero.name}`}>View sheet</Link>}
          </div>
        </li>)}</ul>}
    </section>

    {player && state.offer && <p role="status">{`Waiting for your DM to accept ${state.offer.name}.`}</p>}

    {player && state.canOffer && <section aria-labelledby="room-offer" className="space-y-3">
      <h2 id="room-offer" className="text-2xl text-gold">Bring my own character</h2>
      {library.length === 0 ? <p>No characters are saved on this device yet. <Link className="sr-text-button" to="/companion">Open Characters</Link></p> :
        <form className="flex flex-wrap items-end gap-2" aria-labelledby="room-offer" onSubmit={offer}>
          <label className="sr-field">Character
            <select name="character" required>{library.map(({ id, sheet }) =>
              <option key={id} value={id}>{sheet.identity.name} · Level {sheet.level} {sheet.class}</option>)}</select>
          </label>
          <button className="sr-button" disabled={Boolean(pending)}>Offer to the DM</button>
        </form>}
    </section>}

    {error && <p role="alert">{error}</p>}

    {player && <section aria-label="Leave this table" className="space-y-2">
      {!confirmLeave ? <button type="button" className="sr-secondary" disabled={Boolean(pending)}
        onClick={() => setConfirmLeave(true)}>Leave table</button> :
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Leave table?">
          <p>Leaving gives back your hero. To return you need a current invite link from your DM.</p>
          <button type="button" className="dm-control" disabled={Boolean(pending)} onClick={() => act('leave', onLeave)}>Leave</button>
          <button type="button" className="dm-control" disabled={Boolean(pending)} onClick={() => setConfirmLeave(false)}>Stay</button>
        </div>}
    </section>}
  </main>
}

// The location the DM has shared, drawn the way the anonymous player link draws it.
export function TableView({ view: shared }) {
  if (!shared) return <main className="player-table" role="status"><h2 className="font-display text-3xl text-gold">Waiting for the DM to share a location</h2></main>
  const { campaignTitle, title, readAloud, picture, board, boardState } = shared
  const view = makeSharedView({ campaignTitle, title, readAloud, picture, board, saved: boardState })
  return <main className="player-table">
    <header aria-live="polite">
      <p className="text-sm text-muted">{view.campaignTitle}</p>
      <h2 className="font-display text-3xl text-gold">{view.title}</h2>
    </header>
    {view.kind === 'board' ? <Board key={view.board} url={view.board} title={view.title} saved={view.boardState} /> : <>
      {view.picture && <img className="dm-scene-art" src={view.picture} alt={`Illustration of ${view.title}`} />}
      {view.readAloud && <blockquote>{view.readAloud}</blockquote>}
    </>}
  </main>
}

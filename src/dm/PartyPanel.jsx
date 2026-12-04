import { useState } from 'react'
import { Link } from 'react-router-dom'
import CompanionSheetPages from '../components/CompanionSheetPages.jsx'
import '../pages/companion-print.css'
import { manageRoomHero } from './rooms.js'

export const field = 'min-h-11 w-full rounded border border-panel-2 bg-ink px-2 py-1 text-parchment'
// Conditions saved by an older, unchecked sheet may not be a list; they are read as words only.
const conditionList = (value) => Array.isArray(value) ? value.filter((entry) => typeof entry === 'string') : []

export default function PartyPanel({ party, onHeroUpdate, shared, roomId }) {
  const [openSheet, setOpenSheet] = useState(null)
  const shown = party.find((hero) => hero.id === openSheet)

  return <section className="grid gap-3" aria-label="Session party">
    <h3 className="text-xl text-gold">Party</h3>
    <p className="text-sm text-muted">HP, AC, and combat conditions follow these characters between encounters in this session.</p>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {party.map((hero) => {
        const { id, name, className, level, hp, maxHp, ac, sheet } = hero
        const identity = sheet?.identity
        const conditions = conditionList(hero.conditions)
        return <article className="grid content-start gap-3 rounded-lg border border-panel-2 bg-panel p-4" key={id}>
          <header>
            <h4 className="text-lg text-gold">{name}</h4>
            <p className="text-sm text-muted">{[className, `Level ${level}`, identity?.subclass, identity?.race, identity?.background].filter(Boolean).join(' · ')}</p>
          </header>
          <p><strong>{hp ?? '—'}</strong> / {maxHp ?? '—'} HP <span className="ml-3"><strong>{ac ?? '—'}</strong> AC</span></p>
          {conditions.length > 0 && <p className="text-sm">{conditions.join(', ')}</p>}
          <form key={JSON.stringify([hp, maxHp, ac])} className="grid gap-2" onSubmit={(event) => {
            event.preventDefault()
            const values = new FormData(event.currentTarget)
            onHeroUpdate({ id, hp: values.get('hp'), maxHp: values.get('maxHp'), ac: values.get('ac') })
          }}>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <label>Current HP<input name="hp" aria-label={`Current HP for ${name}`} className={field} type="number" min="0" max="999" defaultValue={hp ?? ''} /></label>
              <label>Max HP<input name="maxHp" aria-label={`Max HP for ${name}`} className={field} type="number" min="1" max="999" defaultValue={maxHp ?? ''} /></label>
              <label>AC<input name="ac" aria-label={`AC for ${name}`} className={field} type="number" min="1" max="40" defaultValue={ac ?? ''} /></label>
            </div>
            <button type="submit" className="dm-control justify-self-start">Save stats</button>
          </form>
          {sheet?.identity && sheet?.abilities?.scores && <button type="button" className="dm-control justify-self-start"
            aria-expanded={openSheet === id} onClick={() => setOpenSheet(openSheet === id ? null : id)}>
            {openSheet === id ? 'Hide character sheet' : 'View character sheet'}
          </button>}
          {shared.rows.some(({ hero_id }) => hero_id === id) &&
            <Assignment row={shared.rows.find(({ hero_id }) => hero_id === id)} roomId={roomId}
              room={shared.room} act={shared.act} />}
        </article>
      })}
    </div>
    {shown?.sheet && <CompanionSheetPages sheet={{ ...shown.sheet, ac: shown.ac,
      hp: { ...shown.sheet.hp, current: shown.hp, max: shown.maxHp },
      conditions: conditionList(shown.conditions),
    }} />}
  </section>
}

function Assignment({ row, roomId, room, act }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const holderId = room?.heroes?.find(({ id }) => id === row.id)?.holder
  const holder = room?.members?.find((member) => member.userId === holderId)
  async function award() {
    setBusy(true)
    setError('')
    try { await act(() => manageRoomHero(row.id, 'award')) } catch (failure) { setError(failure.message) }
    finally { setBusy(false) }
  }
  return <section className="grid gap-2 border-t border-panel-2 pt-2">
    <p className="text-sm text-muted">{row.claimed ? `Held by ${holder?.name ?? 'a player'}` : 'Free'}</p>
    <Link className="sr-text-button justify-self-start" to={`/tables/${roomId}?hero=${row.id}`}>Open campaign sheet</Link>
    {row.sheet.level < 20 && <button type="button" className="dm-control justify-self-start" disabled={busy || row.level_awarded}
      onClick={award}>{row.level_awarded ? 'Level-up available' : 'Award next level'}</button>}
    {error && <p role="alert">{error}</p>}
  </section>
}

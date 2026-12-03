import { useState } from 'react'
import { Link } from 'react-router-dom'
import CompanionSheetPages from '../components/CompanionSheetPages.jsx'
import '../pages/companion-print.css'

const field = 'min-h-11 w-full rounded border border-panel-2 bg-ink px-2 py-1 text-parchment'

export default function PartyPanel({ party, onHeroUpdate, shared }) {
  const [openSheet, setOpenSheet] = useState(null)
  const shown = party.find((hero) => hero.id === openSheet)

  return <section className="grid gap-3" aria-label="Session party">
    <h3 className="text-xl text-gold">Party</h3>
    <p className="text-sm text-muted">HP, AC, and combat conditions follow these characters between encounters in this session.</p>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {party.map((hero) => {
        const { id, name, className, level, hp, maxHp, ac, sheet } = hero
        const identity = sheet?.identity
        return <article className="grid content-start gap-3 rounded-lg border border-panel-2 bg-panel p-4" key={id}>
          <header>
            <h4 className="text-lg text-gold">{name}</h4>
            <p className="text-sm text-muted">{[className, `Level ${level}`, identity?.subclass, identity?.race, identity?.background].filter(Boolean).join(' · ')}</p>
          </header>
          <p><strong>{hp ?? '—'}</strong> / {maxHp ?? '—'} HP <span className="ml-3"><strong>{ac ?? '—'}</strong> AC</span></p>
          {hero.conditions?.length > 0 && <p className="text-sm">{hero.conditions.join(', ')}</p>}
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
            <Assignment row={shared.rows.find(({ hero_id }) => hero_id === id)} manage={shared.manage} />}
        </article>
      })}
    </div>
    {shown?.sheet && <CompanionSheetPages sheet={{ ...shown.sheet, ac: shown.ac,
      hp: { ...shown.sheet.hp, current: shown.hp, max: shown.maxHp },
      conditions: shown.conditions ?? [],
    }} />}
  </section>
}

function Assignment({ row, manage }) {
  const [busy, setBusy] = useState(false)
  const [invite, setInvite] = useState('')
  const [error, setError] = useState('')
  async function act(action) {
    setBusy(true)
    setError('')
    try {
      const token = await manage(row, action)
      if (action === 'invite') setInvite(new URL(`/campaign-characters/claim#${token}`, window.location.origin).href)
    } catch (failure) { setError(failure.message) }
    finally { setBusy(false) }
  }
  return <section className="grid gap-2 border-t border-panel-2 pt-2">
    <p className="text-sm text-muted">{row.claimed ? 'Claimed by a player' : 'Waiting for a player'}</p>
    {!row.claimed && <button type="button" className="dm-control justify-self-start" disabled={busy}
      onClick={() => act('invite')}>{invite ? 'Replace claim link' : 'Create claim link'}</button>}
    {!row.claimed && invite && <label className="grid gap-1 text-sm">Private claim link
      <input className={field} readOnly value={invite} onFocus={(event) => event.currentTarget.select()} />
    </label>}
    <Link className="sr-text-button justify-self-start"
      to={`/campaign-characters/${row.id}?run=${row.run_id}`}>Open campaign sheet</Link>
    {row.sheet.level < 20 && <button type="button" className="dm-control justify-self-start" disabled={busy || row.level_awarded}
      onClick={() => act('award')}>{row.level_awarded ? 'Level-up available' : 'Award next level'}</button>}
    {error && <p role="alert">{error}</p>}
  </section>
}

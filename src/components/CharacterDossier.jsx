import { useState } from 'react'
import { characterArt } from '../data/character-art.js'

export function SharePremade({ id }) {
  const [status, setStatus] = useState('')
  const link = new URL(`/companion/premades/${encodeURIComponent(id)}`, window.location.origin).href

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('Character link copied.')
    } catch {
      setStatus('Copy the address below to share this character.')
    }
  }

  return <div className="grid gap-1">
    <button className="sr-secondary justify-self-start" type="button" onClick={copy}>Copy character link</button>
    {status && <p role="status">{status}</p>}
    {status.startsWith('Copy the address') && <input className="sr-input w-full" aria-label="Character link" readOnly
      value={link} onFocus={(event) => event.currentTarget.select()} />}
  </div>
}

export default function CharacterDossier({ sheet }) {
  const art = characterArt(sheet.premadeId)
  if (!art) return null
  const { identity, hp, ac, speed } = sheet
  return <article className="character-dossier" data-character-skin={art.skin} aria-label={`${identity.name} character card`}>
    <a className="character-dossier-art" href={art.portrait} target="_blank" rel="noopener noreferrer"
      aria-label={`Open full-size illustration of ${identity.name}`}>
      <img src={art.portrait} alt={art.alt} width="960" height="1440" />
    </a>
    <div className="character-dossier-profile">
      <p className="sr-eyebrow">{art.role}</p>
      <h1>{identity.name}</h1>
      <p className="character-dossier-class">{[identity.race, sheet.class, identity.subclass, `Level ${sheet.level}`].filter(Boolean).join(' · ')}</p>
      {identity.backstory && <p>{identity.backstory}</p>}
      <dl className="character-dossier-stats">
        <div><dt>Max HP</dt><dd>{hp?.max ?? '—'}</dd></div>
        <div><dt>Armor Class</dt><dd>{ac ?? '—'}</dd></div>
        <div><dt>Speed</dt><dd>{speed ? `${speed} ft.` : '—'}</dd></div>
      </dl>
      {sheet.quickTurn && <div className="character-dossier-turn">
        <h2>On your turn</h2><p>{sheet.quickTurn}</p>
      </div>}
      <a className="sr-text-button companion-screen-only" href="#cs-core">Go to character sheet ↓</a>
    </div>
  </article>
}

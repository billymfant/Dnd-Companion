import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CLASSES, CLASSES_BY_KEY } from '../data/srd/classes.js'
import { makePremade, premades } from '../data/companion-premades.js'
import { makeWinterPremade, winterPremades } from '../data/winter-party.js'

export default function PartyPremades({ party, onAdd, initialRoster = 'starter' }) {
  const [roster, setRoster] = useState(initialRoster)
  const [classKey, setClassKey] = useState('fighter')
  const winter = roster === 'winter'
  const entries = winter ? winterPremades : premades.filter((entry) => entry.classKey === classKey)

  return <section className="grid gap-3" aria-label="Premade characters">
    <div className="flex flex-wrap gap-3">
      <label className="grid gap-1">Premade roster
        <select className="sr-input" value={roster} onChange={(event) => setRoster(event.target.value)}>
          <option value="starter">Level 1 · Two per class</option>
          <option value="winter">Level 5 · The Winter’s Crest</option>
        </select>
      </label>
      {!winter && <label className="grid gap-1">Premade class
        <select className="sr-input" value={classKey} onChange={(event) => setClassKey(event.target.value)}>
          {CLASSES.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>}
    </div>
    <ul className="grid gap-2">
      {entries.map((preset) => {
        const sheet = winter ? makeWinterPremade(preset) : makePremade(preset)
        const added = party.some(({ sourceId }) => sourceId === preset.id)
        return <li className="grid gap-2 rounded border border-panel-2 p-3" key={preset.id}>
          <div>
            <strong>{preset.name}</strong>
            <p className="text-sm text-muted">{[CLASSES_BY_KEY[sheet.identity.classKey]?.name, preset.subclass,
              `HP ${sheet.hp.max}`, `AC ${sheet.ac}`].filter(Boolean).join(' · ')}</p>
            <p>{preset.concept ?? preset.role}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link className="dm-control" to={`/companion/premades/${preset.id}`} target="_blank" rel="noopener noreferrer"
              aria-label={`Open ${preset.name}’s sheet`}>View sheet ↗</Link>
            <button type="button" className="dm-control" disabled={added}
              aria-label={added ? `${preset.name} is in the party` : `Add ${preset.name} to the party`}
              onClick={() => onAdd({ id: preset.id, sheet })}>{added ? 'Added' : 'Add to party'}</button>
          </div>
        </li>
      })}
    </ul>
  </section>
}

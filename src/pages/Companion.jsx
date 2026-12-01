import { useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { CLASSES } from '../data/srd/classes.js'
import { useStore } from '../store/useStore.js'
import { downloadCharacter } from '../lib/character-export.js'
import { makePremade, premades } from '../data/companion-premades.js'
import GuidedBuilder from '../realm/GuidedBuilder.jsx'
import { RealmHeader } from '../realm/components.jsx'
import Login from './Login.jsx'
import CompanionSheetPages from '../components/CompanionSheetPages.jsx'
import './companion-print.css'

const storageKey = 'dnd-companion:local-characters:v1'
const localRules = { name: 'Companion', ruleset: '5e-2024' }

function readLibrary() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    return Array.isArray(saved) ? saved.filter((entry) => typeof entry?.id === 'string' && entry.sheet?.identity?.name) : []
  } catch {
    return []
  }
}

export default function Companion() {
  const [characters, setCharacters] = useState(readLibrary)
  const role = useStore((state) => state.role)
  const navigate = useNavigate()

  function saveCharacter(sheet) {
    const character = { id: crypto.randomUUID(), sheet }
    const next = [character, ...readLibrary()]
    localStorage.setItem(storageKey, JSON.stringify(next))
    setCharacters(next)
    navigate(`/companion/character/${character.id}`, { replace: true })
  }

  return <div className="sr-app">
    <RealmHeader back="/menu" />
    <Routes>
      <Route index element={<main className="sr-main space-y-5">
        <header><h1 className="text-3xl text-gold">My Characters</h1>
          <p>Build a 5.5e character and keep it on this device.</p></header>
        <div className="sr-actions">
          <Link className="sr-button" to="create">Create a character</Link>
          <Link className="sr-secondary" to="premades">Choose a premade</Link>
        </div>
        {characters.length > 0 && <ul className="grid gap-2">
          {characters.map(({ id, sheet }) => <li key={id}>
            <div className="flex flex-wrap items-center gap-2"><Link className="sr-secondary" to={`character/${id}`}>
              {sheet.identity.name} · Level {sheet.level} {sheet.class}
            </Link><button type="button" className="sr-text-button"
              aria-label={`Download ${sheet.identity.name} as JSON`} onClick={() => downloadCharacter(sheet)}>Download JSON</button></div>
          </li>)}
        </ul>}
        {role && <Link className="sr-text-button" to={role === 'dm' ? '/dm' : '/player'}>Return to your campaign</Link>}
      </main>} />
      <Route path="create" element={<BuildCharacter onComplete={saveCharacter} />} />
      <Route path="premades" element={<Premades />} />
      <Route path="premades/:id" element={<PremadePreview onSave={saveCharacter} />} />
      <Route path="premades/:classKey/:background" element={<LegacyPremade />} />
      <Route path="character/:id" element={<SavedCharacter characters={characters} />} />
      <Route path="character/:id/join" element={<SavedCharacter characters={characters} joining />} />
      <Route path="*" element={<Navigate to="/companion" replace />} />
    </Routes>
  </div>
}

function BuildCharacter({ onComplete }) {
  return <>
    <div className="sr-main !pb-0"><Link className="sr-text-button" to="/companion">← My Characters</Link></div>
    <GuidedBuilder local realm={{ ...localRules, id: 'companion-new' }} userId="local" onComplete={onComplete} />
  </>
}

function Premades() {
  const [classKey, setClassKey] = useState('fighter')
  return <main className="sr-main space-y-5">
    <Link className="sr-text-button" to="/companion">← My Characters</Link>
    <h1 className="text-3xl text-gold">Premade characters</h1>
    <p>24 named level-1 characters. Filter by class, then open a sheet to use, print, or download it.</p>
    <label className="sr-field">
      <span>Class</span>
      <select aria-label="Class" value={classKey} onChange={(event) => setClassKey(event.target.value)}>
        {CLASSES.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
    <div className="grid gap-3 sm:grid-cols-2">
      {premades.filter((entry) => entry.classKey === classKey).map((entry) => <section key={entry.id} className="space-y-2 rounded-lg border border-panel-2 bg-panel p-4">
        <h2 className="text-xl">{entry.name}</h2>
        <p>{entry.background} · {entry.concept}</p>
        <Link className="sr-button" to={`/companion/premades/${entry.id}`}>View {entry.name}</Link>
      </section>)}
    </div>
  </main>
}

function LegacyPremade() {
  const { classKey, background } = useParams()
  const choices = premades.filter((entry) => entry.classKey === classKey)
  const choice = choices.find((entry) => entry.background === background) ?? choices[0]
  return <Navigate replace to={choice ? `/companion/premades/${choice.id}` : '/companion/premades'} />
}

function PremadePreview({ onSave }) {
  const { id } = useParams()
  const [error, setError] = useState('')
  const choice = premades.find((entry) => entry.id === id)
  if (!choice) return <Navigate to="/companion/premades" replace />
  const sheet = makePremade(choice)
  return <CharacterSheet sheet={sheet} back="/companion/premades" backLabel="Premade characters">
    <button className="sr-button" type="button" onClick={() => {
      try { onSave(sheet) } catch { setError('Could not save on this device. You can still print or download this sheet.') }
    }}>Use this character</button>
    {error && <p role="alert">{error}</p>}
  </CharacterSheet>
}

function SavedCharacter({ characters, joining }) {
  const { id } = useParams()
  const sheet = characters.find((entry) => entry.id === id)?.sheet
  if (!sheet) return <Navigate to="/companion" replace />
  if (joining) return <main className="sr-main space-y-4">
    <Link className="sr-text-button" to={`/companion/character/${id}`}>← {sheet.identity.name}</Link>
    <Login key={id} localSheet={sheet} />
  </main>
  return <CharacterSheet sheet={sheet} back="/companion" backLabel="My Characters" />
}

function CharacterSheet({ sheet, back, backLabel, children }) {
  const { identity } = sheet
  return <main className="sr-main space-y-4 companion-print-sheet">
    <Link className="sr-text-button companion-screen-only" to={back}>← {backLabel}</Link>
      <h1 className="sr-only">{identity.name} character sheet</h1>
      <div className="sr-actions companion-screen-only">
        {children}
        <button type="button" className={children ? 'sr-secondary' : 'sr-button'} onClick={() => window.print()}>Print / Save PDF</button>
        <button type="button" className="sr-secondary" onClick={() => downloadCharacter(sheet)}>Download JSON</button>
      </div>
      <CompanionSheetPages sheet={sheet} />
  </main>
}

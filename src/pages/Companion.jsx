import { useRef, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { CLASSES } from '../data/srd/classes.js'
import { useStore } from '../store/useStore.js'
import { downloadCharacter } from '../lib/character-export.js'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase.js'
import { makePremade, premades } from '../data/companion-premades.js'
import { makeWinterPremade, winterPremades } from '../data/winter-party.js'
import GuidedBuilder from '../realm/GuidedBuilder.jsx'
import { RealmHeader } from '../realm/components.jsx'
import ClassConstellation from './ClassConstellation.jsx'
import { classPath } from '../data/class-paths/index.js'
import Login from './Login.jsx'
import CompanionSheetPages, { SheetTracker } from '../components/CompanionSheetPages.jsx'
import DeleteControl from '../components/DeleteControl.jsx'
import CharacterDossier, { SharePremade } from '../components/CharacterDossier.jsx'
import { characterArt } from '../data/character-art.js'
import {
  addEntry, duplicateEntry, parseImport, readLibrary, removeEntry, updateEntry, writeLibrary,
} from './companion-library.js'
import './companion-print.css'

const localRules = { name: 'Companion', ruleset: '5e-2024' }
const SAVE_FAILED = 'Could not save on this device. Your browser may be in private mode or out of storage.'

function summary(sheet) {
  const parts = [`Level ${sheet.level}`, sheet.identity.race, sheet.class].filter(Boolean).join(' ')
  const numbers = sheet.hp ? ` · HP ${sheet.hp.current}/${sheet.hp.max}${sheet.ac ? ` · AC ${sheet.ac}` : ''}` : ''
  return parts + numbers
}

export default function Companion() {
  const [characters, setCharacters] = useState(() => readLibrary())
  const [notice, setNotice] = useState({ text: '', error: false })
  const role = useStore((state) => state.role)
  const navigate = useNavigate()

  // Always start from what is stored, so two tabs never overwrite each other's
  // characters. Returns true when the device accepted the write.
  function commit(change, message) {
    try {
      const next = change(readLibrary())
      writeLibrary(next)
      setCharacters(next)
      if (message) setNotice({ text: message, error: false })
      return true
    } catch {
      setNotice({ text: SAVE_FAILED, error: true })
      return false
    }
  }

  function saveCharacter(sheet) {
    let created
    const saved = commit((entries) => {
      const result = addEntry(entries, sheet)
      created = result.entry
      return result.entries
    })
    if (!saved) throw new Error(SAVE_FAILED)
    navigate(`/companion/character/${created.id}`, { replace: true })
  }

  function duplicate(id) {
    let copy
    commit((entries) => {
      const result = duplicateEntry(entries, id)
      copy = result.entry
      return result.entries
    })
    if (copy) setNotice({ text: `Copied. “${copy.sheet.identity.name}” is a separate character with its own hit points and notes.`, error: false, forId: copy.id })
    return copy
  }

  function remove(id, name) {
    return commit((entries) => removeEntry(entries, id), `Deleted ${name}.`)
  }

  function importFile(file) {
    if (!file) return
    file.text().then((raw) => {
      const result = parseImport(raw)
      if (result.error) return setNotice({ text: `Import failed: ${result.error}`, error: true })
      commit((entries) => addEntry(entries, result.sheet).entries, `Imported ${result.sheet.identity.name}.`)
    }).catch(() => setNotice({ text: 'Import failed: the file could not be read.', error: true }))
  }

  const actions = { duplicate, remove, change: (id, update) => commit((entries) => updateEntry(entries, id, update)) }

  return <div className="sr-app">
    <RealmHeader back="/menu" />
    <Routes>
      <Route index element={<Library characters={characters} notice={notice} actions={actions} onImport={importFile}
        campaignLink={isSupabaseConfigured && role ? (role === 'dm' ? '/dm' : '/player') : null} />} />
      <Route path="create" element={<BuildCharacter onComplete={saveCharacter} />} />
      <Route path="constellation" element={<ClassConstellation />} />
      <Route path="constellation/:classKey" element={<ClassConstellation />} />
      <Route path="premades" element={<Premades />} />
      <Route path="premades/:id" element={<PremadePreview onSave={saveCharacter} />} />
      <Route path="premades/:classKey/:background" element={<LegacyPremade />} />
      <Route path="character/:id" element={<SavedCharacter characters={characters} notice={notice} actions={actions} />} />
      <Route path="character/:id/join" element={<SavedCharacter characters={characters} notice={notice} actions={actions} joining />} />
      <Route path="*" element={<Navigate to="/companion" replace />} />
    </Routes>
  </div>
}

function Notice({ notice }) {
  // One live region for the whole page: errors interrupt, confirmations wait.
  return <p className="min-h-6 text-gold" role={notice.error ? 'alert' : 'status'}>{notice.text}</p>
}

function Library({ characters, notice, actions, onImport, campaignLink }) {
  const fileInput = useRef(null)
  const heading = useRef(null)

  return <main className="sr-main space-y-5">
    <header className="sr-workspace-heading">
      <div>
        <h1 tabIndex={-1} ref={heading}>My Characters</h1>
        <p className="sr-lede">Create a hero, choose a premade, or open a sheet saved on this device.</p>
      </div>
    </header>
    <div className="cl-actions">
      <Link className="sr-button" to="create">Create a character</Link>
      <Link className="sr-secondary" to="premades">Choose a premade</Link>
      <Link className="sr-secondary" to="constellation">Plan a class</Link>
      {isSupabaseConfigured && !isLocalPreview && <Link className="sr-secondary" to="/tables">My tables</Link>}
      <button type="button" className="sr-secondary" onClick={() => fileInput.current?.click()}>Import from a file</button>
      <input ref={fileInput} className="cl-file" type="file" accept="application/json,.json" tabIndex={-1}
        aria-label="Character file to import" onChange={(event) => {
          onImport(event.target.files?.[0])
          event.target.value = ''
        }} />
    </div>
    <Notice notice={notice} />
    {characters.length === 0
      ? <section className="cl-empty" aria-labelledby="cl-empty-title">
        <h2 id="cl-empty-title">No characters yet</h2>
        <p>New to the game? A premade character is ready to play in one click. You can also build your own, step by step, in about ten minutes.</p>
        <p><Link className="sr-text-button" to="/academy">Not sure what the numbers mean? Start with the Academy →</Link></p>
      </section>
      : <ul className="cl-list" aria-label="Saved characters">
        {characters.map(({ id, sheet }) => <li key={id} className="cl-card">
          <h2><Link to={`character/${id}`}>{sheet.identity.name}</Link></h2>
          <p className="cl-meta">{summary(sheet)}</p>
          <div className="cl-actions">
            <Link className="sr-secondary" to={`character/${id}`} aria-label={`Open ${sheet.identity.name}`}>Open sheet</Link>
            <button type="button" className="sr-secondary" aria-label={`Duplicate ${sheet.identity.name}`}
              onClick={() => actions.duplicate(id)}>Duplicate</button>
            <button type="button" className="sr-secondary" aria-label={`Export ${sheet.identity.name} as a file`}
              onClick={() => downloadCharacter(sheet)}>Export file</button>
            <DeleteControl name={sheet.identity.name} onDelete={() => {
              if (actions.remove(id, sheet.identity.name)) heading.current?.focus()
            }} />
          </div>
        </li>)}
      </ul>}
    {campaignLink && <Link className="sr-text-button" to={campaignLink}>Return to your campaign</Link>}
  </main>
}

function BuildCharacter({ onComplete }) {
  return <>
    <div className="sr-main !pb-0"><Link className="sr-text-button" to="/companion">← My Characters</Link></div>
    <GuidedBuilder local realm={{ ...localRules, id: 'companion-new' }} userId="local" onComplete={onComplete} />
  </>
}

function Premades() {
  const [classKey, setClassKey] = useState('all')
  const groups = CLASSES.filter(({ key }) => classKey === 'all' || key === classKey)
    .map((klass) => ({ klass, entries: premades.filter((entry) => entry.classKey === klass.key) }))
    .filter(({ entries }) => entries.length > 0)

  return <main className="sr-main space-y-5">
    <Link className="sr-text-button" to="/companion">← My Characters</Link>
    <header className="space-y-2">
      <h1 className="text-3xl text-gold">Premade characters</h1>
      <p>{premades.length} ready-to-play level 1 characters, two for each class. Every sheet includes what to do on a typical turn. Open one to read it, then add your own copy to My Characters.</p>
    </header>
    <details className="cl-group">
      <summary className="cursor-pointer font-semibold text-gold">The Winter’s Crest · Level-5 party</summary>
      <ul className="mt-2 grid gap-2">{winterPremades.map((entry) => <li key={entry.id}>
        <Link className="sr-secondary" to={`/companion/premades/${entry.id}`}>{entry.name} · {entry.subclass}</Link>
      </li>)}</ul>
    </details>
    <label className="sr-field max-w-xs">
      <span>Show class</span>
      <select value={classKey} onChange={(event) => setClassKey(event.target.value)}>
        <option value="all">All classes</option>
        {CLASSES.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
    {groups.map(({ klass, entries }) => <section key={klass.key} className="cl-group" aria-labelledby={`premade-${klass.key}`}>
      <h2 id={`premade-${klass.key}`}>{klass.name}</h2>
      <p className="cl-meta">{klass.blurb}</p>
      <div className="cl-premade-grid">
        {entries.map((entry) => {
          const sheet = makePremade(entry)
          return <article key={entry.id} className="cl-card">
            <h3>{entry.name}</h3>
            <p>{entry.concept}</p>
            <p className="cl-meta">{entry.background} background · HP {sheet.hp.max} · AC {sheet.ac}</p>
            <div className="cl-actions">
              <Link className="sr-secondary" to={`/companion/premades/${entry.id}`}>View {entry.name}</Link>
            </div>
          </article>
        })}
      </div>
    </section>)}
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
  const winter = winterPremades.find((entry) => entry.id === id)
  const choice = winter ?? premades.find((entry) => entry.id === id)
  if (!choice) return <Navigate to="/companion/premades" replace />
  const sheet = winter ? makeWinterPremade(winter) : makePremade(choice)
  return <CharacterSheet sheet={sheet} back="/companion/premades" backLabel="Premade characters" share={<SharePremade id={id} />}>
    <button className="sr-button" type="button" onClick={() => {
      try { onSave(sheet) } catch { setError('Could not save on this device. You can still print or export this sheet.') }
    }}>Add to My Characters</button>
    {error && <p role="alert">{error}</p>}
  </CharacterSheet>
}

function SavedCharacter({ characters, notice, actions, joining }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const sheet = characters.find((entry) => entry.id === id)?.sheet
  if (!sheet) return <Navigate to="/companion" replace />
  // Joining a hosted campaign needs the cloud backend. Without it the page
  // would only fail, so send the player back to their sheet.
  if (joining && !isSupabaseConfigured) return <Navigate to={`/companion/character/${id}`} replace />
  if (joining) return <main className="sr-main space-y-4">
    <Link className="sr-text-button" to={`/companion/character/${id}`}>← {sheet.identity.name}</Link>
    <Login key={id} localSheet={sheet} />
  </main>
  return <CharacterSheet sheet={sheet} back="/companion" backLabel="My Characters" notice={notice.error || notice.forId === id ? notice : null}
    editor={<EditCharacterProfile key={id} identity={sheet.identity} onSave={(identityUpdate) =>
      actions.change(id, (current) => ({ ...current, identity: { ...current.identity, ...identityUpdate } }))} />}
    tracker={sheet.hp && <SheetTracker sheet={sheet} onChange={(update) => actions.change(id, update)} />}
    footer={<div className="cl-actions companion-screen-only">
      <button type="button" className="sr-secondary" onClick={() => {
        const copy = actions.duplicate(id)
        if (copy) navigate(`/companion/character/${copy.id}`)
      }}>Duplicate</button>
      {isSupabaseConfigured && <Link className="sr-secondary" to="join">Join a campaign</Link>}
      <DeleteControl name={sheet.identity.name} onDelete={() => {
        if (actions.remove(id, sheet.identity.name)) navigate('/companion', { replace: true })
      }} />
    </div>} />
}

export function EditCharacterProfile({ identity, onSave }) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  if (!editing) return <button type="button" className="sr-secondary companion-screen-only"
    onClick={() => { setError(''); setEditing(true) }}>Edit character profile</button>

  async function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const fields = Object.fromEntries([...data].map(([key, value]) => [key, value.trim()]))
    if (!fields.name) { setError('Enter a character name.'); return }
    setSaving(true)
    try {
      if (!await onSave(fields)) { setError('Could not save your changes. Try again.'); return }
      setEditing(false)
    } finally { setSaving(false) }
  }

  return <form className="ct-tracker companion-screen-only" aria-label="Edit character profile" onSubmit={submit}>
    <h2>Edit character profile</h2>
    <div className="ct-grid">
      <label className="sr-field">Character name<input name="name" required maxLength={60} defaultValue={identity.name} /></label>
      <label className="sr-field">Alignment<input name="alignment" maxLength={60} defaultValue={identity.alignment ?? ''} /></label>
    </div>
    <label className="sr-field">Appearance and description
      <textarea name="description" rows={3} maxLength={2000} defaultValue={identity.description ?? ''} />
    </label>
    <label className="sr-field">Backstory<textarea name="backstory" rows={3} maxLength={4000} defaultValue={identity.backstory ?? ''} /></label>
    {error && <p role="alert">{error}</p>}
    <div className="cl-actions">
      <button type="submit" className="sr-button" disabled={saving}>Save profile</button>
      <button type="button" className="sr-secondary" disabled={saving} onClick={() => setEditing(false)}>Cancel</button>
    </div>
  </form>
}

// `landmark={false}` when the sheet sits inside a page that already has its <main>.
export function CharacterSheet({ sheet, back, backLabel, children, tracker, footer, notice, share, editor, landmark = true }) {
  const { identity } = sheet
  const constellation = new URLSearchParams({ current: String(sheet.level ?? 1) })
  const subclass = sheet.build?.subclassKey || identity.subclass
  if (subclass) constellation.set('subclass', subclass)
  const planned = classPath(identity.classKey)
  const Root = landmark ? 'main' : 'div'
  return <Root className="sr-main space-y-4 companion-print-sheet">
    <Link className="sr-text-button companion-screen-only" to={back}>← {backLabel}</Link>
    {characterArt(sheet.premadeId) ? <CharacterDossier sheet={sheet} /> :
      <h1 className="text-3xl text-gold companion-screen-only">{identity.name}</h1>}
    <div className="cl-actions companion-screen-only">
      {children}
      {planned && <Link className="sr-secondary" to={`/companion/constellation/${planned.key}?${constellation}`}>Plan {planned.name} progression</Link>}
      <button type="button" className={children ? 'sr-secondary' : 'sr-button'} onClick={() => window.print()}>Print / Save as PDF</button>
      <button type="button" className="sr-secondary" onClick={() => downloadCharacter(sheet)}>Export file</button>
      {share}
    </div>
    {notice && <div className="companion-screen-only"><Notice notice={notice} /></div>}
    {editor}
    {tracker}
    <CompanionSheetPages sheet={sheet} />
    {footer}
  </Root>
}

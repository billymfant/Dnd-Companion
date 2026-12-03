import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { CharacterSheet, EditCharacterProfile } from './Companion.jsx'
import { SheetTracker } from '../components/CompanionSheetPages.jsx'
import { ABILITIES } from '../lib/dnd.js'
import { CLASSES_BY_KEY } from '../data/srd/classes.js'
import { useAuth } from '../realm/AuthProvider.jsx'
import { RealmHeader } from '../realm/components.jsx'
import { advanceCampaignSheet, listCampaignCharacters, manageCampaignCharacter, saveCampaignCharacter } from '../dm/campaign-characters.js'
import { readSharedLink } from '../dm/table-sharing.js'

export default function CampaignCharacters() {
  const { user, ready } = useAuth()
  const { id } = useParams()
  const location = useLocation()
  const from = location.pathname + location.search + location.hash
  const claim = location.pathname.endsWith('/claim')
  const run = new URLSearchParams(location.search).get('run')
  return <div className="sr-app">
    <RealmHeader back="/companion" />
    {!ready ? <main className="sr-main"><p role="status">Opening campaign characters…</p></main> :
      !user ? <main className="sr-main space-y-3">
        <h1 className="text-3xl text-gold">Campaign Characters</h1>
        <Link className="sr-button" to="/account" state={{ from }}>Sign in to continue</Link>
      </main> :
      claim ? <ClaimCharacter token={readSharedLink(location.hash)} /> :
      <CampaignLibrary key={`${user.id}:${id ?? ''}:${run ?? ''}`} id={id} run={run} />}
  </div>
}

function ClaimCharacter({ token }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function claim() {
    setBusy(true)
    setError('')
    try {
      const id = await manageCampaignCharacter(token, 'claim')
      navigate(`/campaign-characters/${id}`, { replace: true })
    } catch { setError('This claim link is unavailable. It may have expired or already been used.') }
    finally { setBusy(false) }
  }
  return <main className="sr-main space-y-4">
    <h1 className="text-3xl text-gold">Join your campaign</h1>
    <p>Use the private link from your DM to claim the character assigned to you.</p>
    {token ? <button className="sr-button" type="button" disabled={busy} onClick={claim}>Claim character</button> :
      <p role="alert">This claim link is incomplete. Ask your DM for a new one.</p>}
    {error && <p role="alert">{error}</p>}
  </main>
}

function CampaignLibrary({ id, run }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [optimistic, setOptimistic] = useState(null)
  const displayed = useRef(null)
  const current = useRef(null)
  const queue = useRef(Promise.resolve())
  const pending = useRef(0)
  const version = useRef(0)
  const failedBatch = useRef(0)

  function receive(next) {
    current.current = next
    setRows(next)
  }

  useEffect(() => {
    let active = true
    let timer
    async function refresh() {
      try {
        const requestVersion = version.current
        if (!pending.current) {
          const next = await listCampaignCharacters(run)
          if (active && requestVersion === version.current && !pending.current) receive(next)
        }
      } catch {
        if (active) setError('Could not load campaign characters. Retrying…')
      } finally {
        if (active) timer = window.setTimeout(refresh, 2500)
      }
    }
    refresh()
    return () => { active = false; window.clearTimeout(timer) }
  }, [run])

  function save(update) {
    const visible = displayed.current ?? current.current?.find((entry) => entry.id === id)?.sheet
    try {
      if (visible) {
        displayed.current = update(visible)
        setOptimistic(displayed.current)
      }
    } catch (failure) {
      setError(failure.message)
      return Promise.resolve(false)
    }
    pending.current++
    version.current++
    const batch = failedBatch.current
    const operation = queue.current.then(async () => {
      if (batch !== failedBatch.current) return false
      const row = current.current?.find((entry) => entry.id === id)
      if (!row) return false
      const sheet = update(row.sheet)
      const revision = await saveCampaignCharacter(row, sheet)
      receive(current.current.map((item) => item.id === id ? { ...item, revision, sheet,
        level_awarded: sheet.level === row.sheet.level && row.level_awarded } : item))
      setError('')
      return true
    }).catch(async (failure) => {
      failedBatch.current++
      setError(failure.message)
      try { receive(await listCampaignCharacters(run)) } catch { /* The next poll will retry. */ }
      return false
    }).finally(() => {
      if (--pending.current === 0) {
        displayed.current = null
        setOptimistic(null)
      }
    })
    queue.current = operation
    return operation
  }

  const row = rows?.find((entry) => entry.id === id)
  const sheet = optimistic ?? row?.sheet
  if (row) return <CharacterSheet sheet={sheet} back={run ? `/dm-helper?run=${run}` : '/campaign-characters'}
    backLabel={run ? 'Return to your session' : 'My Campaign Characters'}
    editor={<>
      <p>{row.campaign_title} · Shared campaign character</p>
      {error && <p role="alert">{error}</p>}
      <EditCharacterProfile key={row.id} identity={sheet.identity}
        onSave={(patch) => save((sheet) => ({ ...sheet, identity: { ...sheet.identity, ...patch } }))} />
      {row.level_awarded && <Advancement key={row.sheet.level} sheet={row.sheet} onSave={save} />}
      {sheet.campaignAdvancement?.length > 0 && <details className="cl-card companion-screen-only">
        <summary>Advancement history</summary>
        <ol>{sheet.campaignAdvancement.map(({ level, notes }) => <li key={level}>Level {level}{notes && ` · ${notes}`}</li>)}</ol>
      </details>}
    </>}
    tracker={sheet.hp && <SheetTracker sheet={sheet} onChange={(update) => { void save(update) }} />} />

  return <main className="sr-main space-y-4">
    <h1 className="text-3xl text-gold">My Campaign Characters</h1>
    {error && <p role="alert">{error}</p>}
    {!rows ? <p role="status">Loading your characters…</p> : id ? <p>This character is unavailable to your account.</p> :
      rows.length === 0 ? <p>Open the private claim link from your DM to add a campaign character here.</p> :
      <ul className="cl-list">{rows.map((entry) => <li className="cl-card" key={entry.id}>
        <h2><Link to={`/campaign-characters/${entry.id}`}>{entry.sheet.identity.name}</Link></h2>
        <p>{entry.campaign_title} · Level {entry.sheet.level} {entry.sheet.class}</p>
      </li>)}</ul>}
  </main>
}

function Advancement({ sheet, onSave }) {
  const [saving, setSaving] = useState(false)
  const klass = CLASSES_BY_KEY[sheet.identity.classKey]
  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    data.scores = Object.fromEntries(ABILITIES.map(({ key }) => [key, data[key]]))
    if (sheet.spellcasting || klass?.spellcastingAbility) {
      data.slots = Object.fromEntries(Array.from({ length: 9 }, (_, i) => String(i + 1)).flatMap((key) => {
        const total = Number(data[`slot-${key}`])
        return total ? [[key, { total, used: Math.min(total, sheet.spellcasting?.slots?.[key]?.used ?? 0) }]] : []
      }))
    }
    setSaving(true)
    try { await onSave((current) => advanceCampaignSheet(current, data)) }
    finally { setSaving(false) }
  }
  return <form className="ct-tracker companion-screen-only" aria-label="Record level-up" onSubmit={submit}>
    <h2>Level {sheet.level + 1} awarded</h2>
    <p>Record the upgrades approved by your DM. Leave the hit die blank to use fixed HP. Use your class rules for feature, feat, and spell choices.</p>
    <div className="ct-grid">
      <label className="sr-field">Hit die roll<input name="hpRoll" type="number" min="1" max={klass?.hitDie} /></label>
      <label className="sr-field">Subclass<input name="subclass" maxLength={70} defaultValue={sheet.identity.subclass ?? ''} /></label>
      <label className="sr-field">Armor Class<input name="ac" type="number" min="1" max="40" defaultValue={sheet.ac} required /></label>
      {ABILITIES.map(({ key, label }) => <label className="sr-field" key={key}>{label}
        <input name={key} type="number" min="1" max="30" defaultValue={sheet.abilities.scores[key]} required />
      </label>)}
      <label className="sr-field">New skill proficiencies<input name="skills" placeholder="Separate skills with commas" /></label>
      <label className="sr-field">New expertise<input name="expertise" placeholder="Separate skills with commas" /></label>
    </div>
    <label className="sr-field">Features and feats
      <textarea name="features" rows={3} maxLength={6000} placeholder="One per line. Use name | description." />
    </label>
    {(sheet.spellcasting || klass?.spellcastingAbility) && <>
      <div className="ct-grid">
        <label className="sr-field">New cantrips<input name="cantrips" placeholder="Separate spells with commas" /></label>
        <label className="sr-field">New spells<input name="spells" placeholder="Separate spells with commas" /></label>
      </div>
      <fieldset className="ct-block">
        <legend>Spell slot totals after leveling</legend>
        <div className="flex flex-wrap gap-2">{Array.from({ length: 9 }, (_, i) => i + 1).map((level) =>
          <label className="sr-field" key={level}>Level {level}
            <input className="w-16" name={`slot-${level}`} type="number" min="0" max="9" defaultValue={sheet.spellcasting?.slots?.[level]?.total ?? 0} />
          </label>)}</div>
      </fieldset>
    </>}
    <label className="sr-field">Advancement notes<textarea name="notes" rows={2} maxLength={2000} /></label>
    <button className="sr-button justify-self-start" disabled={saving}>Save level-up</button>
  </form>
}

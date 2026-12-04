import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DMActionReference from '../components/DMActionReference.jsx'
import DeleteControl from '../components/DeleteControl.jsx'
import CampaignLibrary from '../dm/CampaignLibrary.jsx'
import ImportedRun from '../dm/ImportedRun.jsx'
import { getCampaign } from '../dm/api.js'
import SessionWorkspace from '../dm/SessionWorkspace.jsx'
import PartyPremades from '../dm/PartyPremades.jsx'
import LiveTableShare from '../dm/LiveTableShare.jsx'
import { LIBRARY_KEY, partyMemberFromSheet, savedCharacters } from '../dm/party.js'
import { downloadSessionBackup, makeSessionBackup, MAX_SESSION_BACKUP_BYTES, readSessionBackup } from '../dm/session-backup.js'
import { IMPORTED_RUNS_KEY, restoreImportedRuns, setArchived, splitArchived, startImportedRun, updateImportedRun } from '../dm/runs.js'
import ForestSceneWorkspace, { ForestSceneMap } from '../components/ForestSceneWorkspace.jsx'
import { forestSceneArtUrl } from '../components/ForestSceneArt.jsx'
import { campaign, restoreRuns, startRun, updateRun } from '../data/high-forest.js'
import { findLocalCampaign, localCampaigns } from '../data/local-campaigns.js'
import { artSummary, useCampaignArt } from '../dm/campaign-art.js'
import { addEntry, readLibrary, writeLibrary } from './companion-library.js'
import { useAuth } from '../realm/AuthProvider.jsx'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { attachTableRoom, listTableRooms, mergeRoomParty, partyFromRoom, plainError, readTableRoom } from '../dm/rooms.js'
import { RealmHeader } from '../realm/components.jsx'

const button = 'rounded border border-gold px-3 py-2 text-gold hover:bg-gold-soft disabled:opacity-50'
const field = 'rounded border border-panel-2 bg-ink px-3 py-2 text-parchment'
const panel = 'space-y-3 rounded-lg border border-panel-2 bg-panel p-4'
const GuidedBuilder = lazy(() => import('../realm/GuidedBuilder.jsx'))
const partyBuilder = { id: 'dm-party-character', name: 'DM Helper', ruleset: '5e-2024' }

export default function DMHelper() {
  // The DM Helper works without an account: sessions live in this browser.
  const { user } = useAuth()
  const owner = user?.id || 'local'
  return <CampaignRunner key={owner} storageKey={`dm-helper:runs:v1:${owner}`} signedIn={Boolean(user)} />
}

function CampaignRunner({ storageKey, signedIn }) {
  const savedHeading = useRef(null)
  const [runs, setRuns] = useState(() => {
    try { return restoreRuns(localStorage.getItem(storageKey)) } catch { return [] }
  })
  const [params, setParams] = useSearchParams()
  const activeId = params.get('run')
  const setActiveId = (id) => {
    if (id) setStartError('')
    setParams(id ? { run: id } : {}, { replace: true })
  }
  const [party, setParty] = useState([])
  const [tables, setTables] = useState([])
  const [table, setTableState] = useState(null)
  const tableRef = useRef(null)
  const tableRequest = useRef(0)
  const [tableLoading, setTableLoading] = useState(false)
  const [tableError, setTableError] = useState('')
  const setTable = (next) => { tableRef.current = next; setTableState(next) }
  const cloud = isSupabaseConfigured && !isLocalPreview && signedIn
  useEffect(() => {
    if (!cloud) return
    let active = true
    listTableRooms().then((rooms) => {
      if (active) setTables((rooms ?? []).filter((entry) => entry.role === 'dm'))
    }).catch(() => {})
    return () => { active = false }
  }, [cloud])
  const [showPremades, setShowPremades] = useState(false)
  const [building, setBuilding] = useState(false)
  const [campaignId, setCampaignId] = useState('')
  const art = useCampaignArt()
  const levelLabel = (entry) => entry.level_min === entry.level_max ? `Level ${entry.level_min}` : `Levels ${entry.level_min}–${entry.level_max}`
  const builtCampaigns = localCampaigns.filter((entry) => artSummary(art, entry.id).built)
  const plainCampaigns = localCampaigns.filter((entry) => !artSummary(art, entry.id).built)
  const [allowMismatch, setAllowMismatch] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [startError, setStartError] = useState('')
  const [starting, setStarting] = useState(false)
  const [transferError, setTransferError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [library, setLibrary] = useState(() => {
    try { return savedCharacters(localStorage.getItem(LIBRARY_KEY)) } catch { return [] }
  })
  const [imported, setImported] = useState([])
  const [importedRuns, setImportedRuns] = useState(() => {
    try { return restoreImportedRuns(localStorage.getItem(IMPORTED_RUNS_KEY)) } catch { return [] }
  })
  const [setup, setSetup] = useState(() => runs.length || importedRuns.length ? 'resume' : 'start')
  const run = runs.find((entry) => entry.id === activeId)
  const importedRun = importedRuns.find((entry) => entry.id === activeId)
  const scene = campaign.scenes.find(({ id }) => id === run?.sceneId)
  const ready = imported.filter((entry) => entry.status === 'ready')
  const chosen = ready.find((entry) => entry.id === campaignId)
  const localPackage = findLocalCampaign(campaignId)
  const levels = chosen ? [chosen.levelMin, chosen.levelMax] : localPackage ?
    [localPackage.level_min, localPackage.level_max] : [campaign.level, campaign.level]
  const mismatch = levels[0] > 0 && party.some((character) => character.level < levels[0] || character.level > levels[1])
  const levelText = levels[0] === levels[1] ? `level ${levels[0]}` : `levels ${levels[0]}–${levels[1]}`

  function saveImported(next) {
    setImportedRuns(next)
    try {
      localStorage.setItem(IMPORTED_RUNS_KEY, JSON.stringify(next))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }

  function save(next) {
    setRuns(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }

  // One list for the saved-sessions screen: campaign sessions first, then the built-in example.
  const sessions = [
    ...importedRuns.map((entry) => ({ id: entry.id, archived: Boolean(entry.archived), imported: true,
      verb: entry.finished ? 'Review' : 'Resume', label: `${entry.campaignTitle} · ${entry.party.map((hero) => hero.name).join(', ')}` })),
    ...runs.map((entry) => ({ id: entry.id, archived: Boolean(entry.archived), imported: false,
      verb: entry.finished ? 'Review' : 'Resume', label: `${campaign.title} · ${campaign.scenes.find(({ id }) => id === entry.sceneId).title}` })),
  ]
  const { current: currentSessions, archived: archivedSessions } = splitArchived(sessions)

  function archiveSession(entry, archived) {
    if (entry.imported) saveImported(setArchived(importedRuns, entry.id, archived))
    else save(setArchived(runs, entry.id, archived))
  }

  function deleteSession(entry) {
    const key = entry.imported ? IMPORTED_RUNS_KEY : storageKey
    try {
      const current = localStorage.getItem(key)
      const stored = current === null ? (entry.imported ? importedRuns : runs) : JSON.parse(current)
      const next = stored.filter(({ id }) => id !== entry.id)
      const serialized = JSON.stringify(next)
      localStorage.setItem(key, serialized)
      if (entry.imported) setImportedRuns(restoreImportedRuns(serialized))
      else setRuns(restoreRuns(serialized))
      setSaveError(false)
      setTransferError('')
      savedHeading.current?.focus()
    } catch {
      setTransferError('Could not delete the session from browser storage. Try again.')
    }
  }

  function deleteControl(entry) {
    return <DeleteControl name={entry.label} buttonClass="dm-control" className="flex flex-wrap items-center gap-2"
      description="The party’s session progress, notes, and fights will be permanently deleted."
      onDelete={() => deleteSession(entry)} />
  }

  function addMember(member) {
    setParty((current) => [...current, member])
    setAllowMismatch(false)
  }

  function finishCharacter(sheet) {
    const { entry, entries } = addEntry(readLibrary(), sheet)
    writeLibrary(entries)
    const member = partyMemberFromSheet(entry)
    setLibrary((current) => [member, ...current])
    addMember(member)
    setBuilding(false)
  }

  async function chooseTable(roomId) {
    setStartError('')
    setTableError('')
    const request = ++tableRequest.current
    // Heroes to drop come from the table held when the result is applied, never from an earlier render.
    const apply = (next, roomParty) => {
      const dropped = tableRef.current?.heroIds ?? []
      setParty((current) => {
        const own = current.filter(({ id }) => !dropped.includes(id))
        return roomParty ? mergeRoomParty(own, roomParty) : own
      })
      setTable(next)
      setAllowMismatch(false)
    }
    if (!roomId) { apply(null); return }
    setTableLoading(true)
    try {
      const room = await readTableRoom(roomId)
      if (request !== tableRequest.current) return
      const roomParty = partyFromRoom(room)
      apply({ id: roomId, name: room.name, heroIds: roomParty.map(({ id }) => id) }, roomParty)
    } catch {
      if (request !== tableRequest.current) return
      apply(null)
      setTableError('Could not open that table. Try again.')
    } finally {
      if (request === tableRequest.current) setTableLoading(false)
    }
  }

  // Connects a freshly created run to the chosen table; the run is kept either way.
  async function withTable(newRun, title) {
    if (!table) return newRun
    try {
      await attachTableRoom(table.id, newRun.id, title, newRun.party)
      return { ...newRun, roomId: table.id }
    } catch (error) {
      setTransferError(`The session started, but the table could not be connected: ${plainError(error)}`)
      return newRun
    }
  }

  async function begin() {
    if (starting || !party.length || !campaignId || (mismatch && !allowMismatch)) return
    setStartError('')
    setTransferError('')
    if (chosen || localPackage) {
      setStarting(true)
      try {
        const pkg = localPackage ?? (await getCampaign(chosen.id)).package
        const newRun = await withTable(startImportedRun(pkg, party), pkg.title)
        saveImported([newRun, ...importedRuns])
        setActiveId(newRun.id)
      } catch (error) { setStartError(error.message) }
      finally { setStarting(false) }
      return
    }
    if (campaignId !== campaign.id) return
    setStarting(true)
    try {
      const newRun = await withTable(startRun(party), campaign.title)
      save([newRun, ...runs])
      setActiveId(newRun.id)
    } catch (error) { setStartError(error.message) }
    finally { setStarting(false) }
  }

  function changeRun(changes) {
    save(runs.map((entry) => entry.id === activeId ? updateRun(entry, changes) : entry))
  }

  async function exportSession() {
    const active = run ?? importedRun
    if (!active || exporting) return
    setTransferError('')
    setExporting(true)
    try {
      const pkg = run || findLocalCampaign(active.campaignId) ? undefined :
        active.packageSnapshot ?? (await getCampaign(active.campaignId)).package
      downloadSessionBackup(makeSessionBackup(active, pkg), active.campaignTitle ?? campaign.title)
    } catch (error) { setTransferError(error.message) }
    finally { setExporting(false) }
  }

  async function restoreSession(event) {
    const input = event.currentTarget
    const [file] = input.files
    input.value = ''
    if (!file) return
    setTransferError('')
    try {
      if (file.size > MAX_SESSION_BACKUP_BYTES) throw new Error('This backup is too large.')
      const restored = readSessionBackup(await file.text())
      const next = [restored.run, ...(restored.forest ? runs : importedRuns)]
      localStorage.setItem(restored.forest ? storageKey : IMPORTED_RUNS_KEY, JSON.stringify(next))
      if (restored.forest) setRuns(next)
      else setImportedRuns(next)
      setSaveError(false)
      setActiveId(restored.run.id)
    } catch (error) { setTransferError(error.message) }
  }

  return <div className="sr-app">
    <RealmHeader back="/menu" />
    <main className="dm-workspace space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl text-gold">Run a game</h1>
        {(run || importedRun) && <div className="flex flex-wrap gap-2">
          <button type="button" className="dm-control" disabled={exporting} onClick={exportSession}>
            {exporting ? 'Preparing backup…' : 'Export session'}
          </button>
          <button className="dm-control" onClick={() => {
          setSetup('resume')
          setTransferError('')
          setActiveId(null)
        }}>← Session library</button></div>}
      </header>
      {saveError && <p role="alert">Browser storage is unavailable. This session may be lost on reload.</p>}
      {transferError && <p role="alert">{transferError}</p>}
      {!run && !importedRun && <>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Session setup">
          {[['resume', 'Resume a session'], ['start', 'Start a game'], ['import', 'Import a campaign']].map(([key, label]) =>
            <button type="button" className="dm-control" key={key} aria-pressed={setup === key} onClick={() => setSetup(key)}>{label}</button>)}
        </div>
        <div hidden={setup !== 'import'}><CampaignLibrary onChange={setImported} /></div>
      </>}
      {importedRun ? <ImportedRun key={importedRun.id} run={importedRun}
        localPackage={findLocalCampaign(importedRun.campaignId) ?? importedRun.packageSnapshot}
        onChange={(changes, pkg) => saveImported(importedRuns.map((entry) => entry.id === importedRun.id ? updateImportedRun(entry, changes, pkg) : entry))} />
      : !run ? <>
        {setup === 'resume' && <section className={panel} aria-labelledby="dm-saved">
          <h2 id="dm-saved" className="text-xl text-gold" ref={savedHeading} tabIndex={-1}>Saved sessions</h2>
          <label className="grid gap-1">
            Restore a session backup
            <input type="file" accept=".json,application/json" onChange={restoreSession} />
          </label>
          {!runs.length && !importedRuns.length && <p>No saved sessions yet. Choose Start a game to create one.</p>}
          {sessions.length > 0 && !currentSessions.length && <p>Every saved session is archived. Open the archive below to bring one back.</p>}
          <ul className="grid gap-2">
            {currentSessions.map((entry) => <li key={entry.id} className="flex flex-wrap items-center gap-2">
              <button className={button} onClick={() => setActiveId(entry.id)}>{entry.verb} · {entry.label}</button>
              <button type="button" className="dm-control" aria-label={`Archive ${entry.label}`}
                onClick={() => archiveSession(entry, true)}>Archive</button>
              {deleteControl(entry)}
            </li>)}
          </ul>
          {archivedSessions.length > 0 && <details>
            <summary className="cursor-pointer text-gold">Archived sessions ({archivedSessions.length})</summary>
            <p className="pt-2 text-sm text-muted">Archived sessions keep all their progress. Restore one to put it back in the list above.</p>
            <ul className="grid gap-2 pt-2">
              {archivedSessions.map((entry) => <li key={entry.id} className="flex flex-wrap items-center gap-2">
                <span>{entry.label}</span>
                <button type="button" className="dm-control" aria-label={`Restore ${entry.label}`}
                  onClick={() => archiveSession(entry, false)}>Restore</button>
                <button type="button" className="dm-control" aria-label={`Open ${entry.label}`}
                  onClick={() => setActiveId(entry.id)}>Open</button>
                {deleteControl(entry)}
              </li>)}
            </ul>
          </details>}
        </section>}
        {setup === 'start' && building && <section aria-label="Build a party character">
          <button type="button" className="dm-control" onClick={() => setBuilding(false)}>Back to party setup</button>
          <Suspense fallback={<p role="status">Opening the character builder…</p>}>
            <GuidedBuilder local realm={partyBuilder} userId={storageKey} onComplete={finishCharacter} />
          </Suspense>
        </section>}
        {setup === 'start' && !building && <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className={panel} aria-labelledby="dm-party">
          <h2 id="dm-party" className="text-xl text-gold">1. Make a party</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Ways to add a character">
            <button type="button" className="dm-control" aria-expanded={showPremades}
              onClick={() => setShowPremades((shown) => !shown)}>Choose a premade</button>
            <button type="button" className="dm-control" onClick={() => setBuilding(true)}>Build a custom character</button>
          </div>
          {showPremades && <PartyPremades party={party}
            onAdd={(entry) => addMember(partyMemberFromSheet(entry))} />}
          {library.length > 0 && <div className="grid gap-2">
            <h3 className="text-lg text-gold">From your saved characters</h3>
            <div className="flex flex-wrap gap-2">{library.map((hero) => {
              const added = party.some((member) => member.sourceId && member.sourceId === hero.sourceId)
              return <button key={hero.id} type="button" className={button} disabled={added}
                onClick={() => addMember({ ...hero, id: crypto.randomUUID() })}>
                {added ? '✓ ' : '+ '}{hero.name} · Level {hero.level} {hero.className}</button>
            })}</div>
            <p className="text-sm text-muted">Saved characters bring a copy of their full sheet into this session.</p>
          </div>}
          {tables.length > 0 && <label className="grid max-w-lg gap-1">Play with my table
            <select className={field} value={table?.id ?? ''} disabled={tableLoading} onChange={(event) => chooseTable(event.target.value)}>
              <option value="">No table</option>
              {tables.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </select></label>}
          {tableError && <p role="alert">{tableError}</p>}
          <ul className="grid gap-2">
            {party.map((hero) => <li key={hero.id} className="flex flex-wrap items-center gap-3">
              <span>{hero.name} · Level {hero.level} {hero.className}{hero.maxHp ? ` · ${hero.maxHp} HP` : ''}{hero.ac ? ` · AC ${hero.ac}` : ''}</span>
              {table?.heroIds.includes(hero.id) ? <span className="text-sm text-muted">From {table.name}</span> : <button className={button} aria-label={`Remove ${hero.name}`} onClick={() => {
                setParty(party.filter(({ id }) => id !== hero.id))
                setAllowMismatch(false)
              }}>Remove</button>}
            </li>)}
          </ul>
        </section>
        <section className={panel} aria-labelledby="dm-campaign">
          <h2 id="dm-campaign" className="text-xl text-gold">2. Choose a campaign</h2>
          <label className="grid max-w-lg gap-1">Campaign<select aria-label="Campaign" className={field} value={campaignId} onChange={(event) => {
            setCampaignId(event.target.value)
            setAllowMismatch(false)
            setStartError('')
          }}>
            <option value="">Select a campaign</option>
            {builtCampaigns.length > 0 && <optgroup label="★ Fully built: pictures, boards and portraits">
              {builtCampaigns.map((entry) => <option key={entry.id} value={entry.id}>★ {entry.title} · {levelLabel(entry)}</option>)}
            </optgroup>}
            <optgroup label={builtCampaigns.length > 0 ? 'Playable, no pictures yet' : 'Built-in campaigns'}>
              {plainCampaigns.map((entry) => <option key={entry.id} value={entry.id}>{entry.title} · {levelLabel(entry)}</option>)}
            </optgroup>
            {ready.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}{entry.levelMin > 0 ? ` · Levels ${entry.levelMin}–${entry.levelMax}` : ''}</option>)}
            <option value={campaign.id}>{campaign.title} · Level {campaign.level} (built-in example)</option>
          </select></label>
          {localPackage && (() => {
            const { built, pictures, boards, portraits } = artSummary(art, localPackage.id)
            return <p className="text-sm text-muted">{built
              ? <><span className="text-gold">★ Fully built.</span> {pictures} scene pictures, {boards} battle boards and {portraits} character portraits are ready.</>
              : 'Playable: all scenes, fights and characters are written. No pictures, boards or portraits have been made for it yet.'}</p>
          })()}
          {campaignId && mismatch && <label className="flex items-center gap-2">
            <input type="checkbox" checked={allowMismatch} onChange={(event) => setAllowMismatch(event.target.checked)} />
            Continue with this party. The adventure recommends {levelText}.
          </label>}
          <button className={button} disabled={starting || !party.length || !campaignId || (mismatch && !allowMismatch)} onClick={begin}>{starting ? 'Opening campaign…' : 'Start session'}</button>
          {startError && <p role="alert">⚠ {startError}</p>}
        </section>
        </div>}
        <DMActionReference />
      </> : <ForestRun key={run.id} run={run} scene={scene} onChange={changeRun} />}
    </main>
  </div>
}

function ForestRun({ run, scene, onChange }) {
  const [tool, setTool] = useState('scene')
  const [roomLink, setRoomLink] = useState('none')

  function goTo(sceneId) {
    onChange({ sceneId })
    setTool('scene')
  }

  return <div className="grid gap-3">
    <LiveTableShare runId={run.id} scene={{ campaignTitle: campaign.title, title: scene.title,
      readAloud: scene.read, picture: forestSceneArtUrl(scene.id) }} roomId={run.roomId ?? null} roomLink={roomLink} />
    <SessionWorkspace runId={run.id} roomId={run.roomId ?? null} onRoom={(roomId) => onChange({ roomId })} onRoomLink={setRoomLink} title={campaign.title} sceneTitle={scene.title} tool={tool} onTool={setTool}
    onPartySync={(campaignSheets) => onChange({ campaignSheets })}
    party={run.party} onHeroUpdate={(heroUpdate) => onChange({ heroUpdate })}
    combat={run.combat} onCombat={(combat) => onChange({ combat })}
    notes={run.notes} onNotes={(notes) => onChange({ notes })}
    map={<ForestSceneMap key={scene.id} scene={scene} />}
    locations={<nav className={panel} aria-label="Campaign locations">
            <h3 className="text-lg text-gold">Locations</h3>
            <ol className="grid gap-2">
              {campaign.scenes.map(({ id, title }) => <li key={id}><button
                className={`${button} w-full text-left ${id === scene.id ? 'bg-gold-soft font-bold' : ''}`}
                aria-current={id === scene.id ? 'location' : undefined}
                onClick={() => goTo(id)}>{title}</button></li>)}
            </ol>
          </nav>}>
          <article className={panel} aria-label="Scene narration">
            <ForestSceneWorkspace key={scene.id} scene={scene} />
            <div className="flex flex-wrap gap-2">
              {scene.next.map((id) => <button key={id} className={button} onClick={() => goTo(id)}>
                Continue to {campaign.scenes.find((entry) => entry.id === id).title}
              </button>)}
              {!scene.next.length && (run.finished ? <p role="status">Session complete</p> :
                <button className={button} onClick={() => onChange({ finished: true })}>Finish session</button>)}
            </div>
          </article>
    </SessionWorkspace>
  </div>
}

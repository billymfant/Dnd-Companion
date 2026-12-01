import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DMActionReference from '../components/DMActionReference.jsx'
import CampaignFiles from '../components/CampaignFiles.jsx'
import ForestSceneWorkspace from '../components/ForestSceneWorkspace.jsx'
import { CLASSES } from '../data/srd/classes.js'
import { campaign, restoreRuns, startRun, updateRun } from '../data/high-forest.js'
import { useAuth } from '../realm/AuthProvider.jsx'
import { RealmHeader } from '../realm/components.jsx'

const button = 'rounded border border-gold px-3 py-2 text-gold hover:bg-gold-soft disabled:opacity-50'
const field = 'rounded border border-panel-2 bg-ink px-3 py-2 text-parchment'
const panel = 'space-y-3 rounded-lg border border-panel-2 bg-panel p-4'

export default function DMHelper() {
  const { user } = useAuth()
  return <CampaignRunner key={user.id} userId={user.id} storageKey={`dm-helper:runs:v1:${user.id}`} />
}

function CampaignRunner({ storageKey, userId }) {
  const [runs, setRuns] = useState(() => {
    try { return restoreRuns(localStorage.getItem(storageKey)) } catch { return [] }
  })
  const [params, setParams] = useSearchParams()
  const activeId = params.get('run')
  const setActiveId = (id) => setParams(id ? { run: id } : {}, { replace: true })
  const [party, setParty] = useState([])
  const [name, setName] = useState('')
  const [className, setClassName] = useState(CLASSES[0].name)
  const [level, setLevel] = useState(String(campaign.level))
  const [campaignId, setCampaignId] = useState('')
  const [allowMismatch, setAllowMismatch] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const run = runs.find((entry) => entry.id === activeId)
  const scene = campaign.scenes.find(({ id }) => id === run?.sceneId)
  const mismatch = party.some((character) => character.level !== campaign.level)

  function save(next) {
    setRuns(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }

  function addCharacter(event) {
    event.preventDefault()
    if (!name.trim() || !Number.isInteger(Number(level)) || Number(level) < 1 || Number(level) > 20) return
    setParty([...party, { id: crypto.randomUUID(), name: name.trim(), className, level: Number(level) }])
    setName('')
    setAllowMismatch(false)
  }

  function begin() {
    if (!party.length || campaignId !== campaign.id || (mismatch && !allowMismatch)) return
    const newRun = startRun(party)
    save([newRun, ...runs])
    setActiveId(newRun.id)
  }

  function changeRun(changes) {
    save(runs.map((entry) => entry.id === activeId ? updateRun(entry, changes) : entry))
  }

  return <div className="sr-app">
    <RealmHeader back="/menu" />
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl text-gold">DM Helper</h1>
        {run && <button className={button} onClick={() => setActiveId(null)}>Session library</button>}
      </header>
      {saveError && <p role="alert">Browser storage is unavailable. This session may be lost on reload.</p>}
      {!run && <CampaignFiles userId={userId} />}
      <DMActionReference />
      {!run ? <>
        {runs.length > 0 && <section className={panel} aria-labelledby="dm-saved">
          <h2 id="dm-saved" className="text-xl text-gold">Saved sessions</h2>
          <ul className="grid gap-2">
            {runs.map((entry) => <li key={entry.id}>
              <button className={button} onClick={() => setActiveId(entry.id)}>
                {entry.finished ? 'Review' : 'Resume'} · {entry.party.map((hero) => hero.name).join(', ')} · {campaign.scenes.find(({ id }) => id === entry.sceneId).title}
              </button>
            </li>)}
          </ul>
        </section>}
        <section className={panel} aria-labelledby="dm-party">
          <h2 id="dm-party" className="text-xl text-gold">1. Make a party</h2>
          <p>Enter the characters your players have chosen. Keep their full sheets handy at the table.</p>
          <form onSubmit={addCharacter} className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1">Character name<input className={field} required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} /></label>
            <label className="grid gap-1">Class<select aria-label="Class" className={field} value={className} onChange={(event) => setClassName(event.target.value)}>
              {CLASSES.map(({ name: label }) => <option key={label}>{label}</option>)}
            </select></label>
            <label className="grid gap-1">Level<input className={`${field} w-20`} type="number" min="1" max="20" required value={level} onChange={(event) => setLevel(event.target.value)} /></label>
            <button className={button}>Add character</button>
          </form>
          <ul className="grid gap-2">
            {party.map((hero) => <li key={hero.id} className="flex flex-wrap items-center gap-3">
              <span>{hero.name} · Level {hero.level} {hero.className}</span>
              <button className={button} aria-label={`Remove ${hero.name}`} onClick={() => {
                setParty(party.filter(({ id }) => id !== hero.id))
                setAllowMismatch(false)
              }}>Remove</button>
            </li>)}
          </ul>
        </section>
        <section className={panel} aria-labelledby="dm-campaign">
          <h2 id="dm-campaign" className="text-xl text-gold">2. Choose a campaign</h2>
          <label className="grid max-w-lg gap-1">Campaign<select aria-label="Campaign" className={field} value={campaignId} onChange={(event) => setCampaignId(event.target.value)}>
            <option value="">Select a campaign</option>
            <option value={campaign.id}>{campaign.title} · Level {campaign.level}</option>
          </select></label>
          {campaignId && mismatch && <label className="flex items-center gap-2">
            <input type="checkbox" checked={allowMismatch} onChange={(event) => setAllowMismatch(event.target.checked)} />
            Continue with this party. The adventure recommends level {campaign.level}.
          </label>}
          <button className={button} disabled={!party.length || !campaignId || (mismatch && !allowMismatch)} onClick={begin}>Start session</button>
        </section>
      </> : <>
        <div>
          <h2 className="text-xl text-gold">{campaign.title}</h2>
          <p>{run.party.map((hero) => `${hero.name} (Lv. ${hero.level})`).join(' · ')}</p>
          <p className="text-sm text-muted">{campaign.credit} · Progress saves in this browser.</p>
        </div>
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <nav className={panel} aria-label="Campaign locations">
            <h3 className="text-lg text-gold">Locations</h3>
            <ol className="grid gap-2">
              {campaign.scenes.map(({ id, title }) => <li key={id}><button
                className={`${button} w-full text-left ${id === scene.id ? 'bg-gold-soft font-bold' : ''}`}
                aria-current={id === scene.id ? 'location' : undefined}
                onClick={() => changeRun({ sceneId: id })}>{title}</button></li>)}
            </ol>
          </nav>
          <article className={panel}>
            <h3 className="text-2xl text-gold">{scene.title}</h3>
            <ForestSceneWorkspace key={scene.id} scene={scene} />
            <label className="grid gap-1">Session notes<textarea rows={4} className={field} value={run.notes}
              onChange={(event) => changeRun({ notes: event.target.value })} /></label>
            <div className="flex flex-wrap gap-2">
              {scene.next.map((id) => <button key={id} className={button} onClick={() => changeRun({ sceneId: id })}>
                Continue to {campaign.scenes.find((entry) => entry.id === id).title}
              </button>)}
              {!scene.next.length && (run.finished ? <p role="status">Session complete</p> :
                <button className={button} onClick={() => changeRun({ finished: true })}>Finish session</button>)}
            </div>
          </article>
        </div>
      </>}
    </main>
  </div>
}

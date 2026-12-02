import { useEffect, useRef, useState } from 'react'
import { getCampaign, askHelper } from './api.js'
import { startCombat } from './combat.js'
import { toggleFound } from './runs.js'
import TableTools from './TableTools.jsx'

const button = 'rounded border border-gold px-3 py-2 text-gold hover:bg-gold-soft disabled:opacity-50'
const field = 'rounded border border-panel-2 bg-ink px-3 py-2 text-parchment'
const panel = 'grid gap-3 rounded-lg border border-panel-2 bg-panel p-4'
const heading = 'text-lg text-gold'

const pages = (from, to) => (from > 0 ? `p. ${from}${to > from ? `–${to}` : ''}` : '')
const KIND = { social: 'Conversation', exploration: 'Exploration', combat: 'Combat', puzzle: 'Puzzle', travel: 'Travel', rest: 'Rest', mixed: 'Mixed' }

function Items({ title, items }) {
  if (!items?.length) return null
  return <section className="grid gap-1"><h4 className={heading}>{title}</h4><ul className="grid list-disc gap-1 pl-5">{items.map((item, i) => <li key={i}>{item}</li>)}</ul></section>
}

// A list the DM ticks off as the players find things, saved with the session.
function Checklist({ title, items, group, sceneId, run, onChange }) {
  if (!items?.length) return null
  const done = run.found?.[sceneId] || []
  return <section className="grid gap-1"><h4 className={heading}>{title}</h4>
    <ul className="grid gap-1">{items.map((item, i) => {
      const key = `${group}:${i}`
      return <li key={i}><label className="flex min-h-11 items-start gap-3">
        <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" checked={done.includes(key)}
          onChange={() => onChange({ found: toggleFound(run.found, sceneId, key) })} />
        <span className={done.includes(key) ? 'text-muted line-through' : ''}>{item}</span></label></li>
    })}</ul></section>
}

function Overview({ pkg }) {
  return <article className={panel}>
    <h3 className="!text-2xl text-gold">Before you play</h3>
    <p className="text-sm text-muted">{[pkg.ruleset, pkg.level_min > 0 && `levels ${pkg.level_min}–${pkg.level_max}`, pkg.party_size && `party of ${pkg.party_size}`, pkg.estimated_sessions && `about ${pkg.estimated_sessions} session(s)`].filter(Boolean).join(' · ')}</p>
    <section className="grid gap-2"><h4 className={heading}>What this adventure is</h4>{pkg.overview.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</section>
    <section className="grid gap-2"><h4 className={heading}>How it flows</h4>{pkg.how_it_flows.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</section>
    <Items title="Ways to start" items={pkg.hooks} />
    <Items title="Prepare before the first session" items={pkg.prep_checklist} />
    <Items title="Where new DMs get stuck" items={pkg.watch_outs} />
    {pkg.npcs.length > 0 && <section className="grid gap-2"><h4 className={heading}>Characters to know</h4>
      <div className="grid gap-2 md:grid-cols-2">{pkg.npcs.map((npc) => <Npc key={npc.id} npc={npc} />)}</div></section>}
  </article>
}

function Npc({ npc }) {
  return <div className="grid gap-1 rounded border border-panel-2 p-3">
    <strong>{npc.name}{npc.role && <span className="font-normal text-muted"> · {npc.role}</span>}</strong>
    {npc.wants && <span><em>Wants:</em> {npc.wants}</span>}
    {npc.personality && <span><em>Manner:</em> {npc.personality}</span>}
    {npc.voice_tip && <span><em>Playing them:</em> {npc.voice_tip}</span>}
    {npc.secret && <details><summary className="cursor-pointer text-gold">Secret (DM only)</summary><span>{npc.secret}</span></details>}
  </div>
}

const QUICK = [
  'My players did something the adventure does not cover. What do I do?',
  'Give me a short description of this place to read aloud.',
  'How do I run this encounter, step by step?',
  'The scene is dragging. How do I move things along?',
]
const OVERVIEW_QUICK = [
  'What should I prepare before the first session? Give me a checklist for tonight.',
  'Write a short recap of the story so far from my session notes, to read to the players next time.',
  'Which three things in this adventure are most likely to go wrong, and how do I recover?',
]

function AskHelper({ campaignId, sceneId, run }) {
  const [question, setQuestion] = useState('')
  const [useSource, setUseSource] = useState(false)
  const [busy, setBusy] = useState(false)
  const [answers, setAnswers] = useState([])
  const [error, setError] = useState('')
  const abort = useRef(null)
  useEffect(() => () => abort.current?.abort(), [])

  async function ask(text) {
    const asked = text.trim()
    if (!asked || busy) return
    setBusy(true); setError('')
    const entryId = crypto.randomUUID()
    setAnswers((all) => [{ id: entryId, question: asked, text: '' }, ...all])
    abort.current = new AbortController()
    try {
      await askHelper(campaignId, { sceneId, question: asked, notes: run.notes, party: run.party, useSource },
        (full) => setAnswers((all) => all.map((a) => a.id === entryId ? { ...a, text: full } : a)), abort.current.signal)
      setQuestion('')
    } catch (e) {
      if (e.name !== 'AbortError') { setError(e.message); setAnswers((all) => all.filter((a) => a.id !== entryId || a.text)) }
    } finally { setBusy(false) }
  }

  return <section className="grid gap-3 rounded border border-gold p-3" aria-labelledby="ask-helper">
    <h4 id="ask-helper" className={heading}>Ask the helper</h4>
    <div className="flex flex-wrap gap-2">{(sceneId ? QUICK : OVERVIEW_QUICK).map((q) => <button key={q} type="button" className="rounded border border-panel-2 px-3 py-2 text-left text-sm hover:border-gold disabled:opacity-50" disabled={busy} onClick={() => ask(q)}>{q}</button>)}</div>
    <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); ask(question) }}>
      <label className="grid gap-1">Your question<textarea className={field} rows={2} maxLength={2000} value={question} disabled={busy}
        onChange={(e) => setQuestion(e.target.value)} placeholder="The rogue wants to pick the priest's pocket mid-conversation. How do I handle it?" /></label>
      <div className="flex flex-wrap items-center gap-3">
        <button className={button} disabled={busy || !question.trim()}>{busy ? 'Thinking…' : 'Ask'}</button>
        {busy && <button type="button" className="sr-text-button" onClick={() => abort.current?.abort()}>Stop</button>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={useSource} onChange={(e) => setUseSource(e.target.checked)} /> Also re-read the original PDF (slower and costs more)</label>
      </div>
    </form>
    {error && <p role="alert">⚠ {error}</p>}
    <div className="grid gap-3" aria-live="polite">{answers.map((a) => <div key={a.id} className="grid gap-1 rounded bg-ink p-3">
      <span className="text-sm text-muted">{a.question}</span>
      <div className="grid gap-2 whitespace-pre-wrap">{a.text || 'Thinking…'}</div>
    </div>)}</div>
  </section>
}

function Scene({ pkg, scene, run, onChange }) {
  const chapter = pkg.chapters.find((c) => c.id === scene.chapterId)
  const here = pkg.npcs.filter((npc) => scene.npcIds.includes(npc.id))
  const order = pkg.scenes.map((s) => s.id)
  const nextInBook = pkg.scenes[order.indexOf(scene.id) + 1]
  const linked = scene.leads_to.filter((link) => link.sceneId)
  return <article className={panel}>
    <header className="grid gap-1">
      <p className="text-sm text-muted">{[chapter?.title, KIND[scene.kind], pages(scene.page_start, scene.page_end)].filter(Boolean).join(' · ')}</p>
      <h3 className="!text-2xl text-gold">{scene.title}</h3>
      <p>{scene.summary}</p>
    </header>
    {scene.read_aloud && <section className="grid gap-1"><h4 className={heading}>Read aloud</h4>
      <blockquote className="border-l-2 border-gold pl-3 italic">{scene.read_aloud}</blockquote></section>}
    {scene.dm_notes && <section className="grid gap-1"><h4 className={heading}>How to run it (DM only)</h4>
      <div className="whitespace-pre-wrap">{scene.dm_notes}</div></section>}
    {scene.dm_tip && <p className="rounded border border-panel-2 p-3"><strong>Tip for a new DM:</strong> {scene.dm_tip}</p>}
    {here.length > 0 && <section className="grid gap-2"><h4 className={heading}>Who is here</h4>
      <div className="grid gap-2 md:grid-cols-2">{here.map((npc) => <Npc key={npc.id} npc={npc} />)}</div></section>}
    {scene.encounters.length > 0 && <section className="grid gap-2"><h4 className={heading}>Encounters</h4>
      {scene.encounters.map((enc, i) => <div key={i} className="grid gap-1 rounded border border-panel-2 p-3">
        <strong>{enc.name}{enc.page > 0 && <span className="font-normal text-muted"> · p. {enc.page}</span>}</strong>
        {enc.creatures && <span><em>Creatures:</em> {enc.creatures}</span>}
        {enc.difficulty && <span><em>How dangerous:</em> {enc.difficulty}</span>}
        {enc.tactics && <span><em>How they act:</em> {enc.tactics}</span>}
        <div><button type="button" className={button} disabled={Boolean(run.combat)}
          onClick={() => onChange({ combat: startCombat({ party: run.party, creatures: enc.creatures }) })}>
          {run.combat ? 'A fight is already running' : 'Run this fight'}</button></div>
      </div>)}</section>}
    {scene.checks.length > 0 && <section className="grid gap-2"><h4 className={heading}>Rolls to call for</h4>
      {scene.checks.map((check, i) => <div key={i} className="grid gap-1 rounded border border-panel-2 p-3">
        <strong>{check.check}{check.dc && ` · DC ${check.dc}`}</strong>
        {check.when && <span><em>When:</em> {check.when}</span>}
        {check.on_success && <span><em>Success:</em> {check.on_success}</span>}
        {check.on_failure && <span><em>Failure:</em> {check.on_failure}</span>}
      </div>)}</section>}
    <Checklist title="Clues the players can find" items={scene.clues} group="clues" sceneId={scene.id} run={run} onChange={onChange} />
    <Checklist title="Rewards" items={scene.rewards} group="rewards" sceneId={scene.id} run={run} onChange={onChange} />
    {scene.if_players.length > 0 && <section className="grid gap-1"><h4 className={heading}>If the players…</h4>
      {scene.if_players.map((item, i) => <details key={i} className="rounded border border-panel-2 p-3">
        <summary className="cursor-pointer">{item.situation}</summary><p className="pt-2">{item.response}</p></details>)}</section>}

    <AskHelper key={scene.id} campaignId={pkg.id} sceneId={scene.id} run={run} />

    <label className="grid gap-1">Session notes<textarea rows={4} className={field} value={run.notes} onChange={(e) => onChange({ notes: e.target.value })} /></label>

    <section className="grid gap-2" aria-label="Where next">
      <h4 className={heading}>Where next</h4>
      <div className="flex flex-wrap gap-2">
        {linked.map((link) => <button key={link.sceneId} className={`${button} text-left`} onClick={() => onChange({ sceneId: link.sceneId })}>
          {pkg.scenes.find((s) => s.id === link.sceneId).title}{link.when && <span className="block text-sm text-muted">{link.when}</span>}</button>)}
        {nextInBook && !linked.some((link) => link.sceneId === nextInBook.id) &&
          <button className={button} onClick={() => onChange({ sceneId: nextInBook.id })}>Next in the book: {nextInBook.title}</button>}
        {!nextInBook && (run.finished ? <p role="status">Adventure complete</p> : <button className={button} onClick={() => onChange({ finished: true })}>Finish the adventure</button>)}
      </div>
      {scene.leads_to.filter((link) => !link.sceneId).map((link, i) => <p key={i} className="text-sm text-muted">Also possible: {link.title}{link.when && ` (${link.when})`}</p>)}
    </section>
  </article>
}

// The at-the-table view for an imported campaign.
export default function ImportedRun({ run, onChange }) {
  const [pkg, setPkg] = useState(null)
  const [error, setError] = useState('')
  const [showOverview, setShowOverview] = useState(run.visited.length <= 1 && !run.notes)
  const top = useRef(null)

  useEffect(() => {
    let alive = true
    getCampaign(run.campaignId)
      .then((data) => { if (alive) data.package ? setPkg(data.package) : setError('This campaign is not ready yet.') })
      .catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [run.campaignId])

  if (error) return <p role="alert">⚠ {error} Your session notes are safe: {run.notes || '(none yet)'}</p>
  if (!pkg) return <p role="status">Opening {run.campaignTitle}…</p>

  const scene = pkg.scenes.find((s) => s.id === run.sceneId) || pkg.scenes[0]
  const change = (changes) => {
    onChange(changes, pkg)
    if (changes.sceneId) { setShowOverview(false); top.current?.scrollIntoView({ block: 'start' }) }
  }

  return <>
    <div ref={top} className="grid gap-1">
      <h2 className="text-xl text-gold">{pkg.title}</h2>
      <p>{run.party.map((hero) => `${hero.name} (Lv. ${hero.level} ${hero.className})`).join(' · ')}</p>
      <p className="text-sm text-muted">{pkg.credit && `${pkg.credit} · `}Progress saves in this browser.</p>
    </div>
    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
      <nav className={`${panel} md:sticky md:top-4 md:max-h-[90vh] md:overflow-y-auto`} aria-label="Campaign scenes">
        <button className={`${button} w-full text-left ${showOverview ? 'bg-gold-soft font-bold' : ''}`} onClick={() => setShowOverview(true)}>Before you play</button>
        {pkg.chapters.map((chapter) => <div key={chapter.id} className="grid gap-2">
          <h3 className={heading}>{chapter.title}</h3>
          <ol className="grid gap-2">{chapter.sceneIds.map((id) => {
            const entry = pkg.scenes.find((s) => s.id === id)
            const current = !showOverview && id === scene.id
            return <li key={id}><button className={`${button} w-full text-left ${current ? 'bg-gold-soft font-bold' : ''}`}
              aria-current={current ? 'location' : undefined} onClick={() => change({ sceneId: id })}>
              {entry.title}{run.visited.includes(id) && !current && <span className="text-sm text-muted"> · visited</span>}</button></li>
          })}</ol>
        </div>)}
      </nav>
      <div className="grid gap-4">
      <TableTools combat={run.combat} onCombat={(combat) => change({ combat })} party={run.party} />
      {showOverview
        ? <div className="grid gap-4"><Overview pkg={pkg} /><AskHelper campaignId={pkg.id} sceneId="" run={run} />
          <div><button className={button} onClick={() => change({ sceneId: scene.id })}>{run.visited.length > 1 ? `Back to ${scene.title}` : `Start at ${scene.title}`}</button></div></div>
        : <Scene pkg={pkg} scene={scene} run={run} onChange={change} />}
      </div>
    </div>
  </>
}

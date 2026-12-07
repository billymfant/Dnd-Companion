import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCampaign, askHelper } from './api.js'
import { baselineParty, scaleRoster, startCombat } from './combat.js'
import { toggleFound } from './runs.js'
import SessionWorkspace from './SessionWorkspace.jsx'
import AdventureMap from './AdventureMap.jsx'
import LiveTableShare from './LiveTableShare.jsx'
import { WinterClock, WinterMap } from './WinterSiege.jsx'
import Board from './Board.jsx'
import People from './People.jsx'
import { combatBoardFight, setUpFight } from './board.js'
import { findArt, useCampaignArt } from './campaign-art.js'
import { isWorldRun, portalDestination, worldDestinations, worldHistory, worldStart } from '../data/connected-world.js'
import WorldMap from './WorldMap.jsx'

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

function Npc({ npc, children }) {
  return <div className="grid gap-1 rounded border border-panel-2 p-3">
    <strong>{npc.name}{npc.role && <span className="font-normal text-muted"> · {npc.role}</span>}</strong>
    {npc.wants && <span><em>Wants:</em> {npc.wants}</span>}
    {npc.personality && <span><em>Manner:</em> {npc.personality}</span>}
    {npc.voice_tip && <span><em>Playing them:</em> {npc.voice_tip}</span>}
    {npc.secret && <details><summary className="cursor-pointer text-gold">Secret (DM only)</summary><span>{npc.secret}</span></details>}
    {npc.reward && <p><strong>Loot or reward:</strong> {npc.reward}</p>}
    {children}
  </div>
}

function Decisions({ choices, scope, run, onChange, scenes }) {
  if (!choices?.length) return null
  const recorded = run.decisions ?? {}
  return <div className="grid gap-2">
    {choices.map((choice, index) => {
      const { label, result, destination, suggested, destinationTitle } = choice
      const id = choice.id ?? `${scope}-${index}`
      const target = scenes.find((entry) => entry.id === destination ||
        (destinationTitle && entry.title.toLowerCase() === destinationTitle.toLowerCase()))
      return <details key={id} className="rounded border border-panel-2 p-2">
        <summary className="cursor-pointer">{label}{recorded[id] ? ' · recorded' : ''}</summary>
        <p className="my-2">{suggested && <strong>DM option: </strong>}{result}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={button} aria-pressed={Boolean(recorded[id])}
            onClick={() => onChange({ decisions: { ...recorded, [id]: !recorded[id] } })}>
            {recorded[id] ? 'Undo recorded choice' : 'Record this choice'}
          </button>
          {target && target.id !== run.sceneId && <button type="button" className={button}
            onClick={() => onChange({ sceneId: target.id, decisions: { ...recorded, [id]: true } })}>Open {target.title}</button>}
        </div>
      </details>
    })}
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
      const party = run.party.map(({ name, className, level, hp, maxHp, ac, conditions }) =>
        ({ name, className, level, hp, maxHp, ac, conditions }))
      await askHelper(campaignId, { sceneId, question: asked, notes: run.notes, party, useSource },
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

function Scene({ pkg, scene, run, onChange, onStartCombat, onSiege, local, art, onTool, onShowBoard, canContinue }) {
  const baseline = baselineParty(pkg.party_size)
  const chapter = pkg.chapters.find((c) => c.id === scene.chapterId)
  const here = pkg.npcs.filter((npc) => scene.npcIds.includes(npc.id))
  const order = pkg.scenes.map((s) => s.id)
  const nextInBook = pkg.scenes[order.indexOf(scene.id) + 1]
  const linked = scene.leads_to.filter((link) => link.sceneId && (!link.requires || run.decisions?.[link.requires]))
  return <article className={panel}>
    <header className="grid gap-1">
      <p className="text-sm text-muted">{[chapter?.title, KIND[scene.kind], pages(scene.page_start, scene.page_end)].filter(Boolean).join(' · ')}</p>
      {scene.summary && <p>{scene.summary}</p>}
    </header>
    <div className="dm-scene-intro" data-illustrated={art.picture ? '' : undefined}>
      {scene.read_aloud && <section className="dm-read-aloud" aria-label="Read aloud">
        <h4 className={heading}>Read aloud</h4>
        <blockquote>{scene.read_aloud}</blockquote>
        <Link className="sr-text-button" to={`/scenes/shared#${new URLSearchParams({ title: scene.title, read: scene.read_aloud })}`}
          target="_blank" rel="noopener noreferrer">Open player view ↗</Link>
      </section>}
      {art.picture && <img className="dm-scene-art" src={art.picture} alt={`Illustration of ${scene.title}`} loading="lazy" />}
    </div>
    {(art.picture || onShowBoard) && <section className="grid gap-2" aria-label="Same-device player screen">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="dm-control" aria-pressed={run.shown?.sceneId === scene.id && !run.shown.board && !run.shown.npcId}
          onClick={() => onChange({ shown: { sceneId: scene.id, board: false } })}>{art.picture ? 'Show picture on this device' : 'Show scene on this device'}</button>
        {onShowBoard && <button type="button" className="dm-control" aria-pressed={run.shown?.sceneId === scene.id && Boolean(run.shown.board)}
          onClick={onShowBoard}>Show board on this device</button>}
        {onShowBoard && <button type="button" className="dm-control" onClick={() => onTool('combat')}>Open board</button>}
        <Link className="sr-secondary" to={`/table/${run.id}`} target="_blank" rel="noopener noreferrer">Open same-device screen ↗</Link>
      </div>
      <p className="text-sm text-muted">{run.shown?.npcId ? `Players are seeing ${pkg.npcs.find(({ id }) => id === run.shown.npcId)?.name ?? 'a character'}.`
        : run.shown?.sceneId === scene.id ? `Players are seeing this scene’s ${run.shown.board ? 'board' : art.picture ? 'picture' : 'narration'}.`
        : run.shown ? `Players are still seeing “${pkg.scenes.find(({ id }) => id === run.shown.sceneId)?.title ?? 'an earlier scene'}”.`
        : 'The same-device screen is waiting for a scene or board.'}</p>
    </section>}
    {scene.dm_notes && <section className="grid gap-1"><h4 className={heading}>How to run it (DM only)</h4>
      <div className="whitespace-pre-wrap">{scene.dm_notes}</div></section>}
    {scene.dm_tip && <p className="rounded border border-panel-2 p-3"><strong>Tip for a new DM:</strong> {scene.dm_tip}</p>}
    {onSiege && ['siege', 'hostage'].includes(scene.id) && <div>
      <button type="button" className={button} onClick={onSiege}>Open siege clock</button>
    </div>}
    <Decisions choices={scene.decisions} scope={scene.id} run={run} onChange={onChange} scenes={pkg.scenes} />
    {here.length > 0 && <section className="grid gap-2"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className={heading}>Who is here</h4>
      <button type="button" className="dm-control" onClick={() => onTool('people')}>Open People</button></div>
      <div className="grid gap-2 md:grid-cols-2">{here.map((npc) => <Npc key={npc.id} npc={npc}>
        <Decisions choices={npc.interactions?.filter((choice) => !choice.sceneIds || choice.sceneIds.includes(scene.id))}
          scope={npc.id} run={run} onChange={onChange} scenes={pkg.scenes} />
      </Npc>)}</div></section>}
    {scene.encounters.length > 0 && <section className="grid gap-2"><h4 className={heading}>Encounters</h4>
      {run.party.length !== baseline && scene.encounters.some((enc) => enc.roster?.some((c) => c.count > 1)) &&
        <label className="flex min-h-11 items-start gap-3 rounded border border-panel-2 p-3">
          <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" checked={Boolean(run.scaled)} onChange={(event) => onChange({ scaled: event.target.checked })} />
          <span>Adjust enemy numbers to my table. <span className="text-sm text-muted">This adventure is written for about {baseline} characters and you have {run.party.length}. Groups grow or shrink to match; a lone creature stays alone. Applies to every fight in this session.</span></span>
        </label>}
      {scene.encounters.map((enc, i) => <div key={i} className="grid gap-1 rounded border border-panel-2 p-3">
        <strong>{enc.ambush && <span className="text-gold">Ambush · </span>}{enc.name}{enc.page > 0 && <span className="font-normal text-muted"> · p. {enc.page}</span>}</strong>
        {enc.creatures && <span><em>Creatures:</em> {enc.creatures}</span>}
        {enc.difficulty && <span><em>How dangerous:</em> {enc.difficulty}</span>}
        {enc.tactics && <span><em>How they act:</em> {enc.tactics}</span>}
        {(run.scaled ? scaleRoster(enc.roster, run.party.length, baseline) : enc.roster)?.map((creature, c) => <details key={creature.name} className="rounded border border-panel-2 p-2">
          <summary className="cursor-pointer">{creature.count} × {creature.name}{creature.count !== enc.roster[c].count && <span className="text-muted"> (the adventure says {enc.roster[c].count})</span>}{creature.hp != null && ` · ${creature.hp} HP`}{creature.ac != null && ` · AC ${creature.ac}`}</summary>
          <div className="grid gap-2 pt-2">
            {creature.approaches && <p><strong>What players can try:</strong> {creature.approaches}</p>}
            {creature.tactics && <p><strong>In combat:</strong> {creature.tactics}</p>}
            {creature.traits && <p><strong>Special rules:</strong> {creature.traits}</p>}
            <p><strong>Loot:</strong> {creature.loot || 'No loot specified in the imported breakdown.'}</p>
            {creature.page > 0 && <p className="text-sm text-muted">PDF p. {creature.page}</p>}
          </div>
        </details>)}
        <div><button type="button" className={button} disabled={Boolean(run.combat)}
          onClick={() => onStartCombat(enc)}>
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

    {!local && <AskHelper key={scene.id} campaignId={pkg.id} sceneId={scene.id} run={run} />}

    <section className="grid gap-2" aria-label="Where next">
      <h4 className={heading}>Where next</h4>
      <div className="flex flex-wrap gap-2">
        {linked.map((link) => <button key={`${link.sceneId}-${link.when}`} className={`${button} text-left`} onClick={() => onChange({ sceneId: link.sceneId })}>
          {pkg.scenes.find((s) => s.id === link.sceneId).title}{link.when && <span className="block text-sm text-muted">{link.when}</span>}</button>)}
        {!pkg.manualPaths && nextInBook && !linked.some((link) => link.sceneId === nextInBook.id) &&
          <button className={button} onClick={() => onChange({ sceneId: nextInBook.id })}>Next in the book: {nextInBook.title}</button>}
        {(scene.ending || !nextInBook) &&
          (run.finished ? <p role="status">Adventure complete</p> : <button className={button} onClick={() => onChange({ finished: true })}>Finish the adventure</button>)}
        {run.finished && canContinue && <button type="button" className={button} onClick={() => onTool('world')}>
          {pkg.id === worldStart ? 'Open the portal on the world map' : 'Continue adventure'}
        </button>}
      </div>
      {scene.leads_to.filter((link) => !link.sceneId).map((link, i) => <p key={i} className="text-sm text-muted">Also possible: {link.title}{link.when && ` (${link.when})`}</p>)}
    </section>
  </article>
}

// The at-the-table view for an imported campaign.
export default function ImportedRun({ run, onChange, onContinue, localPackage = null, openInvites = false, sessionActions }) {
  const [fetched, setPkg] = useState(null)
  const pkg = localPackage ?? fetched
  const [error, setError] = useState('')
  const [showOverview, setShowOverview] = useState(!localPackage && run.visited.length <= 1 && !run.notes)
  const [tool, setTool] = useState(() => {
    if (openInvites) return 'party'
    const openingFaleroun = run.campaignId === worldStart && run.visited.length === 1 && !run.finished
    const crossingIntoRealm = run.campaignId === portalDestination && run.visited.length === 1
      && worldHistory(run).at(-1)?.campaignId === worldStart
    return openingFaleroun || crossingIntoRealm ? 'world' : 'scene'
  })
  const [roomLink, setRoomLink] = useState('none')
  const isWinter = localPackage?.id === 'winters-crest'
  const artwork = useCampaignArt()
  const top = useRef(null)

  useEffect(() => {
    if (localPackage) return undefined
    let alive = true
    getCampaign(run.campaignId)
      .then((data) => { if (alive) data.package ? setPkg(data.package) : setError('This campaign is not ready yet.') })
      .catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [run.campaignId, localPackage])

  if (error) return <p role="alert">⚠ {error} Your session notes are safe: {run.notes || '(none yet)'}</p>
  if (!pkg) return <p role="status">Opening {run.campaignTitle}…</p>

  const savedScene = pkg.scenes.find((s) => s.id === run.sceneId) || pkg.scenes[0]
  const arrivedThroughPortal = pkg.id === portalDestination && savedScene.id === 'road'
    && worldHistory(run).at(-1)?.campaignId === worldStart
  const scene = arrivedThroughPortal ? {
    ...savedScene,
    read_aloud: 'The glare from the portal fades into an orange sky. A caravan rattles past you through the mud. Its driver points towards a walled farmstead in the valley. “Come on! Gates close when the storm hits!”',
    dm_notes: 'Thiago meets the characters here as they emerge from Faleroun. Anyone proficient in Nature or Survival can read the approaching storm. Thiago talks everyone through the gates and leads them to the largest house.',
  } : savedScene
  const art = findArt(artwork, pkg.id, scene.id)
  const boardUrl = art.board?.url ?? (isWinter && scene.floor ? `/campaign-maps/winters-crest/${scene.floor}.jpg` : undefined)
  const fallbackBoardId = `battle-${scene.id}`
  const boardId = art.board?.id ?? fallbackBoardId
  const encounterBoard = run.combat && combatBoardFight(run.combat)
  const hasBoard = Boolean(art.board || run.combat)
  const savedBoard = run.boards?.[boardId] ?? run.boards?.[fallbackBoardId] ?? (encounterBoard && setUpFight(null, run.party, encounterBoard))
  // Loads one encounter and puts the combatants on the scene's board.
  const fightChanges = (written, sceneId) => {
    const enc = run.scaled && written.roster?.length ? { ...written, roster: scaleRoster(written.roster, run.party.length, baselineParty(pkg.party_size)) } : written
    const boardKey = findArt(artwork, pkg.id, sceneId).board?.id ?? `battle-${sceneId}`
    const combat = startCombat({ party: run.party, creatures: enc.creatures, roster: enc.roster, name: enc.name })
    return {
      combat,
      boards: { ...run.boards, [boardKey]: setUpFight(run.boards?.[boardKey], run.party, enc.roster?.length ? enc : combatBoardFight(combat)) },
    }
  }
  const change = (changes) => {
    // An ambush starts itself the first time the party walks into its scene.
    const next = changes.sceneId && changes.sceneId !== run.sceneId && !run.combat && !run.visited.includes(changes.sceneId)
      ? pkg.scenes.find((entry) => entry.id === changes.sceneId)?.encounters.find((enc) => enc.ambush) : null
    onChange(next ? { ...changes, ...fightChanges(next, changes.sceneId) } : changes, pkg)
    if (changes.sceneId) { setShowOverview(false); setTool(next ? 'combat' : 'scene'); top.current?.scrollIntoView({ block: 'start' }) }
  }

  return <div ref={top} className="grid gap-3">
    <SessionWorkspace runId={run.id} campaignId={pkg.id} roomId={run.roomId ?? null} onRoom={(roomId) => change({ roomId })} onRoomLink={setRoomLink} title={pkg.title} sceneTitle={showOverview ? 'Before you play' : scene.title} sessionActions={sessionActions}
      sharing={<LiveTableShare runId={run.id} scene={!showOverview && {
        campaignTitle: pkg.title, title: scene.title, readAloud: scene.read_aloud, picture: art.picture,
      }} board={!showOverview && hasBoard && { board: art.board?.url, saved: savedBoard }} roomId={run.roomId ?? null} roomLink={roomLink} />}
      onPartySync={(campaignSheets) => change({ campaignSheets })}
      tool={tool} onTool={setTool} party={run.party} onHeroUpdate={(heroUpdate) => change({ heroUpdate })}
      combat={run.combat} onCombat={(combat) => change({ combat })}
      notes={run.notes} onNotes={(notes) => change({ notes })}
      map={isWinter ? <WinterMap key={scene.id} initialFloor={scene.floor} /> :
        localPackage && <AdventureMap key={scene.id} campaign={pkg} scene={scene} decisions={run.decisions}
          onNavigate={(sceneId) => change({ sceneId })} />}
      world={isWorldRun(run) && <WorldMap run={run} onContinue={onContinue} />}
      board={!showOverview && hasBoard && <Board key={boardId} url={boardUrl} title={scene.title} party={run.party}
        fights={scene.encounters.filter(({ roster }) => roster?.length)} npcs={pkg.npcs.filter(({ id }) => scene.npcIds.includes(id))} combat={run.combat}
        saved={savedBoard}
        onChange={(next) => change({ boards: { ...run.boards, [boardId]: next } })} />}
      people={!showOverview && pkg.npcs.length > 0 && <People pkg={pkg} scene={scene} run={run} art={artwork} onChange={change} />}
      siege={isWinter && <WinterClock value={run.siege} rescued={run.decisions?.['soft-safe']}
        onChange={(siege) => change({ siege })} onLastStand={() => change({ sceneId: 'last-stand' })} onDawn={() => change({ sceneId: 'dawn' })} />}
      locations={<nav className={panel} aria-label="Campaign scenes">
        <button className={`${button} w-full text-left ${showOverview ? 'bg-gold-soft font-bold' : ''}`} onClick={() => {
          setShowOverview(true)
          setTool('scene')
        }}>Before you play</button>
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
      </nav>}>
      {showOverview
        ? <div className="grid gap-4"><Overview pkg={pkg} />{!localPackage && <AskHelper campaignId={pkg.id} sceneId="" run={run} />}
          <div><button className={button} onClick={() => change({ sceneId: scene.id })}>{run.visited.length > 1 ? `Back to ${scene.title}` : `Start at ${scene.title}`}</button></div></div>
        : <Scene pkg={pkg} scene={scene} run={run} onChange={change} local={Boolean(localPackage)} art={art} onTool={setTool}
          canContinue={worldDestinations(run).length > 0}
          onShowBoard={hasBoard ? () => change({ shown: { sceneId: scene.id, board: true },
            ...(savedBoard && { boards: { ...run.boards, [boardId]: savedBoard } }),
          }) : undefined}
          onSiege={isWinter ? () => setTool('siege') : undefined} onStartCombat={(enc) => {
          change(fightChanges(enc, scene.id))
          setTool('combat')
        }} />}
    </SessionWorkspace>
  </div>
}

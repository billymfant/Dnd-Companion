import { useEffect, useRef, useState } from 'react'
import { askSpirit, friendlyError, olderEvents } from './api.js'
import { Busy, Notice, Sigil } from './components.jsx'
import { InviteCode } from './WorldQuestions.jsx'
import { RULESETS } from './model.js'
import BuildAssistant from './BuildAssistant.jsx'

function Entries({ title, entries, empty }) {
  return <section className="sr-journal-section"><h3>{title}</h3>{entries?.length ? <ul>{entries.map((item, i) => <li key={i}>{typeof item === 'string' ? item : item.name || item.desc}</li>)}</ul> : <p className="sr-small">{empty || 'Your discoveries will appear here.'}</p>}</section>
}
function HeroSheet({ hero }) {
  const s = hero.sheet
  const identity = s.identity || {}
  const scores = s.abilities?.scores
  return <div className="sr-hero-sheet"><p className="sr-eyebrow">YOUR CHARACTER</p><h2>{hero.name}</h2><p className="sr-small">{[identity.race, identity.class, identity.background, `Level ${s.level || 1}`].filter(Boolean).join(' · ')}</p>{s.hp && <dl className="sr-hero-stats"><div><dt>Hit points</dt><dd>{s.hp.current} / {s.hp.max}</dd></div><div><dt>Armor class</dt><dd>{s.ac}</dd></div><div><dt>Speed</dt><dd>{s.speed} ft.</dd></div></dl>}{scores && <dl className="sr-score-list">{Object.entries(scores).map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v} <small>({Math.floor((v-10)/2) >= 0 ? '+' : ''}{Math.floor((v-10)/2)})</small></dd></div>)}</dl>}{identity.description && <p className="sr-prose">{identity.description}</p>}{s.traits && <><Entries title="Strengths" entries={[s.traits.strengths]}/>{s.traits.weakness && <Entries title="Weakness" entries={[s.traits.weakness]}/>}</>}<Entries title="Conditions" entries={s.conditions || s.combatState?.conditions} empty="No active conditions."/><Entries title="Inventory" entries={s.inventory} empty="No items recorded yet. Tell the Spirit when you pick something up."/>{s.currency && <p className="sr-small">Currency: {Object.entries(s.currency).filter(([,v]) => v).map(([k,v]) => `${v} ${k}`).join(' · ') || 'None recorded'}</p>}{s.originFeat && <Entries title="Origin feat" entries={[s.originFeat]}/>}<Entries title="Skills" entries={s.skills || Object.entries(s.proficiencies?.skills || {}).map(([k,v]) => `${k.replaceAll('_',' ')}${v === 'expertise' ? ' (expertise)' : ''}`)}/>{s.features?.length > 0 && <section className="sr-journal-section"><h3>Features</h3>{s.features.map((f,i) => <details key={i}><summary>{f.name}</summary><p>{f.desc}</p></details>)}</section>}{s.spellcasting && <section className="sr-journal-section"><h3>Spellcasting</h3><p className="sr-small">{s.spellcasting.ability || identity.class} magic</p><Entries title="Cantrips" entries={s.spellcasting.cantrips || []}/><Entries title="Spells" entries={s.spellcasting.known || s.spellcasting.prepared || s.spellcasting.spellbook || []}/></section>}{identity.backstory && <section className="sr-journal-section"><h3>Backstory</h3><p className="sr-prose">{identity.backstory}</p></section>}{s.automation && <Notice>{s.automation}</Notice>}<p className="sr-footnote">HP, items and conditions save with each resolved action. Other choices and progression are recorded by the Spirit in your campaign journal.</p></div>
}

export default function Adventure({ data, userId, refresh, unseen, markRead }) {
  const { realm, heroes, members, events } = data
  const hero = heroes.find(h => h.user_id === userId)
  const [tab, setTab] = useState('adventure')
  const [action, setAction] = useState('')
  const [roll, setRoll] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [earlier, setEarlier] = useState([])
  const [more, setMore] = useState(events.length === 100)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [showRecap, setShowRecap] = useState(unseen)
  const retry = useRef(null)
  const scroll = useRef(null)
  const nearBottom = useRef(true)
  const latest = events.at(-1)?.id || 0
  const log = [...new Map([...earlier, ...events].map(e => [e.id,e])).values()].sort((a,b) => a.id-b.id)
  const active = members.filter(m => m.is_present && Date.parse(m.last_seen_at) > Date.now()-120000)
  useEffect(() => {
    if (tab === 'adventure' && nearBottom.current) { scroll.current?.scrollTo({ top: scroll.current.scrollHeight }); markRead(latest) }
  }, [latest, tab, markRead])
  useEffect(() => { if (unseen) setShowRecap(true) }, [unseen])
  async function send(e) {
    e.preventDefault(); if (!action.trim() || busy) return
    const content = action.trim()
    if (!retry.current || retry.current.action !== content || retry.current.roll !== roll) retry.current = { request_id: crypto.randomUUID(), action: content, roll }
    setBusy(true); setError('')
    try {
      await askSpirit(realm.id, 'turn', retry.current)
      setAction(''); setRoll(false); retry.current = null; nearBottom.current = true
      await refresh()
    } catch(e) { setError(friendlyError(e)); await refresh() } finally { setBusy(false) }
  }
  async function loadOlder() {
    setLoadingOlder(true); setError('')
    try { const rows = await olderEvents(realm.id, log[0].id); setEarlier(all => [...rows, ...all]); setMore(rows.length === 100) } catch(e) { setError(friendlyError(e)) } finally { setLoadingOlder(false) }
  }
  return <main className="sr-adventure"><div className="sr-adventure-heading"><div><p className="sr-eyebrow">THE STORY CONTINUES</p><h1>{realm.name}</h1><p className="sr-small">{RULESETS.find(r => r.id === realm.ruleset)?.name} <span className="sr-separator">/</span> {active.length} at the table <span className="sr-dot"/></p></div><button className="sr-secondary" onClick={() => setShowRecap(v => !v)}>The story so far ↗</button></div><nav className="sr-tabs" aria-label="Realm views">{[['adventure','Adventure'],['journal','World & journal'],['party',`Party · ${members.length}`],['hero','My character']].map(([id,title]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{title}</button>)}</nav>{showRecap && <section className="sr-recap"><div className="sr-section-title"><h2>{unseen ? 'While you were away…' : 'The story so far'}</h2><button className="sr-text-button" onClick={() => { setShowRecap(false); markRead(latest) }}>Close recap</button></div><p className="sr-prose">{realm.recap || realm.world.opening}</p></section>}{tab === 'adventure' ? <div className="sr-play-layout"><section className="sr-adventure-main"><div className="sr-scene-bar"><span><Sigil/> {realm.state.location || 'The adventure begins'}</span><span className="sr-small">Shared chronicle · saved to your realm</span></div><div className="sr-event-log" ref={scroll} onScroll={e => { const el = e.currentTarget; nearBottom.current = el.scrollHeight-el.scrollTop-el.clientHeight < 100 }} aria-label="Adventure history" role="log" aria-live="polite" aria-relevant="additions">{more && <button className="sr-text-button sr-older" disabled={loadingOlder} onClick={loadOlder}>{loadingOlder ? 'Loading…' : 'Read earlier chapters ↑'}</button>}{log.map(event => <article key={event.id} className={`sr-event sr-event-${event.kind}`}><div className="sr-event-meta">{event.kind === 'spirit' && <Sigil/>}<strong>{event.author}</strong><span>{event.kind === 'dice' ? 'DICE ROLL' : event.kind === 'spirit' ? 'DUNGEON MASTER' : 'PLAYER ACTION'}</span><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div><div className="sr-event-content">{event.content}</div></article>)}{busy && <Busy>The Spirit is shaping the next moment…</Busy>}</div>{error && <Notice error>{error}</Notice>}<form className="sr-action-form" onSubmit={send}><label htmlFor="player-action">What does {hero.name} do?</label><textarea id="player-action" rows={3} value={action} maxLength={4000} disabled={busy} onChange={e => setAction(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(e) }} placeholder="Speak to someone, investigate a clue, or take a chance…" required/><div className="sr-action-tools"><label className="sr-roll-option"><input type="checkbox" checked={roll} onChange={e => setRoll(e.target.checked)} disabled={busy}/> Include a d20 roll</label><button className="sr-button" disabled={busy || !action.trim()}>{busy ? 'Listening…' : 'Take action'} <span aria-hidden="true">↑</span></button></div><small>Only available players need to be here. Absent characters stay safe.</small></form></section><aside className="sr-play-aside"><div className="sr-table-header"><h2>At the table</h2><span>{active.length}/{realm.capacity}</span></div><ul className="sr-party-list">{members.map(m => { const h = heroes.find(h => h.user_id === m.user_id); const present = active.some(a => a.user_id === m.user_id); return <li key={m.user_id}><span className={`sr-avatar ${present ? 'is-present' : ''}`}>{(h?.name || m.display_name)[0]}</span><span>{h?.name || m.display_name}<small>{m.user_id === userId ? 'You' : m.display_name} · {h ? present ? 'Present' : 'Away, safe' : 'Building character'}</small></span></li> })}</ul><Entries title="Current quests" entries={realm.state.quests}/><section className="sr-journal-section"><h3>Encounter</h3><p className="sr-small">{realm.state.combat || 'No active encounter.'}</p></section><p className="sr-footnote">Talk with your party on Discord. Write your character’s actions here.</p></aside></div> : tab === 'journal' ? <div className="sr-journal"><p className="sr-eyebrow">WHAT YOUR PARTY KNOWS</p><h2>A realm shaped by your choices.</h2><p className="sr-prose">{realm.world.description}</p><Entries title="Places" entries={realm.world.locations}/><Entries title="Factions" entries={realm.world.factions}/><Entries title="Current quests" entries={realm.state.quests}/><Entries title="People you’ve met" entries={realm.state.npcs}/><Entries title="Shared inventory" entries={realm.state.inventory}/><section className="sr-journal-section"><h3>Latest recap</h3><p className="sr-prose">{realm.recap}</p></section></div> : tab === 'party' ? <div className="sr-party-page"><div><p className="sr-eyebrow">YOUR ADVENTURING PARTY</p><h2>A seat for every story.</h2><p className="sr-lede">{members.length} of {realm.capacity} places filled. Share the invite code with friends to bring them into this realm.</p><InviteCode code={realm.invite_code}/><ul className="sr-party-list">{members.map(m => { const h = heroes.find(h => h.user_id === m.user_id); return <li key={m.user_id}><span className="sr-avatar">{m.display_name[0]}</span><span>{m.display_name}<small>{h ? `${h.name} · ${h.sheet.identity.class || 'Story Mode hero'}` : 'Creating a character'}{m.user_id === realm.owner_id ? ' · Realm creator' : ''}</small></span><span className="sr-tag">{active.some(a => a.user_id === m.user_id) ? 'Present' : 'Away'}</span></li> })}</ul><Notice>You can continue with any number of available players. The Spirit adapts encounters and keeps absent characters safe.</Notice></div></div> : <div className="sr-builder-layout"><HeroSheet hero={hero}/><BuildAssistant realmId={realm.id} build={hero.sheet}/></div>}</main>
}

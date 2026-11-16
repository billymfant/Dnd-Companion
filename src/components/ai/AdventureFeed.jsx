import { useEffect, useRef, useState } from 'react'
import { SKILLS } from '../../lib/dnd.js'

export default function AdventureFeed({ campaign, command, sending }) {
  const draftKey = `questbound-draft-${campaign.id}`
  const [draft, setDraft] = useState(() => sessionStorage.getItem(draftKey) || '')
  const marker = useRef(null)
  const nearEnd = useRef(true)
  const me = campaign.members.find(m => m.id === campaign.memberId)?.character
  const check = campaign.pending
  const op = campaign.operation
  const expired = op?.status === 'processing' && Date.now() > op.leaseUntil
  const active = campaign.combat?.order[campaign.combat.turn]
  const canAct = !sending && !op && !check && !campaign.paused && me && (!active || active.id === me.id) && me.sheet.hp.current > 0
  useEffect(() => {
    const onScroll = () => { nearEnd.current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 350 }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => { if (nearEnd.current) marker.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [campaign.events.length])
  async function send(e) {
    e.preventDefault()
    if (await command({ kind: 'action', text: draft.trim() })) { setDraft(''); sessionStorage.removeItem(draftKey) }
  }
  return <div className="qb-adventure">
    <div className="qb-section-top qb-adventure-heading"><div><div className="qb-eyebrow">THE STORY SO FAR</div><h2>Your adventure unfolds.</h2></div><span className="qb-tag">CHAPTER 01</span></div>
    <div className="qb-feed" aria-live="polite" aria-relevant="additions" role="log" aria-label="Adventure log">
      {campaign.eventCount > campaign.events.length && <p className="qb-small qb-muted">Showing the latest {campaign.events.length} entries. Earlier events remain in your campaign save.</p>}
      {campaign.events.map(e => <article key={e.id} className={`qb-event qb-event-${e.type}`}><div className="qb-event-mark" aria-hidden="true">{e.type === 'dm' ? '✦' : e.type === 'player' ? '↳' : e.type === 'roll' ? '◇' : e.type === 'combat' ? '⚔' : '+'}</div><div className="qb-event-body"><div className="qb-event-meta"><strong>{e.who}</strong><span>{e.type === 'dm' ? 'THE WORLD ANSWERS' : e.type === 'player' ? 'PLAYER ACTION' : e.type.toUpperCase()}</span></div><p>{e.text}</p></div></article>)}
      {op?.status === 'processing' && !expired && <div className="qb-thinking" role="status"><span className="qb-pulse">✦</span> Your Dungeon Master is weaving the next thread…</div>}
      <div ref={marker} />
    </div>
    {op && (op.status === 'failed' || expired) && <section className="qb-recovery"><strong>The story is waiting.</strong><p>{expired ? 'This turn took longer than expected. You can safely retry it.' : op.error}</p>{(campaign.isHost || op.memberId === campaign.memberId) && <div className="qb-inline-actions"><button className="qb-button qb-primary" disabled={sending} onClick={() => command({ kind: 'retry', operationId: op.id })}>Retry turn</button>{campaign.isHost && <button className="qb-button" disabled={sending} onClick={() => command({ kind: 'cancel', operationId: op.id })}>Cancel failed turn</button>}</div>}</section>}
    {campaign.combat && <section className="qb-combat"><div className="qb-section-top"><span className="qb-eyebrow">ENCOUNTER · ROUND {campaign.combat.round}</span><strong>{active?.name}’s turn</strong></div><div className="qb-combatants">{campaign.combat.order.filter(c => !c.enemy || c.hp > 0).map(c => <span key={c.id} className={active?.id === c.id ? 'current' : ''}>{c.enemy ? '⚔ ' : ''}{c.name}{c.enemy ? ` · ${c.hp}/${c.maxHp} HP` : ''}</span>)}</div>{active?.id === me?.id && <div className="qb-inline-actions">{campaign.combat.order.filter(c => c.enemy && c.hp > 0).map(c => <button className="qb-button qb-primary" key={c.id} disabled={!canAct} onClick={() => command({ kind: 'attack', targetId: c.id })}>Attack {c.name}</button>)}<button className="qb-button" disabled={!canAct} onClick={() => command({ kind: 'endTurn' })}>End turn</button></div>}<p className="qb-small qb-muted">Basic strikes use your class’s starter attack. Advanced abilities and spell effects are not automated yet.</p></section>}
    {check && <section className="qb-check"><span className="qb-eyebrow">A MOMENT OF UNCERTAINTY</span><h3>{check.reason}</h3><p>{campaign.members.find(m => m.character?.id === check.characterId)?.character.name} · {SKILLS.find(s => s.key === check.skill)?.label} · DC {check.dc}</p>{me?.id === check.characterId && <button className="qb-button qb-primary" disabled={sending || Boolean(op) || campaign.paused} onClick={() => command({ kind: 'roll' })}>Roll {SKILLS.find(s => s.key === check.skill)?.label}<span>◇ d20</span></button>}</section>}
    <form className="qb-composer" onSubmit={send}><label htmlFor="qb-action">What do you do?</label><textarea id="qb-action" rows={3} maxLength={1500} value={draft} onChange={e => { setDraft(e.target.value); sessionStorage.setItem(draftKey, e.target.value) }} placeholder={campaign.paused ? 'The campaign is paused.' : active && active.id !== me?.id ? `Waiting for ${active.name}…` : 'Speak to the captain, follow the path, try something unexpected…'} disabled={!canAct} /><div className="qb-composer-foot"><span>{campaign.paused ? 'Paused by your host' : check ? 'Resolve the requested check to continue' : active ? 'Combat follows initiative order' : 'Your choices move the story forward.'}</span><button className="qb-button qb-primary" disabled={!canAct || !draft.trim()}>{sending ? 'Sending…' : 'Send action'}<span aria-hidden="true">↗</span></button></div></form>
  </div>
}

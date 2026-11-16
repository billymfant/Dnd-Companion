import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { aiRequest, savedMemberships, saveMembership, selectMembership } from '../../lib/ai.js'

export default function CampaignEntry({ onEnter }) {
  const [mode, setMode] = useState('create')
  const [name, setName] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [health, setHealth] = useState(null)
  const saves = savedMemberships()
  useEffect(() => { aiRequest('/health', {}, null).then(setHealth).catch(e => setError(e.message)) }, [])
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const membership = await aiRequest(mode === 'create' ? '/campaigns' : '/join', { method: 'POST', body: JSON.stringify({ playerName: name, ...(mode === 'create' ? { name: campaignName } : { code }) }) }, null)
      saveMembership({ ...membership, label: campaignName || `Campaign ${code.toUpperCase()}`, playerName: name })
      onEnter()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  return <div className="qb-entry">
    <header className="qb-topbar"><a href="/ai" className="qb-brand"><span className="qb-sigil">◇</span> QUESTBOUND<span className="qb-brand-note">AI DUNGEON MASTER</span></a><Link className="qb-subtle" to="/classic">Classic companion ↗</Link></header>
    <main>
      <section className="qb-hero">
        <div className="qb-hero-art" aria-hidden="true" />
        <div className="qb-hero-copy"><div className="qb-eyebrow"><span /> YOUR PARTY. YOUR STORY.</div><h1>Every great story<br />starts with<br /><em>“What if?”</em></h1><p>Gather your friends. Shape a world together.<br />Let your AI Dungeon Master take it from there.</p><div className="qb-hero-meta"><span>01 — 08 PLAYERS</span><span>D&D 5E · 2014</span><span>TEXT ADVENTURES</span></div></div>
        <div className="qb-entry-card">
          <div className="qb-card-ornament">✦</div><h2>Your next adventure awaits.</h2><p className="qb-muted">Everyone gets to play. The AI takes the DM seat.</p>
          <div className="qb-tabs" role="tablist" aria-label="Enter a campaign"><button role="tab" aria-selected={mode === 'create'} onClick={() => setMode('create')}>Create a campaign</button><button role="tab" aria-selected={mode === 'join'} onClick={() => setMode('join')}>Join a campaign</button></div>
          <form onSubmit={submit}>
            <label>Your name<input required maxLength={40} autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} placeholder="What should your friends call you?" /></label>
            {mode === 'create' ? <label>Campaign name<input required maxLength={60} value={campaignName} onChange={e => setCampaignName(e.target.value)} placeholder="The Lantern Road" /></label> : <label>Campaign code<input required maxLength={20} value={code} onChange={e => setCode(e.target.value)} placeholder="Enter your party’s invite code" className="qb-code-input" /></label>}
            {error && <p className="qb-error" role="alert">{error}</p>}
            <button className="qb-button qb-primary qb-wide" disabled={busy}>{busy ? 'Opening the gate…' : mode === 'create' ? 'Create campaign' : 'Join party'}<span aria-hidden="true">↗</span></button>
          </form>
          <p className="qb-small qb-entry-foot">Your campaign and character are saved. Come back whenever the story calls.</p>
          {health && !health.aiConfigured && <p className="qb-notice">You can set up your party now. Your host needs to configure the AI provider before the adventure begins. <a href="https://github.com/billymfant/Dnd-Companion" target="_blank" rel="noreferrer">Project ↗</a></p>}
        </div>
      </section>
      <section className="qb-how"><div><span>01</span><h3>Bring your people</h3><p>Invite your friends. Join from a phone or laptop. There’s a seat for everyone.</p></div><div><span>02</span><h3>Make it your world</h3><p>Ten questions set the stage. Your characters give the story its heartbeat.</p></div><div><span>03</span><h3>Follow your curiosity</h3><p>Talk, explore, take a chance. Your DM remembers where your choices lead.</p></div></section>
      {saves.length > 0 && <section className="qb-saved"><div className="qb-eyebrow">YOUR SAVED TABLES</div><div className="qb-saved-list">{saves.map(s => <button key={s.campaignId} onClick={() => { selectMembership(s.campaignId); onEnter() }}><span>◇</span><div><strong>{s.label}</strong><small>Return as {s.playerName}</small></div><span>→</span></button>)}</div></section>}
    </main><footer className="qb-footer"><span>QUESTBOUND</span><span>A little imagination. An unforgettable adventure.</span><span>Built for your party.</span></footer>
  </div>
}

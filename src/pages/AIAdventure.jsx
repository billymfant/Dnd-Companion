import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { activeMembership, aiRequest, selectMembership } from '../lib/ai.js'
import { useAICampaign } from '../hooks/useAICampaign.js'
import CampaignEntry from '../components/ai/CampaignEntry.jsx'
import WorldSetup from '../components/ai/WorldSetup.jsx'
import PartyPanel from '../components/ai/PartyPanel.jsx'
import AdventureFeed from '../components/ai/AdventureFeed.jsx'
import '../ai.css'

export default function AIAdventure() {
  const [membership, setMembership] = useState(activeMembership)
  const [mobileTab, setMobileTab] = useState('adventure')
  const [health, setHealth] = useState(null)
  const [copied, setCopied] = useState(false)
  const { campaign, error, sending, connected, command, refresh, clearError } = useAICampaign(membership)
  const setPendingSignup = useStore(s => s.setPendingSignup)
  const navigate = useNavigate()
  useEffect(() => { aiRequest('/health', {}, null).then(setHealth).catch(() => {}) }, [membership])
  function createHero() {
    setPendingSignup({ ai: true, name: membership.playerName || '', session: { id: membership.campaignId } })
    navigate('/create')
  }
  if (!membership) return <div className="qb-app"><CampaignEntry onEnter={() => setMembership(activeMembership())} /></div>
  const back = () => { selectMembership(null); setMembership(null) }
  if (!campaign) return <div className="qb-app qb-loading"><span className="qb-sigil">◇</span><h1>Finding your table…</h1>{error ? <p className="qb-error" role="alert">{error}</p> : <p className="qb-muted">Opening your saved campaign.</p>}<div className="qb-inline-actions"><button className="qb-button" onClick={refresh}>Reconnect</button><button className="qb-button" onClick={back}>Back to campaigns</button></div></div>
  const ready = campaign.settings && campaign.members.every(m => m.character)
  return <div className={`qb-app qb-game qb-show-${mobileTab}`}>
    <header className="qb-topbar"><button className="qb-brand" onClick={back}><span className="qb-sigil">◇</span> QUESTBOUND</button><div className="qb-campaign-heading"><strong>{campaign.name}</strong><span>D&D 5e · 2014</span></div><span className={`qb-connection ${connected ? 'online' : ''}`}><i />{connected ? 'At the table' : 'Reconnecting'}</span></header>
    <nav className="qb-mobile-tabs" aria-label="Campaign panels">{['adventure','party','journal'].map(tab => <button key={tab} aria-current={tab === mobileTab ? 'page' : undefined} onClick={() => setMobileTab(tab)}>{tab[0].toUpperCase()+tab.slice(1)}</button>)}</nav>
    <main className="qb-game-layout">
      <aside className="qb-party-column"><PartyPanel campaign={campaign} createHero={createHero} />
        {campaign.isHost && <section className="qb-invite"><div className="qb-eyebrow">INVITE YOUR FRIENDS</div><p>Share this page’s address and your campaign code.</p><div className="qb-code-row"><code data-testid="invite-code">{campaign.joinCode}</code><button aria-label="Copy campaign code" onClick={async () => { try { await navigator.clipboard.writeText(campaign.joinCode); setCopied(true) } catch { setCopied(false) } }}>{copied ? 'Copied' : 'Copy'}</button></div><small>Keep this browser’s saved membership to return as host.</small></section>}
      </aside>
      <section className="qb-main-column">
        {error && <div className="qb-error qb-error-bar" role="alert"><span>{error}</span><button aria-label="Dismiss error" onClick={clearError}>×</button></div>}
        {campaign.phase === 'lobby' ? <>
          <div className="qb-lobby-intro"><div className="qb-eyebrow">BEFORE THE FIRST CHAPTER</div><h1>Your party is gathering</h1><p>Great adventures begin with good company.<br />Build your heroes and dream up the world you’ll explore.</p></div>
          <div className="qb-lobby-checklist"><span className={campaign.settings ? 'done' : ''}>{campaign.settings ? '✓' : '01'} World choices</span><span className={campaign.members.every(m => m.character) ? 'done' : ''}>{campaign.members.every(m => m.character) ? '✓' : '02'} Party ready</span><span>03 Adventure begins</span></div>
          <WorldSetup key={campaign.id} campaign={campaign} onSave={command} busy={sending || Boolean(campaign.operation)} />
          {!campaign.members.find(m => m.id === campaign.memberId)?.character && <div className="qb-hero-callout"><div><span className="qb-eyebrow">A HERO ONLY YOU COULD MAKE</span><h3>Who will you become?</h3><p>Choose your race, class, and the story that brought you here.</p></div><button className="qb-button qb-primary" onClick={createHero}>Create your character <span>→</span></button></div>}
          {health && !health.aiConfigured && <div className="qb-notice"><strong>Your AI DM needs a connection.</strong><p>The host needs to add OPENAI_API_KEY and OPENAI_MODEL to the server’s .env and restart it. Your party and world choices are saved.</p><button className="qb-button" onClick={() => aiRequest('/health', {}, null).then(setHealth)}>Check connection</button></div>}
          {campaign.operation && <div className="qb-notice" role="status"><p>{campaign.operation.status === 'failed' ? campaign.operation.error : 'Your Dungeon Master is creating the world…'}</p>{(campaign.operation.status === 'failed' || Date.now() > campaign.operation.leaseUntil) && campaign.isHost && <div className="qb-inline-actions"><button className="qb-button qb-primary" disabled={sending} onClick={() => command({ kind: 'retry', operationId: campaign.operation.id })}>Retry turn</button><button className="qb-button" disabled={sending} onClick={() => command({ kind: 'cancel', operationId: campaign.operation.id })}>Cancel failed turn</button></div>}</div>}
          <div className="qb-start"><p>{ready ? 'Your heroes are ready. A whole world is waiting.' : 'Save your world choices and finish every player’s character to begin.'}</p>{campaign.isHost ? <button className="qb-button qb-primary" disabled={!ready || sending || Boolean(campaign.operation) || health?.aiConfigured === false} onClick={() => command({ kind: 'start' })}>{sending ? 'Creating your world…' : 'Begin adventure'}<span>↗</span></button> : <span className="qb-tag">Your host will begin the adventure</span>}</div>
        </> : <AdventureFeed key={campaign.id} campaign={campaign} command={command} sending={sending} />}
      </section>
      <aside className="qb-journal-column"><div className="qb-eyebrow">CAMPAIGN JOURNAL</div><h2>The threads<br />of your story.</h2>{campaign.world ? <details open><summary>Your world</summary><p className="qb-world-brief">{campaign.world}</p></details> : <p className="qb-muted">Your world and its mysteries will appear here when the adventure begins.</p>}
        <div className="qb-quest-list">{campaign.quests.map(q => <article key={q.title}><span className={`qb-quest-status ${q.status}`}>{q.status === 'done' ? '✓ COMPLETED' : '◇ ACTIVE QUEST'}</span><h3>{q.title}</h3><p>{q.description}</p></article>)}</div>
        <div className="qb-journal-quote">“The road goes ever on.<br />Where will yours lead?”<span>✦</span></div>
        {campaign.isHost && campaign.phase === 'playing' && <div className="qb-host-controls"><div className="qb-eyebrow">AT YOUR OWN PACE</div><button className="qb-button qb-wide" disabled={sending || Boolean(campaign.operation)} onClick={() => command({ kind: 'pause', paused: !campaign.paused })}>{campaign.paused ? 'Resume adventure' : 'Pause adventure'}</button><button className="qb-button qb-wide" disabled={sending || Boolean(campaign.operation) || Boolean(campaign.combat) || Boolean(campaign.pending) || campaign.paused} onClick={() => command({ kind: 'rest' })}>Take a recovery rest</button><p className="qb-small qb-muted">A recovery rest restores party HP and advances the story’s time.</p></div>}
      </aside>
    </main>
    <footer className="qb-game-footer"><span>YOUR STORY IS SAVED AS YOU PLAY</span><span>✦</span><span>LET CURIOSITY LEAD THE WAY</span></footer>
  </div>
}

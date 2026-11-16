import { useState } from 'react'
import { WORLD_QUESTIONS } from '../../../shared/world.mjs'

export default function WorldSetup({ campaign, onSave, busy }) {
  const [answers, setAnswers] = useState(campaign.settings?.answers || Array(10).fill(null))
  const [boundaries, setBoundaries] = useState(campaign.settings?.boundaries || '')
  const [step, setStep] = useState(0)
  const [editing, setEditing] = useState(!campaign.settings)
  const [question, options] = WORLD_QUESTIONS[step]
  if (!campaign.isHost) return <div className="qb-panel"><div className="qb-eyebrow">THE WORLD TAKES SHAPE</div><h2>{campaign.settings ? 'The stage is set.' : 'Every story needs a beginning.'}</h2><p className="qb-muted">{campaign.settings ? 'Your host has saved the world choices. Create your hero while the rest of the party arrives.' : 'Talk with your friends while your host fills in the world questions. What kind of adventure are you hoping for?'}</p></div>
  if (!editing) return <div className="qb-panel"><div className="qb-eyebrow">WORLD CHOICES SAVED</div><h2>A world with your fingerprints.</h2><div className="qb-tags">{answers.slice(0,5).map((a,i) => <span key={i}>{WORLD_QUESTIONS[i][1][a]}</span>)}</div><p className="qb-muted">{boundaries ? `Story boundaries: ${boundaries}` : 'Your party can revisit tone and boundaries before starting.'}</p><button className="qb-button" disabled={busy} onClick={() => setEditing(true)}>Review world choices</button></div>
  return <section className="qb-panel qb-world-setup">
    <div className="qb-section-top"><span className="qb-eyebrow">SHAPE YOUR WORLD</span><span className="qb-muted qb-small">{String(step + 1).padStart(2,'0')} / 10</span></div>
    <div className="qb-progress" aria-label={`Question ${step+1} of 10`}>{WORLD_QUESTIONS.map((_,i) => <span key={i} className={i <= step ? 'filled' : ''} />)}</div>
    <h2>{question}</h2><p className="qb-muted">Decide together. The best worlds start with a conversation.</p>
    <div className="qb-world-options">{options.map((o,i) => <button key={o} data-testid={`world-option-${i}`} aria-pressed={answers[step] === i} onClick={() => setAnswers(a => a.map((v,n) => n === step ? i : v))}><span>{String(i+1).padStart(2,'0')}</span>{o}<span>{answers[step] === i ? '◆' : '◇'}</span></button>)}</div>
    {step === 9 && <label>Anything to keep out of your story?<textarea value={boundaries} maxLength={1000} onChange={e => setBoundaries(e.target.value)} placeholder="Themes to avoid, limits on horror or violence, anything your party wants respected…" /><small className="qb-muted">Shared with your party and the AI DM. Keep personal information out.</small></label>}
    <div className="qb-split-actions"><button className="qb-button qb-quiet" disabled={step === 0 || busy} onClick={() => setStep(n => n-1)}>← Back</button>{step < 9 ? <button className="qb-button qb-primary" disabled={answers[step] === null} onClick={() => setStep(n => n+1)}>Next question <span>→</span></button> : <button className="qb-button qb-primary" disabled={busy || answers.some(a => a === null)} onClick={async () => { if (await onSave({ kind: 'setup', answers, boundaries })) setEditing(false) }}>Save world choices</button>}</div>
  </section>
}

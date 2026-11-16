import { useState } from 'react'
import { askSpirit, friendlyError, saveAnswers } from './api.js'
import { QUESTIONS, RULESETS, validateRealm } from './model.js'
import { Busy, Notice } from './components.jsx'

export function InviteCode({ code }) {
  const [feedback, setFeedback] = useState('')
  async function copy() { try { await navigator.clipboard.writeText(code); setFeedback('Copied. Share it with your party on Discord.') } catch { setFeedback('Select and copy the invite code above.') } }
  return <div className="sr-invite"><span className="sr-eyebrow">PARTY INVITE</span><div><code>{code}</code><button className="sr-text-button" onClick={copy}>Copy code</button></div><small role="status">{feedback || 'Share this code on Discord. Friends can join while you prepare.'}</small></div>
}
export default function WorldQuestions({ realm, members, isOwner, refresh }) {
  const [answers, setAnswers] = useState(realm.answers || {})
  const [step, setStep] = useState(() => { const i = QUESTIONS.findIndex(q => !realm.answers?.[q.id]?.trim()); return i === -1 ? 10 : i })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const q = QUESTIONS[step]
  const complete = QUESTIONS.filter(q => answers[q.id]?.trim()).length
  async function save(nextStep) {
    setBusy(true); setError(''); setSaved('')
    try { await saveAnswers(realm.id, answers); setSaved('Answers saved.'); if (nextStep !== undefined) setStep(nextStep) }
    catch(e) { setError(friendlyError(e)) } finally { setBusy(false) }
  }
  async function generate() {
    const invalid = validateRealm({ ...realm, answers })
    if (invalid) { setError(invalid); return }
    setBusy(true); setError('')
    try { await saveAnswers(realm.id, answers); await askSpirit(realm.id, 'generate'); await refresh() }
    catch(e) { setError(friendlyError(e)); await refresh() } finally { setBusy(false) }
  }
  return <div className="sr-world-layout"><aside className="sr-world-aside"><p className="sr-eyebrow">A WORLD IN THE MAKING</p><h1>{realm.name}</h1><p className="sr-small">{RULESETS.find(r => r.id === realm.ruleset)?.name}</p><InviteCode code={realm.invite_code}/><h3>Your gathering · {members.length}/{realm.capacity}</h3><ul className="sr-party-list">{members.map(m => <li key={m.user_id}><span className="sr-avatar">{m.display_name[0]}</span><span>{m.display_name}<small>{m.user_id === realm.owner_id ? 'Realm creator' : 'Adventurer'}</small></span></li>)}</ul><p className="sr-footnote">Discuss the questions together on Discord. The creator submits your shared answers. You don’t need the full party to begin.</p></aside><section className="sr-question-book">{!isOwner ? <div className="sr-waiting"><p className="sr-eyebrow">YOU HAVE A SEAT AT THE TABLE</p><h2>Your world is taking shape.</h2><p>Join your party on Discord to discuss the ten world-building questions. The realm creator will submit your answers.</p><ol>{QUESTIONS.map(question => <li key={question.id}>{question.title}</li>)}</ol><Notice>This page updates when your realm is ready. You’ll build your character next.</Notice></div> : <><div className="sr-question-progress"><span>{step < 10 ? `QUESTION ${String(step+1).padStart(2,'0')} / 10` : 'YOUR WORLD, READY TO AWAKEN'}</span><span>{complete}/10 answered</span><div><i style={{ width: `${complete*10}%` }}/></div></div>{q ? <><h2>{q.title}</h2><p className="sr-lede">{q.hint}</p><label className="sr-field"><span>Your party’s answer</span><textarea key={q.id} value={answers[q.id] || ''} maxLength={2000} rows={6} onChange={e => { setAnswers(a => ({ ...a, [q.id]: e.target.value })); setSaved('') }} placeholder="Talk it over on Discord, then write your shared answer…"/><small>{(answers[q.id] || '').length}/2,000 characters</small></label><div className="sr-suggestions">{q.suggestions.map(s => <button disabled={busy} key={s} onClick={() => { setAnswers(a => ({ ...a, [q.id]: a[q.id] ? `${a[q.id]}; ${s}`.slice(0,2000) : s })); setSaved('') }}>{s} <span aria-hidden="true">＋</span></button>)}</div></> : <><h2>A world only you could imagine.</h2><p className="sr-lede">Review your answers. The Spirit will weave them into a unique realm, then help each of you find a place in it.</p><div className="sr-answer-review">{QUESTIONS.map((question, i) => <button key={question.id} disabled={busy} onClick={() => setStep(i)}><span>{String(i+1).padStart(2,'0')}</span><span><strong>{question.title}</strong><small>{answers[question.id] || 'Not answered yet'}</small></span><span aria-hidden="true">↗</span></button>)}</div></>}{error && <Notice error>{error}</Notice>}{busy && <Busy>{step === 10 ? 'Weaving your world. This can take a minute…' : 'Saving your answers…'}</Busy>}<div className="sr-question-nav"><button className="sr-secondary" disabled={busy || step === 0} onClick={() => save(step-1)}>← Back</button>{step < 10 ? <button className="sr-button" disabled={busy || !answers[q.id]?.trim()} onClick={() => save(step+1)}>{step === 9 ? 'Review your world' : 'Save & continue'} →</button> : <button className="sr-button" disabled={busy || complete !== 10} onClick={generate}>Awaken your realm ↗</button>}</div><div className="sr-save-row"><button className="sr-text-button" disabled={busy} onClick={() => save()}>Save progress</button><span role="status">{saved || 'Save to pick up here on any device.'}</span></div></>}</section></div>
}

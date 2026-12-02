import { useState } from 'react'
import { Link } from 'react-router-dom'
import { askSpirit, friendlyError } from './api.js'
import { isSupabaseConfigured } from '../lib/supabase.js'
import { Busy, Notice, Sigil } from './components.jsx'
import { compactBuild } from './buildContext.js'

const DEFAULT_PROMPTS = ['Help me choose a class', 'Explain ability scores', 'How do spells work?']

// A question box answered by the AI guide ("the Spirit"). The guide needs the
// hosted backend. When it is not connected, asking could only fail, so the
// panel points to the Academy lessons instead, which work offline.
export default function BuildAssistant({ realmId, build = {}, heading = 'Ask the Spirit', prompts = DEFAULT_PROMPTS, context = '' }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!isSupabaseConfigured) {
    return <section className="sr-assistant">
      <div className="sr-section-title"><h3><Sigil /> {heading}</h3></div>
      <p>The Spirit guide is not connected on this device, so questions can’t be answered here.</p>
      <p><Link className="sr-text-button" to="/academy">Open the Academy for short lessons on dice, ability scores, spells and combat →</Link></p>
    </section>
  }

  async function ask(event, preset) {
    event?.preventDefault()
    const prompt = preset || question
    if (!prompt.trim()) return
    setBusy(true)
    setError('')
    try {
      const response = await askSpirit(realmId, 'assist', {
        question: context ? `${prompt}\nContext: ${context}`.slice(0, 2000) : prompt,
        build: compactBuild(build),
      })
      setAnswer(response.answer || 'Please ask again.')
      setQuestion('')
    } catch (failure) {
      setError(friendlyError(failure))
    } finally {
      setBusy(false)
    }
  }

  return <section className="sr-assistant">
    <div className="sr-section-title"><h3><Sigil /> {heading}</h3><span className="sr-small">YOUR GUIDE</span></div>
    <p>Ask in your own words. The Spirit can explain a rule, a choice, or what to try next.</p>
    <div className="sr-suggestions">
      {prompts.map((prompt) => <button type="button" key={prompt} disabled={busy} onClick={() => ask(null, prompt)}>{prompt}</button>)}
    </div>
    {answer && <div className="sr-assistant-answer" aria-live="polite">{answer}</div>}
    {error && <Notice error>{error}</Notice>}
    {busy && <Busy>Considering your question…</Busy>}
    <form onSubmit={ask}>
      <label className="sr-field">
        <span>Your question</span>
        <textarea rows={2} maxLength={1500} value={question} onChange={(event) => setQuestion(event.target.value)}
          placeholder="What would my character be good at?" required />
      </label>
      <button className="sr-secondary" disabled={busy || !question.trim()}>Ask the Spirit ↗</button>
    </form>
    <small>Suggestions never change your choices automatically.</small>
  </section>
}

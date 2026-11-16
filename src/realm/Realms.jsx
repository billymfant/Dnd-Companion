import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from './AuthProvider.jsx'
import { createRealm, friendlyError, joinRealm, listRealms } from './api.js'
import { RULESETS } from './model.js'
import { Busy, Field, Notice, PageHeading, RealmHeader, Sigil } from './components.jsx'

export default function Realms() {
  const { displayName } = useAuth()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.has('join') ? 'join' : '')
  const [realms, setRealms] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [name, setName] = useState('')
  const [ruleset, setRuleset] = useState('5e-2014')
  const [capacity, setCapacity] = useState(8)
  const [code, setCode] = useState('')
  const navigate = useNavigate()
  async function refresh() { setLoading(true); setLoadError(''); try { setRealms(await listRealms()) } catch(e) { setLoadError(friendlyError(e)) } finally { setLoading(false) } }
  useEffect(() => { refresh() }, [])
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      const id = mode === 'join' ? await joinRealm(code, displayName) : await createRealm({ name, ruleset, capacity }, displayName)
      navigate(`/realm/${id}`)
    } catch(e) { setError(friendlyError(e)) } finally { setBusy(false) }
  }
  return <div className="sr-app"><RealmHeader back="/menu"/><main className="sr-main"><PageHeading eyebrow="YOUR CHRONICLE" title={`Where to, ${displayName}?`}>A new beginning, or a familiar road. Your next chapter starts here.</PageHeading><div className="sr-realm-actions"><button className={`sr-create-choice ${mode === 'create' ? 'is-selected' : ''}`} onClick={() => { setMode('create'); setError('') }}><span className="sr-choice-icon">＋</span><span><strong>Create a realm</strong><small>Imagine a world with your party.</small></span><span aria-hidden="true">↗</span></button><button className={`sr-create-choice ${mode === 'join' ? 'is-selected' : ''}`} onClick={() => { setMode('join'); setError('') }}><span className="sr-choice-icon">⌁</span><span><strong>Join a realm</strong><small>Your friends have saved you a seat.</small></span><span aria-hidden="true">↗</span></button></div>{mode && <section className="sr-setup"><div className="sr-section-title"><h2>{mode === 'join' ? 'Follow the invitation.' : 'Give your world a beginning.'}</h2><button className="sr-text-button" disabled={busy} onClick={() => setMode('')}>Close</button></div><form onSubmit={submit}>{mode === 'join' ? <Field label="Realm invite code" hint="Ask the realm creator for the 12-character code."><input className="sr-code-input" value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/\s/g,''))} autoComplete="off" required maxLength={12} minLength={12} placeholder="XXXXXXXXXXXX"/></Field> : <><div className="sr-form-row"><Field label="Realm name"><input value={name} onChange={e => setName(e.target.value)} required maxLength={80} placeholder="The name of a world yet unwritten"/></Field><Field label="Player places" hint="Including you. Friends can join later."><select value={capacity} onChange={e => setCapacity(Number(e.target.value))}>{Array.from({ length: 8 }, (_, i) => <option key={i+1} value={i+1}>{i+1}{i === 0 ? ' · Solo adventure' : ' players'}</option>)}</select></Field></div><fieldset className="sr-rulesets"><legend>Choose your rules</legend>{RULESETS.map(r => <label className={ruleset === r.id ? 'is-selected' : ''} key={r.id}><input type="radio" name="ruleset" value={r.id} checked={ruleset === r.id} onChange={() => setRuleset(r.id)}/><span><strong>{r.name}</strong><small>{r.detail}</small></span></label>)}</fieldset></>}{error && <Notice error>{error}</Notice>}<button className="sr-button" disabled={busy}>{busy ? 'Opening your realm…' : mode === 'join' ? 'Join the party' : 'Create realm & invite friends'} <span aria-hidden="true">→</span></button></form></section>}<section className="sr-saved-realms"><div className="sr-section-title"><h2>Your realms</h2><span className="sr-small">{realms.length} {realms.length === 1 ? 'world' : 'worlds'}</span></div>{loading ? <Busy>Finding your worlds…</Busy> : loadError ? <><Notice error>{loadError}</Notice><button className="sr-secondary" onClick={refresh}>Try again</button></> : realms.length ? <div className="sr-realm-list">{realms.map(r => <Link to={`/realm/${r.id}`} key={r.id} className="sr-realm-row"><Sigil/><span><strong>{r.name}</strong><small>{RULESETS.find(x => x.id === r.ruleset)?.name} · {r.realm_members?.length || 1}/{r.capacity} players</small></span><span className="sr-tag">{r.phase === 'draft' ? 'World in the making' : 'Continue adventure'}</span><span aria-hidden="true">→</span></Link>)}</div> : <div className="sr-empty"><Sigil/><h3>An unwritten chapter.</h3><p>Create your first realm or join your friends with an invite code.</p></div>}</section><p className="sr-footnote">Keep talking on Discord. The Spirit will keep your story here.</p></main></div>
}

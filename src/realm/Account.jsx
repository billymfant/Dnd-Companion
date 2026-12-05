import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { supabase, isLocalPreview, isSupabaseConfigured } from '../lib/supabase.js'
import { useAuth } from './AuthProvider.jsx'
import { Field, Notice, RealmHeader, PageHeading } from './components.jsx'
import { friendlyError } from './api.js'
import { dmInvitePath, forgetDmInvite, forgetInvite, pendingDmInvite, pendingInvite, rememberDmInvite, returnPathAllowed } from '../dm/rooms.js'

export default function Account() {
  const [params] = useSearchParams()
  const { user, ready, recovery, finishRecovery } = useAuth()
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const location = useLocation()
  const { from: requestedPath, guestRunId } = location.state ?? {}
  const explicitReturn = returnPathAllowed(requestedPath) ? requestedPath : null
  const guestReturn = guestRunId && explicitReturn === dmInvitePath(guestRunId) ? guestRunId : null
  const signedIn = ready && user && !recovery
  const invite = signedIn ? pendingInvite() : null
  const dmRun = signedIn ? guestReturn ?? pendingDmInvite() : null
  const from = explicitReturn ?? (dmRun ? dmInvitePath(dmRun) : invite ? `/tables/join#${invite}` : isLocalPreview ? '/realms' : '/tables')
  // The redirect carries the invite in the link from here on; render stays pure, so forget it once committed.
  useEffect(() => {
    if (signedIn) {
      forgetInvite()
      forgetDmInvite()
    }
  }, [signedIn])
  if (signedIn) {
    return <Navigate to={from} replace state={dmRun && from === dmInvitePath(dmRun) ? { guestRunId: dmRun } : null} />
  }
  const actualMode = recovery ? 'recovery' : mode
  const previewLogin = isLocalPreview && actualMode === 'login'
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      if (!isSupabaseConfigured) throw new Error('The app host needs to connect account storage before you can sign in.')
      let response
      if (actualMode === 'register') response = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: name.trim() }, emailRedirectTo: `${window.location.origin}/account` } })
      else if (actualMode === 'reset') response = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/account` })
      else if (actualMode === 'recovery') response = await supabase.auth.updateUser({ password })
      else {
        const identifier = email.trim()
        const loginEmail = previewLogin && identifier.toLowerCase() === 'admin' ? 'admin@spirit.local' : identifier
        response = await supabase.auth.signInWithPassword({ email: loginEmail, password })
      }
      if (response.error) throw response.error
      if (actualMode === 'register' && !response.data.session) {
        if (guestReturn) rememberDmInvite(guestReturn)
        setMessage('Check your email to confirm your account, then sign in here.')
      }
      if (actualMode === 'reset') {
        if (guestReturn) rememberDmInvite(guestReturn)
        setMessage('If an account exists for that email, you’ll receive a password reset link.')
      }
      if (actualMode === 'recovery') finishRecovery()
    } catch (e) { setError(friendlyError(e)) } finally { setBusy(false) }
  }
  return <div className="sr-app"><RealmHeader back="/menu"/><main className="sr-account"><div className="sr-account-aside"><p className="sr-eyebrow">YOUR PLACE AT THE TABLE</p><h2>A name.<br/>A beginning.<br/><em>A thousand possibilities.</em></h2><p>One account for every realm you’ll call home. Your characters and adventures will be here when you return.</p><span className="sr-small">Your party talks on Discord.<br/>Your adventure lives here.</span></div><section className="sr-account-form"><PageHeading eyebrow="WELCOME, ADVENTURER" title={actualMode === 'register' ? 'Start your chronicle.' : actualMode === 'reset' ? 'Find your way back.' : actualMode === 'recovery' ? 'Choose a new password.' : 'Welcome back.'}/>{['login','register'].includes(actualMode) && <div className="sr-segments" aria-label="Account options">{['login','register'].map(m => <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setError(''); setMessage('') }}>{m === 'login' ? 'Sign in' : 'Create account'}</button>)}</div>}<form onSubmit={submit}>{actualMode === 'register' && <Field label="Your name"><input autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} required maxLength={60} placeholder="What should your party call you?"/></Field>}{actualMode !== 'recovery' && <Field label={previewLogin ? "Username" : "Email address"}><input type={previewLogin ? "text" : "email"} autoComplete={previewLogin ? "username" : "email"} value={email} onChange={e => setEmail(e.target.value)} required placeholder={previewLogin ? "admin" : "you@example.com"}/></Field>}{actualMode !== 'reset' && <Field label="Password" hint={actualMode !== 'login' ? 'Use at least 8 characters.' : null}><input type="password" minLength={actualMode === 'login' ? 1 : 8} autoComplete={actualMode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} required/></Field>}{error && <Notice error>{error}</Notice>}{message && <Notice>{message}</Notice>}<button className="sr-button sr-wide" disabled={busy} aria-busy={busy}>{busy ? 'Opening the gate…' : actualMode === 'register' ? 'Create account' : actualMode === 'reset' ? 'Send reset link' : actualMode === 'recovery' ? 'Save new password' : 'Sign in'} <span aria-hidden="true">→</span></button></form>{actualMode === 'login' && <button className="sr-text-button sr-reset" onClick={() => { setMode('reset'); setError(''); setMessage('') }}>Forgot your password?</button>}{actualMode === 'reset' && <button className="sr-text-button sr-reset" onClick={() => setMode('login')}>Back to sign in</button>}<Link className="sr-back" to="/menu">← Back to the main menu</Link></section></main></div>
}

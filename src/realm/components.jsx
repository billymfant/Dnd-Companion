import { Link, NavLink, useNavigate } from 'react-router-dom'
import { cloneElement, useId, useState } from 'react'
import { isSupabaseConfigured } from '../lib/supabase-config.js'
import { useAuth } from './AuthProvider.jsx'

// The three areas of the app, named the same way everywhere.
export const AREAS = [
  { to: '/dm-helper', label: 'Run a game', hint: 'Set up your party, run scenes and look up rules while you play.' },
  { to: '/companion', label: 'Characters', hint: 'Build a hero, start from a premade, or open a saved sheet.' },
  { to: '/academy', label: 'Learn to play', hint: 'Dice, character sheets and your first combat turn, one short lesson at a time.' },
]

export function Sigil({ className = '' }) {
  return <svg className={className} viewBox="0 0 80 80" fill="none" aria-hidden="true"><path d="M40 3 72 21v38L40 77 8 59V21Z" stroke="currentColor"/><path d="m40 12 23 45H17L40 12Zm0 56L17 23h46L40 68Z" stroke="currentColor"/><circle cx="40" cy="40" r="11" stroke="currentColor"/><path d="M40 27v26M27 40h26" stroke="currentColor"/></svg>
}

// Shared page header. `areas={false}` hides the area links (the home screen
// lists them itself). Account controls appear only when the optional cloud
// backend is configured.
export function RealmHeader({ subtitle, back = '/realms', areas = true }) {
  const { user, displayName } = useAuth()
  const [error, setError] = useState('')
  const navigate = useNavigate()
  async function signOut() {
    // Loaded on demand so the Supabase client stays out of the main bundle.
    const { supabase } = await import('../lib/supabase.js')
    const { error: e } = await supabase.auth.signOut()
    if (e) setError(e.message); else navigate('/menu')
  }
  const account = user
    ? <><span className="sr-user">{displayName}</span><button type="button" className="sr-text-button" onClick={signOut}>Sign out</button></>
    : isSupabaseConfigured ? <Link className="sr-text-button" to="/account">Sign in</Link> : null
  return <>
    <header className="sr-header">
      <Link to={back} className="sr-brand"><Sigil /><span>Spirit of the Realm<small>{subtitle || 'Tabletop adventures'}</small></span></Link>
      {(areas || account) && <nav aria-label="Main navigation">
        {areas && <span className="sr-areas">{AREAS.map(({ to, label }) => <NavLink key={to} to={to}>{label}</NavLink>)}</span>}
        {account}
      </nav>}
    </header>
    {error && <Notice error>{error}</Notice>}
  </>
}
export function Notice({ children, error = false }) { return <div className={`sr-notice ${error ? 'is-error' : ''}`} role={error ? 'alert' : 'status'}>{children}</div> }
export function Busy({ children = 'The Spirit is listening…' }) { return <p className="sr-busy" role="status"><span />{children}</p> }
export function Field({ label, hint, children }) {
  const generated = useId()
  const id = children.props.id || `field-${generated}`
  const hintId = `${id}-hint`
  return <div className="sr-field"><label htmlFor={id}>{label}</label>{cloneElement(children, { id, ...(hint ? { 'aria-describedby': hintId } : {}) })}{hint && <small id={hintId}>{hint}</small>}</div>
}
export function PageHeading({ eyebrow, title, children }) { return <div className="sr-page-heading"><p className="sr-eyebrow">{eyebrow}</p><h1>{title}</h1>{children && <p className="sr-lede">{children}</p>}</div> }

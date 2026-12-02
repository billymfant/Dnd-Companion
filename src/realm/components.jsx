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

// Decorative line drawing of the gate, used on the home screen.
export function GateArt() {
  const gradientId = `gate-${useId().replace(/:/g, '')}`
  return <div className="sr-gate" aria-hidden="true"><svg viewBox="0 0 580 600" fill="none" width="580" height="600"><defs><linearGradient id={gradientId} x1="290" y1="50" x2="290" y2="590" gradientUnits="userSpaceOnUse"><stop style={{ stopColor: 'var(--color-gold)' }}/><stop offset="1" style={{ stopColor: 'var(--color-sage)', stopOpacity: .3 }}/></linearGradient></defs><g stroke={`url(#${gradientId})`}><circle cx="290" cy="275" r="211" strokeDasharray="2 12"/><circle cx="290" cy="275" r="182"/><path d="M132 558V263a158 158 0 0 1 316 0v295M157 558V263a133 133 0 0 1 266 0v295M178 558V263a112 112 0 0 1 224 0v295"/><path d="M132 275h46m224 0h46M178 538l112-48 112 48M178 510l112-48 112 48M178 482l112-48 112 48M178 454l112-48 112 48M178 426l112-48 112 48M178 398l112-48 112 48"/><path d="m290 141 28 67-28 67-28-67 28-67Zm0 21v92m-23-46h46"/><path d="m33 558 67-105 32 40m316 0 32-40 67 105M0 579h580M72 558l24-24m412 24-24-24"/><circle cx="290" cy="75" r="5"/><path d="M290 35v20m0 40v20M250 75h20m40 0h20M65 275h18m414 0h18M116 99l10 10m328 0 10-10"/></g><g style={{ fill: 'var(--color-gold)' }}><circle cx="87" cy="170" r="2"/><circle cx="472" cy="167" r="2"/><circle cx="232" cy="40" r="1.5"/><circle cx="372" cy="61" r="1.5"/><circle cx="50" cy="384" r="1.5"/><circle cx="518" cy="347" r="1.5"/></g></svg></div>
}

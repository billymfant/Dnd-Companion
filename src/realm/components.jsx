import { Link, useNavigate } from 'react-router-dom'
import { cloneElement, useId, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from './AuthProvider.jsx'

export function Sigil({ className = '' }) {
  return <svg className={className} viewBox="0 0 80 80" fill="none" aria-hidden="true"><path d="M40 3 72 21v38L40 77 8 59V21Z" stroke="currentColor"/><path d="m40 12 23 45H17L40 12Zm0 56L17 23h46L40 68Z" stroke="currentColor"/><circle cx="40" cy="40" r="11" stroke="currentColor"/><path d="M40 27v26M27 40h26" stroke="currentColor"/></svg>
}
export function RealmHeader({ subtitle, back = '/realms' }) {
  const { user, displayName } = useAuth()
  const [error, setError] = useState('')
  const navigate = useNavigate()
  async function signOut() { const { error: e } = await supabase.auth.signOut(); if (e) setError(e.message); else navigate('/menu') }
  return <><header className="sr-header"><Link to={back} className="sr-brand"><Sigil /><span>Spirit of the Realm<small>{subtitle || 'A world shaped by you'}</small></span></Link><nav aria-label="Main navigation">{user ? <><span className="sr-user">{displayName}</span><button className="sr-text-button" onClick={signOut}>Sign out</button></> : <Link className="sr-text-button" to="/account">Sign in <span aria-hidden="true">↗</span></Link>}</nav></header>{error && <Notice error>{error}</Notice>}</>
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
export function GateArt() {
  return <div className="sr-gate" aria-hidden="true"><svg viewBox="0 0 580 600" fill="none"><defs><linearGradient id="gate-ink" x1="290" y1="50" x2="290" y2="590" gradientUnits="userSpaceOnUse"><stop stopColor="#d8b98a"/><stop offset="1" stopColor="#577568" stopOpacity=".15"/></linearGradient></defs><g stroke="url(#gate-ink)"><circle cx="290" cy="275" r="211" strokeDasharray="2 12"/><circle cx="290" cy="275" r="182"/><path d="M132 558V263a158 158 0 0 1 316 0v295M157 558V263a133 133 0 0 1 266 0v295M178 558V263a112 112 0 0 1 224 0v295"/><path d="M132 275h46m224 0h46M178 538l112-48 112 48M178 510l112-48 112 48M178 482l112-48 112 48M178 454l112-48 112 48M178 426l112-48 112 48M178 398l112-48 112 48"/><path d="m290 141 28 67-28 67-28-67 28-67Zm0 21v92m-23-46h46"/><path d="m33 558 67-105 32 40m316 0 32-40 67 105M0 579h580M72 558l24-24m412 24-24-24"/><circle cx="290" cy="75" r="5"/><path d="M290 35v20m0 40v20M250 75h20m40 0h20M65 275h18m414 0h18M116 99l10 10m328 0 10-10"/></g><g fill="#d8b98a"><circle cx="87" cy="170" r="2"/><circle cx="472" cy="167" r="2"/><circle cx="232" cy="40" r="1.5"/><circle cx="372" cy="61" r="1.5"/><circle cx="50" cy="384" r="1.5"/><circle cx="518" cy="347" r="1.5"/></g></svg><span className="sr-gate-caption">NO TWO WORLDS ALIKE</span></div>
}

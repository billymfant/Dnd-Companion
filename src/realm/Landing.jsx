import { Link } from 'react-router-dom'
import { useAuth } from './AuthProvider.jsx'
import { GateArt, RealmHeader, Sigil } from './components.jsx'

export function Splash() {
  return <div className="sr-app sr-splash"><p className="sr-eyebrow">A gathering of friends. An unwritten world.</p><Sigil className="sr-splash-sigil"/><h1>Spirit of<br/>the Realm</h1><p>Your story is waiting on the other side.</p><Link to="/menu" className="sr-button">Enter the realm <span aria-hidden="true">→</span></Link><small>A tabletop adventure for 1–8 players</small></div>
}
export default function MainMenu() {
  const { user } = useAuth()
  return <div className="sr-app"><RealmHeader back="/menu"/><main className="sr-menu"><div className="sr-menu-copy"><p className="sr-eyebrow"><span className="sr-dot"/> YOUR FRIENDS. YOUR WORLD. YOUR STORY.</p><h1>Some worlds<br/>are waiting<br/>to be <em>made.</em></h1><p className="sr-lede">Gather your party. Imagine a realm. Let the Spirit guide an adventure that belongs only to you.</p><div className="sr-actions"><Link to={user ? '/realms' : '/account?mode=register'} className="sr-button">{user ? 'Return to your realms' : 'Begin your story'} <span aria-hidden="true">↗</span></Link><Link to={user ? '/realms?join=1' : '/account'} className="sr-secondary">Join a realm <span aria-hidden="true">→</span></Link></div><p className="sr-menu-note">Play solo or with up to 7 friends. No human DM needed.</p></div><GateArt/><div className="sr-menu-bottom"><div><span>01 / IMAGINE</span><p>Ten questions.<br/>One world that is yours.</p></div><div><span>02 / BECOME</span><p>Build your hero.<br/>Find your place in the story.</p></div><div><span>03 / ADVENTURE</span><p>The Spirit remembers.<br/>Return whenever you’re ready.</p></div></div></main><footer className="sr-footer"><span>THE NEXT CHAPTER IS YOURS TO WRITE.</span><Link to="/companion">Classic companion ↗</Link></footer></div>
}

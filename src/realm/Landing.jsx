import { Link } from 'react-router-dom'
import { restoreRuns } from '../data/high-forest.js'
import { useAuth } from './AuthProvider.jsx'
import { RealmHeader } from './components.jsx'

const destinations = [
  ['/academy', 'Spirit of the Realm', 'Learn D&D', 'Start with dice, character sheets, and your first combat turn.'],
  ['/companion', 'Companion', 'Make a character', 'Build a hero, start from a template, or open a saved sheet.'],
  ['/dm-helper', 'DM Helper', 'Run a campaign', 'Set up your party, run scenes, and look up rules while you play.'],
]

export default function MainMenu() {
  const { user } = useAuth()
  let latest
  if (user) {
    try { latest = restoreRuns(localStorage.getItem(`dm-helper:runs:v1:${user.id}`)).find((run) => !run.finished) }
    catch { /* The campaign library remains available if local storage is unavailable. */ }
  }
  return <div className="sr-app">
    <RealmHeader back="/" />
    <main className="sr-main space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl text-gold">D&D Companion</h1>
      </header>
      {latest && <Link className="sr-button" to={`/dm-helper?run=${encodeURIComponent(latest.id)}`}>Resume DM session</Link>}
      <nav aria-label="App sections" className="grid gap-3 md:grid-cols-3">
        {destinations.map(([to, title, action, description]) => <Link key={to} to={to}
          className="grid gap-2 rounded-lg border border-panel-2 bg-panel p-5 hover:border-gold focus-visible:outline-2 focus-visible:outline-gold">
          <strong className="text-xl text-gold">{title}</strong>
          <span className="font-semibold">{action} →</span>
          <span>{description}</span>
        </Link>)}
      </nav>
      <Link to={user ? '/realms' : '/account'} className="sr-text-button">AI realms</Link>
    </main>
  </div>
}

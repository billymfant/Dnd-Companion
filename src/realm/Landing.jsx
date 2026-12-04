import { Link } from 'react-router-dom'
import { restoreRuns } from '../data/high-forest.js'
import { IMPORTED_RUNS_KEY, restoreImportedRuns } from '../dm/runs.js'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { useAuth } from './AuthProvider.jsx'
import { AREAS, GateArt, RealmHeader } from './components.jsx'

// The opening gate: one primary action (run, or resume, a game) and the three
// areas of the app as plain rows.
export default function MainMenu() {
  const { user } = useAuth()
  let latest
  try {
    latest = restoreImportedRuns(localStorage.getItem(IMPORTED_RUNS_KEY)).find((run) => !run.finished) ||
      restoreRuns(localStorage.getItem(`dm-helper:runs:v1:${user?.id || 'local'}`)).find((run) => !run.finished)
  } catch { /* The campaign library remains available if local storage is unavailable. */ }
  return <div className="sr-app">
    <RealmHeader back="/" areas={false} />
    <main className="sr-menu">
      <div className="sr-menu-copy">
        <p className="sr-eyebrow">For the Dungeon Master and the table</p>
        <h1>Spirit of the Realm</h1>
        <p className="sr-lede">Run tonight&rsquo;s adventure from one screen, with the scene, the party and the rules within reach.</p>
        <div className="sr-actions">
          {latest
            ? <Link className="sr-button" to={`/dm-helper?run=${encodeURIComponent(latest.id)}`}>Resume DM session</Link>
            : <Link className="sr-button" to="/dm-helper">Run a game</Link>}
        </div>
        <nav aria-label="App sections">
          <ul className="sr-gate-rows">
            {AREAS.map(({ to, label, hint }) => <li key={to}>
              <Link to={to}>
                <span><strong>{label}</strong><small>{hint}</small></span>
                <span className="sr-gate-arrow" aria-hidden="true">→</span>
              </Link>
            </li>)}
          </ul>
        </nav>
        {isSupabaseConfigured && !isLocalPreview && <Link to="/tables" className="sr-text-button">My tables</Link>}
        {isSupabaseConfigured && <Link to={user ? '/realms' : '/account'} className="sr-text-button">AI realms: play online with an AI dungeon master</Link>}
        <p className="sr-menu-note">Characters and sessions are saved in this browser, on this device.</p>
      </div>
      <GateArt />
    </main>
  </div>
}

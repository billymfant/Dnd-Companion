import { Routes, Route, Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { useStore } from './store/useStore.js'
import { AuthProvider, RequireAccount } from './realm/AuthProvider.jsx'
import MainMenu from './realm/Landing.jsx'
import './realm/spirit.css'
import './realm/guided.css'
import { isLocalPreview } from './lib/supabase-config.js'

// The playtest bar exists only for the local AI-realm preview launcher.
const PreviewBar = isLocalPreview ? lazy(() => import('./realm/PreviewBar.jsx')) : null
const Login = lazy(() => import('./pages/Login.jsx'))
const Companion = lazy(() => import('./pages/Companion.jsx'))
const Academy = lazy(() => import('./pages/Academy.jsx'))
const PlayerView = lazy(() => import('./pages/PlayerView.jsx'))
const DMView = lazy(() => import('./pages/DMView.jsx'))
const DMHelper = lazy(() => import('./pages/DMHelper.jsx'))
const ForestPlayerView = lazy(() => import('./pages/ForestPlayerView.jsx'))
const PlayerTable = lazy(() => import('./pages/PlayerTable.jsx'))
const LivePlayerTable = lazy(() => import('./pages/LivePlayerTable.jsx'))
const TableRoom = lazy(() => import('./pages/TableRoom.jsx'))
const CampaignCharactersMoved = lazy(() => import('./pages/TableRoom.jsx').then((page) => ({ default: page.CampaignCharactersMoved })))
const CreateCharacter = lazy(() => import('./pages/CreateCharacter.jsx'))
const Account = lazy(() => import('./realm/Account.jsx'))
const Realms = lazy(() => import('./realm/Realms.jsx'))
const RealmPage = lazy(() => import('./realm/RealmPage.jsx'))
const AISettings = lazy(() => import('./realm/AISettings.jsx'))

// ---------------------------------------------------------------
// Top-level routing.
//   /        -> App home
//   /create  -> Character creation wizard (guarded: must have a pending signup)
//   /player  -> Player character sheet  (guarded: must be a player)
//   /dm      -> DM dashboard            (guarded: must be the DM)
// ---------------------------------------------------------------
export default function App() {
  const role = useStore((s) => s.role)
  const pendingSignup = useStore((s) => s.pendingSignup)

  return (
    <>{PreviewBar && <Suspense fallback={null}><PreviewBar/></Suspense>}<AuthProvider><Suspense fallback={<div className="sr-app sr-loading" role="status">Opening the next chapter…</div>}><Routes>
      <Route path="/" element={<MainMenu/>}/>
      <Route path="/menu" element={<MainMenu/>}/>
      <Route path="/academy" element={<Academy/>}/>
      <Route path="/account" element={<Account/>}/>
      <Route path="/realms" element={<RequireAccount><Realms/></RequireAccount>}/>
      <Route path="/realm/:id" element={<RequireAccount><RealmPage/></RequireAccount>}/>
      <Route path="/ai-settings" element={<RequireAccount><AISettings/></RequireAccount>}/>
      <Route path="/dm-helper" element={<DMHelper/>}/>
      <Route path="/scenes/:sceneId" element={<ForestPlayerView/>}/>
      <Route path="/table/live" element={<LivePlayerTable/>}/>
      <Route path="/table/:runId" element={<PlayerTable/>}/>
      <Route path="/tables" element={<TableRoom/>}/>
      <Route path="/tables/join" element={<TableRoom/>}/>
      <Route path="/tables/:id" element={<TableRoom/>}/>
      <Route path="/campaign-characters/*" element={<CampaignCharactersMoved/>}/>
      <Route path="/companion/*" element={<Companion/>}/>
      <Route
        path="/campaign-login"
        element={
          // If a session already exists, skip the login screen.
          role === 'player' ? (
            <Navigate to="/player" replace />
          ) : role === 'dm' ? (
            <Navigate to="/dm" replace />
          ) : (
            <Login />
          )
        }
      />

      <Route
        path="/create"
        element={pendingSignup ? <CreateCharacter /> : <Navigate to="/" replace />}
      />

      <Route
        path="/player"
        element={role === 'player' ? <PlayerView /> : <Navigate to="/" replace />}
      />

      <Route
        path="/dm"
        element={role === 'dm' ? <DMView /> : <Navigate to="/" replace />}
      />

      {/* Anything unknown goes home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></Suspense></AuthProvider></>
  )
}

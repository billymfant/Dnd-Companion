import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import portalArt from '../assets/portal/stone-gate.webp'
import portraitRelease from '../assets/portal/portal-release.mp4'
import landscapeRelease from '../assets/portal/portal-release-landscape.mp4'
import { restoreRuns } from '../data/high-forest.js'
import { IMPORTED_RUNS_KEY, restoreImportedRuns } from '../dm/runs.js'
import { isLocalPreview, isSupabaseConfigured } from '../lib/supabase-config.js'
import { useAuth } from './AuthProvider.jsx'
import { AREAS, RealmHeader } from './components.jsx'
import './portal.css'

const dmPath = '/dm-helper'
const dmEntry = { fromPortal: true }
const finishFadeSeconds = .45
const wideViewport = '(min-width: 761px) and (orientation: landscape)'

function preloadDmWorkspace() {
  import('../pages/DMHelper.jsx').catch(() => {})
}

export default function MainMenu() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const arch = useRef(null)
  const clip = useRef(null)
  const veil = useRef(null)
  const completed = useRef(false)
  const [paused, setPaused] = useState(false)
  const [transition, setTransition] = useState(null)
  const opening = Boolean(transition)
  const showingVideo = opening && transition.phase !== 'loading'
  const fading = transition?.phase === 'finishing' || transition?.phase === 'ended'
  const openWorkspace = useCallback(() => {
    if (completed.current || !clip.current) return
    completed.current = true
    navigate(dmPath, { state: dmEntry })
  }, [navigate])

  useEffect(() => {
    if (!opening) return undefined
    const timer = window.setTimeout(openWorkspace, 4250)
    return () => window.clearTimeout(timer)
  }, [opening, openWorkspace])

  function runGame(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (opening) { event.preventDefault(); return }
    if (event.detail === 0 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const bounds = arch.current?.getBoundingClientRect()
    const surface = arch.current?.closest('.sr-home')?.getBoundingClientRect()
    const video = clip.current
    if (!video || !surface || !bounds?.width || bounds.bottom < 0 || bounds.top > window.innerHeight) return
    const landscape = window.matchMedia(wideViewport).matches

    event.preventDefault()
    setTransition({
      phase: 'loading',
      position: {
        left: bounds.left - surface.left + bounds.width / 2,
        top: bounds.top - surface.top + bounds.height / 2,
        width: bounds.width * (landscape ? 1.85 : 1.12),
        aspectRatio: landscape ? '16 / 9' : '4 / 5',
      },
    })
    preloadDmWorkspace()
    video.src = landscape ? landscapeRelease : portraitRelease
    video.play().catch(openWorkspace)
  }

  const clipEvents = {
    onPlaying: () => setTransition((current) => current?.phase === 'loading' ? { ...current, phase: 'playing' } : current),
    onTimeUpdate: ({ currentTarget }) => {
      if (currentTarget.duration - currentTarget.currentTime <= finishFadeSeconds) {
        setTransition((current) => current?.phase === 'playing' ? { ...current, phase: 'finishing' } : current)
      }
    },
    onEnded: () => {
      if (veil.current && Number(getComputedStyle(veil.current).opacity) >= .99) openWorkspace()
      else setTransition((current) => current && { ...current, phase: 'ended' })
    },
    onError: () => { if (opening) openWorkspace() },
  }

  let latest
  try {
    latest = restoreImportedRuns(localStorage.getItem(IMPORTED_RUNS_KEY)).find((run) => !run.finished && !run.archived) ||
      restoreRuns(localStorage.getItem(`dm-helper:runs:v1:${user?.id || 'local'}`)).find((run) => !run.finished && !run.archived)
  } catch { /* The campaign library remains available if local storage is unavailable. */ }
  return <div className="sr-app sr-home" data-playing={showingVideo || undefined}>
    <RealmHeader back="/" areas={false} />
    <main className="sr-home-main">
      <div className="sr-portal-hero">
        <div className="sr-portal-visual" data-paused={paused || undefined}>
          <div className="sr-portal-image" ref={arch} aria-hidden="true">
            <img src={portalArt} alt="" width="1000" height="1250" fetchpriority="high" />
            <span className="sr-portal-aperture"><span className="sr-portal-energy" /></span>
          </div>
          <button type="button" className="sr-portal-pause" onClick={() => setPaused((value) => !value)}
            aria-label={paused ? 'Play portal motion' : 'Pause portal motion'}>
            <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
          </button>
        </div>
        <div className="sr-home-copy">
          <h1>Spirit of<br />the Realm</h1>
          <p>Run your next tabletop adventure with the campaign, party, and battle map within reach.</p>
          <div className="sr-home-actions">
            <Link className="sr-button" to={dmPath} state={dmEntry} onClick={runGame} onPointerEnter={preloadDmWorkspace} onFocus={preloadDmWorkspace}
              aria-busy={opening}>
              Run a game<span aria-hidden="true">→</span>
            </Link>
            {latest && <Link className="sr-secondary" to={`${dmPath}?run=${encodeURIComponent(latest.id)}`}>Resume DM session</Link>}
          </div>
        </div>
      </div>
      <nav aria-label="App sections" className="sr-home-paths">
        {AREAS.filter(({ to }) => to !== dmPath).map(({ to, label, hint }) => <Link key={to} to={to}>
          <strong>{label}</strong><span aria-hidden="true">↗</span><small>{hint}</small>
        </Link>)}
        {isSupabaseConfigured && !isLocalPreview && <Link to="/tables">
          <strong>My tables</strong><span aria-hidden="true">↗</span><small>Join your group or open your campaign character.</small>
        </Link>}
      </nav>
      {isSupabaseConfigured && <Link to={user ? '/realms' : '/account'} className="sr-text-button sr-home-realms">Play an AI-led realm</Link>}
    </main>
    <video ref={clip} className="sr-portal-video" style={transition?.position} preload="none" muted playsInline aria-hidden="true" {...clipEvents} />
    {opening && <div ref={veil} className="sr-portal-release" data-finishing={fading || undefined} role="status"
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && event.propertyName === 'opacity' && transition.phase === 'ended') openWorkspace()
      }}>
      <span className="sr-only">Opening the DM workspace</span>
    </div>}
  </div>
}

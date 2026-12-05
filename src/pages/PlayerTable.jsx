import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { IMPORTED_RUNS_KEY, restoreImportedRuns } from '../dm/runs.js'
import { findLocalCampaign } from '../data/local-campaigns.js'
import { findArt, findPortrait, useCampaignArt } from '../dm/campaign-art.js'
import Board from '../dm/Board.jsx'

// What the players see: open it once on a TV or second monitor and leave it there.
// It only ever shows what the DM has chosen to show (the picture and read-aloud text of one
// scene, or that scene's board), never DM notes, and it follows the DM's screen live.
function readRun(id) {
  try { return restoreImportedRuns(localStorage.getItem(IMPORTED_RUNS_KEY)).find((run) => run.id === id) ?? null } catch { return null }
}

export default function PlayerTable() {
  const { runId } = useParams()
  const [run, setRun] = useState(() => readRun(runId))
  const art = useCampaignArt()
  useEffect(() => {
    const refresh = () => setRun(readRun(runId))
    // Another window of the same browser saved the session.
    window.addEventListener('storage', refresh)
    const timer = setInterval(refresh, 3000)
    return () => { window.removeEventListener('storage', refresh); clearInterval(timer) }
  }, [runId])

  const pkg = run && (findLocalCampaign(run.campaignId) ?? run.packageSnapshot)
  const scene = pkg?.scenes?.find(({ id }) => id === run.shown?.sceneId)
  if (!run) return <main className="player-table"><h1>Waiting for the game</h1><p>Open this screen from the Dungeon Master’s session, in the same browser.</p></main>
  if (!scene) return <main className="player-table"><p className="text-sm text-muted">{run.campaignTitle}</p><h1>The adventure is about to begin</h1></main>
  const { picture, board } = findArt(art, run.campaignId, scene.id)
  const fallbackKey = `battle-${scene.id}`
  const boardId = board?.id ?? fallbackKey
  // A character the DM is introducing: name, role and portrait only.
  const person = run.shown.npcId && pkg.npcs?.find(({ id }) => id === run.shown.npcId)
  if (person) {
    const portrait = findPortrait(art, run.campaignId, person.id)
    return <main className="player-table player-person">
      {portrait && <img className="dm-npc-portrait" src={portrait} alt={`Portrait of ${person.name}`} />}
      <header><h1>{person.name}</h1>{person.role && <p className="text-xl text-muted">{person.role}</p>}</header>
    </main>
  }
  return <main className="player-table">
    <header><p className="text-sm text-muted">{run.campaignTitle}</p><h1>{scene.title}</h1></header>
    {run.shown.board ? <Board key={boardId} url={board?.url} title={scene.title} saved={run.boards?.[boardId] ?? run.boards?.[fallbackKey]} /> : <>
      {picture && <img className="dm-scene-art" src={picture} alt={`Illustration of ${scene.title}`} />}
      <blockquote>{scene.read_aloud}</blockquote>
    </>}
  </main>
}

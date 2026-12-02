import { Navigate, useLocation, useParams } from 'react-router-dom'
import { campaign } from '../data/high-forest.js'
import ForestSceneArt from '../components/ForestSceneArt.jsx'
import '../components/forest-scene.css'

export default function ForestPlayerView() {
  const { sceneId } = useParams()
  const { hash } = useLocation()
  const shared = new URLSearchParams(hash.slice(1))
  const scene = sceneId === 'shared'
    ? { title: shared.get('title'), read: shared.get('read') }
    : campaign.scenes.find(({ id }) => id === (sceneId === 'fey-clearing' ? 'unicorn' : sceneId))
  if (!scene?.title || !scene.read) return <Navigate to="/" replace />
  return <main className="forest-player">
    <header><span className="text-sm text-muted">Player view</span><h1>{scene.title}</h1></header>
    {scene.id && <ForestSceneArt sceneId={scene.id} alt={`Illustrated arrival view of ${scene.title}.`} priority />}
    <p className="whitespace-pre-wrap">{scene.read}</p>
  </main>
}

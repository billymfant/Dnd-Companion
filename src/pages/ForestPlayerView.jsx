import { Navigate, useParams } from 'react-router-dom'
import { campaign } from '../data/high-forest.js'
import ForestSceneArt from '../components/ForestSceneArt.jsx'
import '../components/forest-scene.css'

export default function ForestPlayerView() {
  const { sceneId } = useParams()
  const scene = campaign.scenes.find(({ id }) => id === (sceneId === 'fey-clearing' ? 'unicorn' : sceneId))
  if (!scene) return <Navigate to="/" replace />
  return <main className="forest-player">
    <h1>{scene.title}</h1>
    <ForestSceneArt sceneId={scene.id} alt={`Illustrated arrival view of ${scene.title}.`} priority />
    <p>{scene.read}</p>
  </main>
}

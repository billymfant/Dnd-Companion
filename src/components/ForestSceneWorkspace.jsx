import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forestWorkspaces } from '../data/high-forest-workspaces.js'
import ForestSceneArt from './ForestSceneArt.jsx'
import './forest-scene.css'

const standingStones = [[34, 24], [65, 20], [76, 52], [62, 76], [37, 68]]

export default function ForestSceneWorkspace({ scene }) {
  const { alt, people, cues } = forestWorkspaces[scene.id]
  const playerPath = scene.id === 'unicorn' ? 'fey-clearing' : scene.id

  return <div className="forest-workspace">
    <section>
      <h4>Read aloud</h4>
      <blockquote>{scene.read}</blockquote>
    </section>
    <figure>
      <ForestSceneArt sceneId={scene.id} alt={alt} />
      <figcaption className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <span className="text-sm text-muted">Arrival view</span>
        <Link className="sr-secondary" to={`/scenes/${playerPath}`} target="_blank" rel="noopener noreferrer">Open player view ↗</Link>
      </figcaption>
    </figure>
    <section>
      <h4>People and creatures</h4>
      <dl className="forest-people">{people.map(([name, description]) => <div key={name}>
        <dt>{name}</dt><dd>{description}</dd>
      </div>)}</dl>
    </section>
    <section>
      <h4>Look closer</h4>
      <div className="forest-cues">{cues.map(([trigger, response]) => <details key={trigger}>
        <summary>{trigger}</summary><p>{response}</p>
      </details>)}</div>
    </section>
  </div>
}

export function ForestSceneMap({ scene }) {
  const [location, setLocation] = useState(0)
  const { terrain, locations } = forestWorkspaces[scene.id]
  const [label, , , note] = locations[location]
  return <section className="forest-workspace rounded-lg border border-panel-2 bg-panel p-4">
      <h3 className="font-semibold text-gold">Location sketch</h3>
      <p className="text-sm text-muted">Select a location for its DM note. Sketch is approximate.</p>
      <div className="forest-map" role="group" aria-label={`${scene.title} location sketch`}>
        <div className={`forest-terrain forest-terrain--${terrain}`} aria-hidden="true" />
        {terrain === 'ring' && standingStones.map(([x, y]) =>
          <span key={x} className="forest-stone" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />)}
        {locations.map(([pin, x, y], index) => <button key={pin} type="button" className="forest-pin"
          style={{ left: `${x}%`, top: `${y}%` }} aria-pressed={location === index} onClick={() => setLocation(index)}>
          {pin}
        </button>)}
      </div>
      <p role="status" className="pt-2"><strong>{label}</strong> · {note}</p>
  </section>
}

import { useState } from 'react'

const sourceMaps = {
  'dues-for-the-dead': [
    [24, 'Catacombs', ['commission', 'catacombs']],
    [25, 'Red Wizard’s lair', ['excavation']],
  ],
  'death-house': [[8, 'House and dungeon floor plans', ['house', 'dungeon', 'finale']]],
  'frog-idol': [
    [8, 'Black Mire region', ['approach', 'return']],
    [14, 'Undead dungeon', ['float']],
    [16, 'Labyrinth of the Rains', ['rains']],
  ],
}

export default function AdventureMap({ campaign, scene, decisions, onNavigate }) {
  const maps = sourceMaps[campaign.id] ?? []
  const initial = maps.find(([, , locations]) => locations.includes(scene.id) || locations.includes(scene.chapterId)) ?? maps[0]
  const [page, setPage] = useState(initial?.[0])
  const [failed, setFailed] = useState(false)
  const map = maps.find(([number]) => number === page)
  const paths = scene.leads_to.filter(({ sceneId, requires }) => sceneId && (!requires || decisions?.[requires]))
  const source = `/campaign-maps/${campaign.id}/${page}.png`
  return <section className="grid gap-3" aria-label="DM adventure map">
    <h3 className="text-lg text-gold">Routes from {scene.title}</h3>
    {paths.length ? <ul className="grid gap-2">
      {paths.map(({ sceneId, when }) => {
        const destination = campaign.scenes.find(({ id }) => id === sceneId)
        if (!destination) return null
        return <li key={sceneId}>
          <button type="button" className="dm-control w-full text-left" onClick={() => onNavigate(sceneId)}>
            {destination.title}
          </button>
          {when && <p className="text-sm text-muted">{when}</p>}
        </li>
      })}
    </ul> : <p className="text-sm text-muted">Check Scene for choices or open Locations to visit another scene.</p>}
    {map && <div className="grid gap-2">
      <label className="grid gap-1">Source map (DM only)
        <select className="sr-input" value={page} onChange={(event) => {
          setPage(Number(event.target.value))
          setFailed(false)
        }}>
          {maps.map(([number, label]) => <option key={number} value={number}>{label} · PDF p. {number}</option>)}
        </select>
      </label>
      {failed ? <p className="text-sm text-muted">Map image unavailable on this device. Open PDF page {page} from your adventure folder.</p> :
        <a href={source} target="_blank" rel="noreferrer" aria-label={`Open ${map[1]} at full size`}>
          <img className="w-full rounded border border-panel-2" alt={map[1]} loading="lazy"
            src={source} onError={() => setFailed(true)} />
        </a>}
    </div>}
  </section>
}

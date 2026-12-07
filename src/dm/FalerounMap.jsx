import { useState } from 'react'
import { portalDestination, worldStart, worldStops } from '../data/connected-world.js'
import { findArt, useCampaignArt } from './campaign-art.js'

const locations = [
  { sceneIds: ['panagitsa'], label: 'Παναγίτσα', x: 51, y: 22 },
  { sceneIds: ['papi', 'koti', 'point', 'anestis'], label: 'Αγίου Αλεξάνδρου', x: 48, y: 37, side: 'right' },
  { sceneIds: ['volta', 'synantisi'], label: 'Ποσειδώνος', x: 30, y: 54, side: 'left' },
  { sceneIds: ['batis'], label: 'Μπάτης', x: 70, y: 70 },
  { sceneIds: ['flisvos', 'pit', 'perasma'], label: 'Φλοίσβος', x: 44, y: 67 },
]

const { campaign } = worldStops.find(({ id }) => id === worldStart)

export default function FalerounMap({ run, onSetUp, onContinue }) {
  const [selected, setSelected] = useState(null)
  const art = useCampaignArt()
  const visited = new Set([campaign.scenes[0].id, ...(run?.visited ?? []), run?.sceneId])
  const revealed = locations.filter(({ sceneIds }) => sceneIds.some((id) => visited.has(id)))
  const current = locations.find(({ sceneIds }) => sceneIds.includes(run?.sceneId))
  const chosen = revealed.find(({ label }) => label === selected) ?? current ?? revealed[0]
  const sceneId = chosen.sceneIds.includes(run?.sceneId)
    ? run.sceneId : chosen.sceneIds.findLast((id) => visited.has(id))
  const { picture } = findArt(art, worldStart, sceneId)
  const canCross = run?.finished && !run.combat

  return <section className="dm-world-map" aria-labelledby="dm-faleroun-heading">
    <header className="dm-faleroun-heading">
      <p className="text-sm text-gold">Chapter One</p>
      <h2 id="dm-faleroun-heading">Faleroun</h2>
    </header>
    {canCross && <div className="dm-faleroun-portal">
      <p>Cross to the Delian Tomb to unlock the world map.</p>
      <button type="button" className="sr-button" onClick={() => onContinue(portalDestination)}>
        Teleport to the Delian Tomb
      </button>
    </div>}
    <div className="dm-faleroun-layout">
      <div className="dm-world-scroll">
        <div className="dm-faleroun-chart" role="group" aria-label="Locations in Faleroun">
          <img src="/world-maps/faleroun.jpg" alt="Painted map of the continent of Faleroun" width="1536" height="1024" />
          {revealed.map((location) => <button key={location.label} type="button" className="dm-world-spot"
            data-label={location.side} data-state={location === current || !run ? 'current' : 'done'}
            style={{ left: `${location.x}%`, top: `${location.y}%` }}
            aria-pressed={chosen === location} aria-current={location === current ? 'location' : undefined}
            aria-label={location.label} onClick={() => setSelected(location.label)}>
            <span className="dm-world-dot" aria-hidden="true" />
            <span className="dm-world-label">{location.label}</span>
          </button>)}
        </div>
      </div>
      <article className="dm-world-stop" aria-live="polite">
        <div className="dm-world-stop-body">
          <h3>{chosen.label}</h3>
          <p>{run ? campaign.scenes.find(({ id }) => id === sceneId)?.title : campaign.title}</p>
          {!run && <button type="button" className="sr-button" onClick={() => onSetUp(worldStart)}>Set up your party</button>}
        </div>
        {picture && <img src={picture} alt="" loading="lazy" />}
      </article>
    </div>
  </section>
}

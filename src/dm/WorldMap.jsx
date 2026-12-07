import { useEffect, useRef, useState } from 'react'
import { fitsParty, portalDestination, worldDestinations, worldHistory, worldStart, worldStops } from '../data/connected-world.js'
import { findArt, useCampaignArt } from './campaign-art.js'
import FalerounMap from './FalerounMap.jsx'
import painting from '../assets/world/realm.webp'
import './world-map.css'

// The painted map's own units; every stop's `spot` is given in them.
const WIDTH = 1200
const HEIGHT = 805
const realmStops = worldStops.filter(({ id }) => id !== worldStart)
const stopById = (id) => realmStops.find((stop) => stop.id === id)
const shortName = ({ place }) => place.split(',')[0]
const levels = ({ campaign }) => campaign.level_min === campaign.level_max
  ? `Level ${campaign.level_min}` : `Levels ${campaign.level_min}–${campaign.level_max}`

// A gently bowed way between two places, drawn relative to `origin`.
function way([fromX, fromY], [toX, toY], [left, top] = [0, 0]) {
  const bow = .14
  const midX = (fromX + toX) / 2 + (toY - fromY) * bow
  const midY = (fromY + toY) / 2 - (toX - fromX) * bow
  return `M${fromX - left},${fromY - top} Q${midX - left},${midY - top} ${toX - left},${toY - top}`
}

export default function WorldMap(props) {
  if (props.previewFaleroun || props.run?.campaignId === worldStart) return <FalerounMap {...props} />
  return <RealmMap {...props} />
}

function RealmMap({ run, onSetUp, onContinue }) {
  const art = useCampaignArt()
  const [selected, setSelected] = useState(null)
  const motion = useRef(null)
  const scroll = useRef(null)
  const history = worldHistory(run)
  const destinations = worldDestinations(run)
  const complete = new Map(history.map((entry) => [entry.campaignId, entry]))
  const canTravel = Boolean(run?.finished && !run.combat)
  const here = stopById(run?.campaignId)
  const journey = [...history.map(({ campaignId }) => stopById(campaignId)), here].filter(Boolean)
  const cameFrom = journey.at(-2)
  const stops = run ? realmStops : worldStops
  const chosen = stops.find(({ id }) => id === selected) ?? here ?? stopById(portalDestination)
  const heading = canTravel && destinations.includes(chosen)

  // On narrow screens the map scrolls sideways: keep the chosen place in view.
  useEffect(() => {
    const box = scroll.current
    // Also runs when the map's tab is opened, because a hidden map has no size to scroll.
    const observer = new ResizeObserver(() => { box.scrollLeft = chosen.spot[0] / WIDTH * box.scrollWidth - box.clientWidth / 2 })
    observer.observe(box)
    return () => observer.disconnect()
  }, [chosen])

  // When travel opens or closes, go back to the party instead of an earlier pick.
  useEffect(() => setSelected(null), [canTravel])

  // Walk the party marker along the way once, the first time the map is seen after travelling.
  useEffect(() => {
    const node = motion.current
    const key = `dm-world-arrived:${run?.id}:${run?.campaignId}`
    if (!node || sessionStorage.getItem(key) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      sessionStorage.setItem(key, '1')
      node.beginElement()
    }, { threshold: .3 })
    observer.observe(node.ownerSVGElement)
    return () => observer.disconnect()
  }, [run?.id, run?.campaignId])

  function stopState(stop) {
    if (stop === here) return run.finished ? ['current', 'completed, the party is here'] : ['current', 'the party is here']
    if (complete.has(stop.id)) return ['done', 'completed']
    if (!run) return ['open', 'available campaign']
    if (canTravel) return fitsParty(stop, run.party) ? ['fit', 'open lead'] : ['open', 'open lead, outside the party’s levels']
    return ['ahead', 'not reached yet']
  }

  function stopCard(stop) {
    const { campaign, place, imageScene, id, lead } = stop
    const { picture } = findArt(art, id, imageScene)
    const previous = complete.get(id)
    return <article className="dm-world-stop" key={id} aria-current={stop === here ? 'location' : undefined}>
      {picture && <img src={picture} alt="" loading="lazy" />}
      <div className="dm-world-stop-body">
        <p className="text-sm text-gold">{place}</p>
        <h3>{campaign.title}</h3>
        <p className="text-sm text-muted">{levels(stop)}
          {stop === here ? (run.finished ? ' · Completed here' : ' · Current adventure') : previous ? ' · Completed' : ''}</p>
        <p>{lead}</p>
        {onSetUp && <button type="button" className="sr-button" onClick={() => onSetUp(id)}>Set up your party</button>}
        {heading && <>
          {!fitsParty(stop, run.party) && <p className="text-sm text-gold">The party is outside this adventure’s recommended levels.</p>}
          <button type="button" className="dm-control" onClick={() => onContinue(id)}>Start {campaign.title}</button>
        </>}
        {previous && <details>
          <summary className="cursor-pointer text-gold">Adventure record</summary>
          <p>Last scene: {campaign.scenes.find(({ id: sceneId }) => sceneId === previous.sceneId)?.title || 'Unknown'}</p>
          {previous.notes && <p className="whitespace-pre-wrap">{previous.notes}</p>}
          {Array.isArray(previous.visited) && <p className="text-sm text-muted">{previous.visited.length} scenes visited</p>}
          <ul className="grid gap-1 text-sm">{campaign.scenes.flatMap((scene) => {
            const checked = previous.found?.[scene.id]
            return Array.isArray(checked) ? ['clues', 'rewards'].flatMap((group) => scene[group].flatMap((item, index) =>
              checked.includes(`${group}:${index}`) ? <li key={`${scene.id}-${group}-${index}`}>{item}</li> : [])) : []
          })}</ul>
          {campaign.npcs.filter(({ id: npcId }) => typeof previous.npcNotes?.[npcId] === 'string' && previous.npcNotes[npcId]).map(({ id: npcId, name }) =>
            <p className="whitespace-pre-wrap" key={npcId}><strong>{name}</strong> · {previous.npcNotes[npcId]}</p>)}
        </details>}
      </div>
    </article>
  }

  // The same places as a plain list, grouped by what the party can do with them.
  const groups = !run ? [['Available campaigns', stops]] : [
    ['Fits your party', destinations.filter((stop) => fitsParty(stop, run.party))],
    ['Other adventures', destinations.filter((stop) => !fitsParty(stop, run.party))],
    ['Played', journey],
  ]

  return <section className="dm-world-map" aria-labelledby="dm-world-heading">
    <header>
      <h2 id="dm-world-heading">World map</h2>
      {!run ? <p>Choose a campaign to set up your party.</p> : run.combat ? <p>End the current fight before travelling.</p> : !run.finished ?
        <p>Finish your current adventure to travel on.</p> : destinations.length ?
          <p>Choose where the party goes next. Your party and player links carry over.</p> : <p role="status">Every adventure in this world is complete.</p>}
    </header>
    <div className="dm-world-scroll" ref={scroll}>
      <div className="dm-world-chart" role="group" aria-label="Places on the map">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
          <image href={painting} width={WIDTH} height={HEIGHT} />
          {journey.slice(1).map((stop, index) => {
            const d = way(journey[index].spot, stop.spot)
            return <g key={`${index}-${stop.id}`}><path className="dm-world-bed" d={d} /><path className="dm-world-path" data-state="done" d={d} /></g>
          })}
          {heading && <g><path className="dm-world-bed" d={way(here.spot, chosen.spot)} /><path className="dm-world-path" data-state="open" d={way(here.spot, chosen.spot)} /></g>}
          {here && <g className="dm-world-party" transform={`translate(${here.spot})`}>
            {cameFrom && <animateMotion ref={motion} path={way(cameFrom.spot, here.spot, here.spot)} dur="2.8s" begin="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />}
            <circle r="20" />
            <path d="M0,-20 v-28 l20,7 l-20,7" />
          </g>}
        </svg>
        {stops.map((stop) => {
          const [state, label] = stopState(stop)
          const [x, y] = stop.spot
          return <button type="button" className="dm-world-spot" key={stop.id} data-state={state} data-label={stop.label}
            style={{ left: `${x / WIDTH * 100}%`, top: `${y / HEIGHT * 100}%` }}
            aria-label={`${shortName(stop)}: ${label}`} aria-pressed={chosen === stop}
            onClick={() => setSelected(stop.id)}>
            <span className="dm-world-dot" aria-hidden="true">{state === 'done' ? '✓' : ''}</span>
            <span className="dm-world-label">{shortName(stop)}</span>
          </button>
        })}
      </div>
    </div>
    <div className="dm-world-layout">
      <div className="dm-world-details" aria-live="polite">{stopCard(chosen)}</div>
      <nav className="dm-world-index" aria-label="Adventures in this world">
        {groups.filter(([, stops]) => stops.length).map(([title, stops]) => <div key={title}>
          <h3>{title}</h3>
          <ul>{stops.map((stop) => <li key={stop.id}>
            <button type="button" className="dm-control" aria-pressed={chosen === stop} onClick={() => setSelected(stop.id)}>
              <span>{stop.campaign.title}</span>
              <span className="text-sm text-muted">{shortName(stop)} · {levels(stop)}</span>
            </button>
          </li>)}</ul>
        </div>)}
      </nav>
    </div>
  </section>
}

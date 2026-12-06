import { worldDestinations, worldHistory, worldStart, worldStops } from '../data/connected-world.js'
import { findArt, useCampaignArt } from './campaign-art.js'
import './world-map.css'

export default function WorldMap({ run, onSetUp, onContinue }) {
  const art = useCampaignArt()
  const history = worldHistory(run)
  const destinations = worldDestinations(run)
  const complete = new Map(history.map((entry) => [entry.campaignId, entry]))
  const onFarm = run?.campaignId === worldStart
  const canTravel = run?.finished && !run.combat

  function stopCard(stop) {
    const { campaign, place, imageScene, id, lead } = stop
    const { picture } = findArt(art, id, imageScene)
    const current = run?.campaignId === id
    const previous = complete.get(id)
    const available = destinations.includes(stop)
    const mismatch = run?.party.some(({ level }) => level < campaign.level_min || level > campaign.level_max)
    return <article className="dm-world-stop" key={id} aria-current={current ? 'location' : undefined}>
      {picture && <img src={picture} alt="" loading="lazy" />}
      <div className="dm-world-stop-body">
        <p className="text-sm text-gold">{place}</p>
        <h3>{campaign.title}</h3>
        <p className="text-sm text-muted">Levels {campaign.level_min}–{campaign.level_max}
          {current ? (run.finished ? ' · Completed here' : ' · Current adventure') : previous ? ' · Completed' : ''}</p>
        <p>{lead}</p>
        {onSetUp && id === worldStart && <button type="button" className="sr-button" onClick={onSetUp}>Set up your party</button>}
        {available && canTravel && <>
          {mismatch && <p className="text-sm text-gold">The party is outside this adventure’s recommended levels.</p>}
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

  return <section className="dm-world-map" aria-labelledby="dm-world-heading">
    <header>
      <h2 id="dm-world-heading">World map</h2>
      {!run && <p>Begin at Mabbet Farm, then take your party to Phlan and choose which lead to follow.</p>}
      {run && (run.combat ? <p>End the current fight before travelling.</p> : !run.finished ?
        <p>Finish your current adventure to follow another lead.</p> : destinations.length ?
          <p>Choose your next lead. Your party and player links carry over.</p> : <p role="status">All adventures on this route are complete.</p>)}
    </header>
    <div className="dm-world-route">
      <div>{stopCard(worldStops[0])}</div>
      <div className="dm-world-road">
        <span aria-hidden="true">→</span>
        <strong>Caravan to Phlan</strong>
        <p>{canTravel && onFarm
          ? 'At the feast, Thiago offers the party passage with his caravan. In Phlan, two people are looking for adventurers.'
          : 'From Mabbet Farm to the gates of Phlan.'}</p>
      </div>
      <div className="dm-world-destinations" aria-label="Leads in Phlan">{worldStops.slice(1).map(stopCard)}</div>
    </div>
  </section>
}

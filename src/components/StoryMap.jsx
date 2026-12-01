import { useState } from 'react'
import { clueIds, getStoryProgress, isStoryLocationOpen, moveStory, setStoryFlag, storyLayers, storyLocations } from '../data/greywake.js'
import './story-map.css'

const encounterFlags = [
  ['west', 'West wheel locked'], ['east', 'East wheel locked'], ['mira', 'Mira freed'],
  ['command', 'Keeper command used'], ['sweep', 'Bronze Sweep used'],
  ['ninth', 'Ninth stroke rang'], ['warden', 'Warden defeated or shut down'],
]

export default function StoryMap({ sessionId, onOpenCombat }) {
  const storageKey = `dnd-companion:greywake:${sessionId ?? 'local'}`
  const [progress, setProgress] = useState(() => {
    try { return getStoryProgress(localStorage.getItem(storageKey)) } catch { return getStoryProgress() }
  })
  const [saveError, setSaveError] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const location = storyLocations.find(({ id }) => id === progress.location)
  const count = clueIds.filter((id) => progress.flags[id]).length

  function save(next) {
    setProgress(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }

  function flag(id, label) {
    return <label className="gw-check" key={id}>
      <input type="checkbox" checked={!!progress.flags[id]}
        onChange={(event) => save(setStoryFlag(progress, id, event.target.checked))} />
      {label}
    </label>
  }

  return <section className="gw-story" aria-labelledby="greywake-title">
    <header className="gw-header">
      <h1 id="greywake-title">The Bell Beneath Castle Greywake</h1>
      <p>DM adventure · 5–6 level-4 characters · 5–6 hours</p>
      <details>
        <summary>DM background and opening hook</summary>
        <p>Invite each hero to Castle Greywake’s archive opening with the name of someone they would look for if that person vanished.</p>
        <p>A century ago, the castle traded grain for water from the inhabited Hollow. During a siege, Lady Greywake seized the water, sealed the road, and erased the lower households from the register. Keeper Sera Vale died holding the emergency wheel while families escaped. The survivors built Lantern Quay.</p>
        <p>Mira Vale, a Greywake descendant and apprentice archivist, discovered the evidence. The Warden dragged her through a crack to use her living hand to strike the bell. Its last order opens the upper gate on the ninth stroke, sending the reservoir into the Quay. Mira wants to save the town and publish the ledger. Brann wants Mira home. Nessa wants her neighbors to survive.</p>
      </details>
    </header>
    <div className="gw-layout">
      <nav aria-label="Greywake adventure map" className="gw-map">
        <p className="gw-progress" role="status">{count} of 4 clues · {isStoryLocationOpen('stair', progress) ? 'Portal unlocked' : 'Portal sealed'}</p>
        {storyLayers.map((layer, index) => {
          const locations = storyLocations.filter((entry) => entry.layer === index)
          const firstRow = locations[0].at[1]
          return <section className="gw-layer" key={layer}>
            <h2>{layer}</h2>
            <div className="gw-nodes">
              {locations.map((entry) => <button key={entry.id} type="button"
                style={{ gridColumn: entry.at[0], gridRow: entry.at[1] - firstRow + 1 }}
                disabled={!isStoryLocationOpen(entry.id, progress)}
                aria-current={entry.id === location.id ? 'location' : undefined}
                onClick={() => save(moveStory(progress, entry.id))}>
                {entry.name}{entry.flag && progress.flags[entry.flag] ? ' ✓' : ''}
              </button>)}
            </div>
          </section>
        })}
      </nav>
      <article className="gw-scene" aria-labelledby="greywake-scene">
        <h2 id="greywake-scene">{location.name}</h2>
        <div className="gw-read"><h3>Read aloud</h3><blockquote>{location.read}</blockquote></div>
        <h3>DM guidance</h3>
        {location.notes.map((note) => <p key={note}>{note}</p>)}
        {location.flag && flag(location.flag, location.layer === 0 ? `${location.reward} found` : location.reward)}
        {location.id === 'hall' && count === 4 && <button type="button" className="gw-action" onClick={() => save(moveStory(progress, 'stair'))}>Summon the portal</button>}
        {location.id === 'chamber' && <>
          <fieldset className="gw-encounter">
            <legend>Encounter progress</legend>
            <p>First water rise at initiative count 20 of round {progress.flags.ivo ? 3 : 2}, unless both wheels are locked.</p>
            {encounterFlags.map(([id, label]) => flag(id, label))}
          </fieldset>
        </>}
        {['chamber', 'gardens'].includes(location.id) && <button type="button" className="gw-action" onClick={onOpenCombat}>Open combat tracker</button>}
      </article>
    </div>
    <footer className="gw-footer">
      <span role="status">{saveError ? 'Browser storage is unavailable. Progress may be lost on reload.' : 'Progress saves in this browser for this campaign.'}</span>
      {confirmRestart ? <div>
        <button type="button" onClick={() => { save(getStoryProgress()); setConfirmRestart(false) }}>Clear progress</button>
        <button type="button" onClick={() => setConfirmRestart(false)}>Cancel</button>
      </div> : <button type="button" onClick={() => setConfirmRestart(true)}>Restart story</button>}
    </footer>
  </section>
}

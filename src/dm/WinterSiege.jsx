import { useState } from 'react'

const clockInitial = { minutes: 0, ultimatum: null, hostage: null }
const floors = [
  { id: 'ground', label: 'Ground floor', pins: [
    ['Taproom', 54, 51, 'The tables can screen defenders. This is where the guests meet and the first assault begins.'],
    ['Bar', 30, 60, 'Guildar keeps his heavy crossbow here. The interior cellar access is nearby.'],
    ['Bedrooms', 55, 33, 'Choose one of these rooms for the fire. Mark which guests occupy the others.'],
    ['Upper stairs', 70, 38, 'Change floors to follow the upstairs breach.', 'upper'],
    ['Entrance', 78, 57, 'The front-door raiders enter from this end.'],
  ] },
  { id: 'upper', label: 'Top floor', pins: [
    ['Corridor', 51, 30, 'Archers use room doors to shoot and withdraw.'],
    ['Guest rooms', 41, 42, 'The attackers can use the side rooms as cover.'],
    ['Windows', 63, 34, 'Use a window here for the breach, adjusting to the party’s defenses.'],
    ['Stairs down', 72, 43, 'Return to the taproom to regroup or defend it.', 'ground'],
  ] },
  { id: 'basement', label: 'Basement', pins: [
    ['Cellar hatch', 24, 53, 'Use this side of the cellar to stage the entry from outside. Interior hatch tactics are in In and Under.'],
    ['Stores', 37, 55, 'Crates and barrels can give cover. The elves may wait here for the party.'],
    ['Hidden passage', 59, 57, 'The tunnel leads to the base of the well. Reveal the route to players only when discovered.'],
    ['Well ladder', 76, 80, 'The concealed ladder reaches the surface. Three brutes guard the hostage during One for One.'],
  ] },
]

export function WinterMap({ initialFloor }) {
  const [floorId, setFloorId] = useState(initialFloor)
  const [selected, setSelected] = useState(0)
  const [missing, setMissing] = useState({})
  const floor = floors.find(({ id }) => id === floorId) ?? floors[0]
  const [pin, , , description, destination] = floor.pins[selected]
  function showFloor(id) {
    setFloorId(id)
    setSelected(0)
  }
  return <section className="grid gap-3 rounded-lg border border-panel-2 bg-panel p-4" aria-label="High Inn maps">
    <h3 className="text-xl text-gold">The High Inn</h3>
    <div role="group" aria-label="Inn floor" className="flex flex-wrap gap-2">
      {floors.map(({ id, label }) => <button key={id} type="button" className="dm-control" aria-pressed={floor.id === id}
        onClick={() => showFloor(id)}>{label}</button>)}
    </div>
    {missing[floor.id] ? <p role="status">Map image unavailable. The location notes are still available below.</p> :
      <div className="relative min-w-0 overflow-hidden rounded border border-panel-2">
        <img className="block h-auto w-full" src={`/campaign-maps/winters-crest/${floor.id}.jpg`} alt={`High Inn: ${floor.label}`}
          onError={() => setMissing((current) => ({ ...current, [floor.id]: true }))} />
        {floor.pins.map(([label, x, y], i) => <button key={label} type="button"
          className="absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-gold bg-ink font-bold text-gold aria-pressed:bg-gold aria-pressed:text-ink"
          style={{ left: `${x}%`, top: `${y}%` }} aria-label={`Map pin ${i + 1}: ${label}`} aria-pressed={selected === i}
          onClick={() => setSelected(i)}>{i + 1}</button>)}
      </div>}
    <div className="flex flex-wrap gap-2" role="group" aria-label="Map locations">
      {floor.pins.map(([label], i) => <button key={label} type="button" className="dm-control"
        aria-pressed={selected === i} onClick={() => setSelected(i)}>{i + 1}. {label}</button>)}
    </div>
    <p role="status"><strong>{pin}</strong> · {description}</p>
    {destination && <div><button type="button" className="dm-control" onClick={() => showFloor(destination)}>
      Go to {floors.find(({ id }) => id === destination).label}
    </button></div>}
    {floor.id !== 'basement' && <p className="text-sm text-muted">Pin positions are suggested staging points.</p>}
  </section>
}

export function WinterClock({ value = clockInitial, rescued, onChange, onLastStand, onDawn }) {
  const { minutes, ultimatum, hostage } = value
  const deadlines = [
    ['ultimatum', 'The King’s ultimatum', 60, ultimatum, false],
    ['hostage', 'Soft Hands’s deadline', 10, hostage, rescued],
  ]
  return <section className="grid gap-3 rounded-lg border border-panel-2 bg-panel p-4" aria-label="Siege clock">
    <h3 className="text-xl text-gold">Siege clock</h3>
    <p role="status"><strong>{minutes} minutes elapsed</strong> in the story. Advance only when time passes at the table.</p>
    <div role="group" aria-label="Advance time" className="flex flex-wrap gap-2">
      {[1, 5, 10].map((step) => <button type="button" key={step} className="dm-control"
        onClick={() => onChange({ ...value, minutes: minutes + step })}>+{step} min</button>)}
    </div>
    {deadlines.map(([id, title, duration, started, resolved]) => <section key={id} className="grid gap-1 border-t border-panel-2 pt-2">
      <h4 className="font-semibold">{title}</h4>
      {resolved ? <p>Rescue recorded.</p> : started === null ?
        <div><button className="dm-control" type="button" onClick={() => onChange({ ...value, [id]: minutes })}>Start {duration}-minute countdown</button></div> :
        started + duration > minutes ? <p>{started + duration - minutes} minutes left.</p> :
        <p>Time is up. {id === 'ultimatum' ? 'Decide when the King begins his assault.' : 'Resolve whether Soft Hands survives based on what the party did.'}</p>}
    </section>)}
    <div className="flex flex-wrap gap-2">
      <button className="dm-control" type="button" onClick={onLastStand}>Open the last stand</button>
      <button className="dm-control" type="button" onClick={onDawn}>Resolve at dawn</button>
    </div>
  </section>
}

import { useEffect, useId, useRef } from 'react'
import DMActionReference from '../components/DMActionReference.jsx'
import { CombatTracker, DiceTray } from './TableTools.jsx'
import PartyPanel from './PartyPanel.jsx'
import './session-workspace.css'

export default function SessionWorkspace({
  title, sceneTitle, tool, onTool, party, onHeroUpdate, combat, onCombat, notes, onNotes, locations, map, board, people, siege, children,
}) {
  const id = useId()
  const heading = useRef(null)
  const previous = useRef({ tool, sceneTitle })
  useEffect(() => {
    if (previous.current.tool !== tool || previous.current.sceneTitle !== sceneTitle) {
      if (tool === 'scene') heading.current?.focus()
      else document.getElementById(`${id}-${tool}`)?.focus()
    }
    previous.current = { tool, sceneTitle }
  }, [id, tool, sceneTitle])
  const tools = [
    ['scene', 'Scene'], ['locations', 'Locations'], ...(map ? [['map', 'Map']] : []),
    ...(siege ? [['siege', 'Siege']] : []),
    ...(people ? [['people', 'People']] : []),
    ['party', 'Party'],
    ['combat', `${board ? 'Board & combat' : 'Combat'}${combat ? ` · R${combat.round}` : ''}`], ['dice', 'Dice'], ['rules', 'Rules'], ['notes', 'Notes'],
  ]
  const otherPanels = {
    locations,
    map,
    people,
    siege,
    party: <PartyPanel party={party} onHeroUpdate={onHeroUpdate} />,
    // One screen for a fight: the board on top, turn order and hit points under it.
    combat: <div className="grid gap-3">{board}<CombatTracker combat={combat} onCombat={onCombat} party={party} /></div>,
    dice: <DiceTray />,
    rules: <DMActionReference embedded />,
    notes: <label className="grid gap-2">Session notes
      <textarea className="sr-input w-full" aria-label="Session notes" rows={8}
        value={notes} onChange={(event) => onNotes(event.target.value)} />
    </label>,
  }
  return <section className="dm-live" aria-label="Live session">
    <header className="dm-live-heading">
      <p>{title}</p>
      <h2 ref={heading} tabIndex={-1}>{sceneTitle}</h2>
      <p className="text-sm text-muted">{party.map((hero) => `${hero.name} · Lv. ${hero.level}`).join(' / ')}</p>
    </header>
    <div className="dm-tool-strip" role="group" aria-label="Session tools">
      {tools.map(([key, label]) => <button key={key} type="button" className="dm-control"
        aria-pressed={tool === key} aria-controls={`${id}-${key}`} onClick={() => onTool(key)}>
        {label}
      </button>)}
    </div>
    <div className="dm-live-columns" data-tool={tool} data-board={board ? '' : undefined}>
      <div id={`${id}-scene`} className="dm-live-scene">{children}</div>
      <aside className="dm-live-tools" aria-label="Open session tool" hidden={tool === 'scene'}>
        <button type="button" className="dm-control dm-back-scene" onClick={() => onTool('scene')}>← Back to scene</button>
        {tools.filter(([key]) => key !== 'scene' && key !== 'dice').map(([key]) =>
          <div id={`${id}-${key}`} tabIndex={-1} className="dm-tool-pane" key={key} hidden={tool !== key}>{otherPanels[key]}</div>)}
        <div id={`${id}-dice`} tabIndex={-1} className="dm-tool-pane" hidden={tool !== 'dice'}>{otherPanels.dice}</div>
      </aside>
    </div>
  </section>
}

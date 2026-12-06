import { cloneElement, useEffect, useId, useRef } from 'react'
import DMActionReference from '../components/DMActionReference.jsx'
import { DiceTray } from './TableTools.jsx'
import CombatTracker from './CombatTracker.jsx'
import PartyPanel from './PartyPanel.jsx'
import RoomPanel from './RoomPanel.jsx'
import useTableRoom from './useTableRoom.js'
import { updatePartyState } from './party.js'
import './session-workspace.css'

export default function SessionWorkspace({
  runId, roomId, onRoom, onRoomLink, title, sceneTitle, tool, onTool, party, onHeroUpdate, onPartySync, combat, onCombat, notes, onNotes, locations, map, world, board, people, siege, children, campaignId, sharing, sessionActions,
}) {
  const id = useId()
  const heading = useRef(null)
  const previous = useRef({ tool, sceneTitle })
  const shared = useTableRoom({ roomId, runId, onSync: onPartySync })
  // Tells the live link above whether the table is playing this session, so it never publishes to one that moved on.
  useEffect(() => { onRoomLink?.(shared.link) }, [onRoomLink, shared.link])

  function syncVitals(changes) {
    if (!shared.rows.length) return
    const next = updatePartyState({ party, combat }, changes).party
    for (const before of party) {
      const after = next.find(({ id: heroId }) => heroId === before.id)
      if (!after) continue
      const hp = after.hp !== before.hp
      const max = after.maxHp !== before.maxHp
      const ac = after.ac !== before.ac
      const conditions = JSON.stringify(after.conditions ?? []) !== JSON.stringify(before.conditions ?? [])
      if (hp || max || ac || conditions) {
        shared.changeHero(before.id, (sheet) => {
          if ((hp && sheet.hp.current !== before.hp) || (max && sheet.hp.max !== before.maxHp) ||
              (ac && sheet.ac !== before.ac) || (conditions && JSON.stringify(sheet.conditions ?? []) !== JSON.stringify(before.conditions ?? []))) {
            throw new Error(`${before.name}’s shared sheet changed. Check the latest stats before applying the result again.`)
          }
          return { ...sheet,
            hp: { ...sheet.hp, ...(hp && { current: after.hp }), ...(max && { max: after.maxHp }) },
            ...(ac && { ac: after.ac }), ...(conditions && { conditions: after.conditions }) }
        })
      }
    }
  }
  useEffect(() => {
    if (previous.current.tool !== tool || previous.current.sceneTitle !== sceneTitle) {
      if (tool === 'scene') heading.current?.focus()
      else document.getElementById(`${id}-${tool}`)?.focus()
    }
    previous.current = { tool, sceneTitle }
  }, [id, tool, sceneTitle])
  const tools = [
    ['scene', 'Scene'], ['locations', 'Locations'], ...(map || (combat && board) ? [['map', 'Map']] : []),
    ...(world ? [['world', 'World map']] : []),
    ...(siege ? [['siege', 'Siege']] : []),
    ...(people ? [['people', 'People']] : []),
    ['party', 'Party'],
    ['combat', `${board ? 'Board & combat' : 'Combat'}${combat ? ` · R${combat.round}` : ''}`], ['dice', 'Dice'], ['rules', 'Rules'], ['notes', 'Notes'],
  ]
  const otherPanels = {
    locations, world,
    map: combat && board ? <div className="grid gap-3"><h3 className="text-lg text-gold">Live battle board</h3>{board}
      {map && <details><summary className="dm-control cursor-pointer">Adventure map and routes</summary>{map}</details>}
      <button type="button" className="dm-control justify-self-start" onClick={() => onTool('combat')}>Open combat tracker</button>
    </div> : map,
    people,
    siege,
    party: <div className="grid gap-4">
      <RoomPanel roomId={roomId} runId={runId} title={title} party={party} onRoom={onRoom} shared={shared} />
      <PartyPanel party={party} shared={shared} roomId={roomId} onHeroUpdate={(heroUpdate) => {
        syncVitals({ heroUpdate })
        onHeroUpdate(heroUpdate)
      }} />
    </div>,
    // One screen for a fight: the board on top, turn order and hit points under it.
    combat: <CombatTracker key={combat?.combatants[0]?.id ?? 'setup'} board={board} combat={combat} onCombat={(next) => {
      syncVitals({ combat: next })
      onCombat(next)
    }} party={party} campaignId={campaignId} />,
    dice: <DiceTray />,
    rules: <DMActionReference embedded />,
    notes: <label className="grid gap-2">Session notes
      <textarea className="sr-input w-full" aria-label="Session notes" rows={8}
        value={notes} onChange={(event) => onNotes(event.target.value)} />
    </label>,
  }
  return <section className="dm-live" aria-label="Live session" data-fighting={tool === 'combat' && combat ? '' : undefined}>
    <header className="dm-live-heading">
      <div>
        <p className="text-sm text-gold">{title}</p>
        <h2 ref={heading} tabIndex={-1}>{sceneTitle}</h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {sessionActions}
        <button type="button" className="dm-control" aria-controls={`${id}-party`}
          aria-expanded={tool === 'party'} onClick={() => onTool('party')}>Invite players</button>
      </div>
    </header>
    {roomId && shared.error && <p role="alert">{shared.error}</p>}
    <div className="dm-session-bar">
      <div className="dm-tool-strip" role="group" aria-label="Session tools">
        {tools.map(([key, label]) => <button key={key} type="button" className="dm-control"
          aria-pressed={tool === key} aria-controls={`${id}-${key}`} onClick={() => onTool(key)}>
          {label}
        </button>)}
      </div>
      {sharing && cloneElement(sharing, { roomView: shared.link === 'live' ? shared.room?.view : null, preferBoard: Boolean(combat && ['map', 'combat'].includes(tool)) })}
    </div>
    <div className="dm-live-columns" data-tool={tool} data-active-fight={combat ? '' : undefined}>
      <div id={`${id}-scene`} className="dm-live-scene" hidden={['party', 'map', 'world', 'combat'].includes(tool) && (tool !== 'combat' || Boolean(combat))}>{children}</div>
      <aside className="dm-live-tools" aria-label="Open session tool" hidden={tool === 'scene'}>
        <button type="button" className="dm-control dm-back-scene" onClick={() => onTool('scene')}>← Back to scene</button>
        {tools.filter(([key]) => key !== 'scene' && key !== 'dice').map(([key]) =>
          <div id={`${id}-${key}`} tabIndex={-1} className="dm-tool-pane" key={key} hidden={tool !== key}>{otherPanels[key]}</div>)}
        <div id={`${id}-dice`} tabIndex={-1} className="dm-tool-pane" hidden={tool !== 'dice'}>{otherPanels.dice}</div>
      </aside>
    </div>
  </section>
}

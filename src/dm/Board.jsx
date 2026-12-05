import { useRef, useState } from 'react'
import {
  MAX_COLUMNS, MIN_COLUMNS, addFight, addNpc, addParty, clearEnemies, moveToken, nudgeToken, placeMissingCombatants, removeToken, restoreBoard, setColumns,
} from './board.js'
import './board.css'

// A top-down picture with a square grid and tokens. With `onChange` it is the DM's board
// (drag tokens, or focus one and use the arrow keys); without it, it is the players' read-only view.
export default function Board({ url, title, saved, onChange, party = [], fights = [], npcs = [], combat, onTokenSelect, tokenState }) {
  const board = restoreBoard(saved)
  const frame = useRef(null)
  const gesture = useRef(null)
  const [aspect, setAspect] = useState(16 / 9)
  const [drag, setDrag] = useState(null)
  const [selected, setSelected] = useState(null)
  const [npcId, setNpcId] = useState('')
  const [missing, setMissing] = useState(false)
  const editable = Boolean(onChange)
  const rows = Math.max(1, Math.round(board.cols / aspect))
  const chosen = board.tokens.find((token) => token.id === selected)
  const availableNpcs = npcs.filter(({ id }) => !board.tokens.some((token) => token.id === `npc:${id}`))
  const npc = availableNpcs.find(({ id }) => id === npcId)
  const placed = editable && combat ? placeMissingCombatants(board, combat, party, aspect) : null

  const point = (event) => {
    const box = frame.current.getBoundingClientRect()
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }
  }
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

  return <section className="dm-board" aria-label={`Board: ${title}`}>
    {editable && <p className="text-sm text-muted" role="status">{chosen ? `${chosen.name} selected. Drag the token, click a square, or use the arrow keys.` : 'Drag any token, or select it and click a square to move it.'}</p>}
    {missing && <p className="text-sm text-muted">Using a blank grid because the board artwork is unavailable.</p>}
    <div className="dm-board-frame" data-blank={!url || missing || undefined} ref={frame} style={{ '--cols': board.cols, '--rows': rows }}
      onClick={editable && chosen ? (event) => { const at = point(event); onChange(moveToken(board, chosen.id, at.x, at.y, aspect)) } : undefined}>
      {url && !missing && <img src={url} alt={`Top-down view of ${title}`} draggable={false}
        onLoad={(event) => setAspect(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight)}
        onError={() => setMissing(true)} />}
      {board.grid && <div className="dm-board-grid" aria-hidden="true" />}
      {board.tokens.map((token) => {
        const at = drag?.id === token.id ? drag : token
        const style = { left: `${at.x * 100}%`, top: `${at.y * 100}%` }
        if (!editable) return <span key={token.id} className="dm-token" data-kind={token.kind} style={style} title={token.name}>{token.label}</span>
        return <button key={token.id} type="button" className="dm-token" data-kind={token.kind} data-combat={tokenState?.(token)} style={style}
          aria-label={`${token.name}. Drag, or use the arrow keys, to move.`} aria-pressed={selected === token.id} title={token.name}
          onClick={(event) => {
            event.stopPropagation()
            if (gesture.current?.moved) { gesture.current = null; return }
            setSelected(token.id); onTokenSelect?.(token)
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            setSelected(token.id)
            gesture.current = { id: token.id, x: event.clientX, y: event.clientY, moved: false }
          }}
          onPointerMove={(event) => {
            const start = gesture.current
            if (start?.id !== token.id || !event.currentTarget.hasPointerCapture(event.pointerId)) return
            if (!start.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 4) return
            start.moved = true
            setDrag({ id: token.id, ...point(event) })
          }}
          onPointerUp={(event) => {
            if (gesture.current?.id === token.id && gesture.current.moved) {
              const at = point(event)
              onChange(moveToken(board, token.id, at.x, at.y, aspect))
            }
            setDrag(null)
          }}
          onPointerCancel={() => { gesture.current = null; setDrag(null) }}
          onKeyDown={(event) => {
            gesture.current = null
            if (keys[event.key]) {
              event.preventDefault()
              onChange(nudgeToken(board, token.id, ...keys[event.key], aspect))
            } else if (event.key === 'Delete' || event.key === 'Backspace') {
              event.preventDefault()
              onChange(removeToken(board, token.id))
            }
          }}>{token.label}</button>
      })}
    </div>
    {editable && <div className="dm-board-tools">
      <button type="button" className="dm-control" onClick={() => onChange(addParty(board, party, aspect))}>Place the party</button>
      {placed && placed.tokens.length > board.tokens.length && <button type="button" className="dm-control" onClick={() => onChange(placed)}>Place missing combatants</button>}
      {fights.map((fight) => <button key={fight.name} type="button" className="dm-control"
        onClick={() => onChange(addFight(board, fight, aspect))}>Place: {fight.name}</button>)}
      {availableNpcs.length > 0 && <div className="flex flex-wrap gap-2">
        <select className="sr-input" aria-label="Scene NPC" value={npcId} onChange={(event) => setNpcId(event.target.value)}>
          <option value="">Choose a scene NPC</option>{availableNpcs.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
        </select>
        <button type="button" className="dm-control" disabled={!npc} onClick={() => { onChange(addNpc(board, npc, aspect)); setSelected(`npc:${npc.id}`); setNpcId('') }}>Place NPC</button>
      </div>}
      <button type="button" className="dm-control" disabled={!chosen} onClick={() => {
        onChange(removeToken(board, selected))
        setSelected(null)
      }}>{chosen ? `Remove ${chosen.name}` : 'Remove selected'}</button>
      <button type="button" className="dm-control" disabled={!board.tokens.some((token) => token.kind === 'enemy')}
        onClick={() => onChange(clearEnemies(board))}>Clear enemies</button>
      <button type="button" className="dm-control" aria-pressed={board.grid} onClick={() => onChange({ ...board, grid: !board.grid })}>Grid</button>
      <span className="dm-board-size" role="group" aria-label="Square size">
        <button type="button" className="dm-control" aria-label="Bigger squares" disabled={board.cols <= MIN_COLUMNS}
          onClick={() => onChange(setColumns(board, board.cols - 2))}>Squares +</button>
        <button type="button" className="dm-control" aria-label="Smaller squares" disabled={board.cols >= MAX_COLUMNS}
          onClick={() => onChange(setColumns(board, board.cols + 2))}>Squares −</button>
      </span>
    </div>}
    {editable && board.tokens.length > 0 && <ul className="dm-board-key">
      {board.tokens.map((token) => <li key={token.id}><span className="dm-token dm-token-key" data-kind={token.kind}>{token.label}</span> {token.name}</li>)}
    </ul>}
  </section>
}

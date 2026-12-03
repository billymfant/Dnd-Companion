import { useRef, useState } from 'react'
import {
  MAX_COLUMNS, MIN_COLUMNS, addFight, addParty, clearEnemies, moveToken, nudgeToken, removeToken, restoreBoard, setColumns,
} from './board.js'
import './board.css'

// A top-down picture with a square grid and tokens. With `onChange` it is the DM's board
// (drag tokens, or focus one and use the arrow keys); without it, it is the players' read-only view.
export default function Board({ url, title, saved, onChange, party = [], fights = [] }) {
  const board = restoreBoard(saved)
  const frame = useRef(null)
  const [aspect, setAspect] = useState(16 / 9)
  const [drag, setDrag] = useState(null)
  const [selected, setSelected] = useState(null)
  const [missing, setMissing] = useState(false)
  const editable = Boolean(onChange)
  const rows = Math.max(1, Math.round(board.cols / aspect))
  const chosen = board.tokens.find((token) => token.id === selected)

  const point = (event) => {
    const box = frame.current.getBoundingClientRect()
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }
  }
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

  if (missing) return <p role="status">The board picture for {title} is not on this computer.</p>
  return <section className="dm-board" aria-label={`Board: ${title}`}>
    <div className="dm-board-frame" ref={frame} style={{ '--cols': board.cols, '--rows': rows }}>
      <img src={url} alt={`Top-down view of ${title}`} draggable={false}
        onLoad={(event) => setAspect(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight)}
        onError={() => setMissing(true)} />
      {board.grid && <div className="dm-board-grid" aria-hidden="true" />}
      {board.tokens.map((token) => {
        const at = drag?.id === token.id ? drag : token
        const style = { left: `${at.x * 100}%`, top: `${at.y * 100}%` }
        if (!editable) return <span key={token.id} className="dm-token" data-kind={token.kind} style={style} title={token.name}>{token.label}</span>
        return <button key={token.id} type="button" className="dm-token" data-kind={token.kind} style={style}
          aria-label={`${token.name}. Drag, or use the arrow keys, to move.`} aria-pressed={selected === token.id} title={token.name}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            setSelected(token.id)
            setDrag({ id: token.id, ...point(event) })
          }}
          onPointerMove={(event) => drag?.id === token.id && setDrag({ id: token.id, ...point(event) })}
          onPointerUp={() => {
            if (drag?.id === token.id) onChange(moveToken(board, token.id, drag.x, drag.y, aspect))
            setDrag(null)
          }}
          onPointerCancel={() => setDrag(null)}
          onKeyDown={(event) => {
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
      {fights.map((fight) => <button key={fight.name} type="button" className="dm-control"
        onClick={() => onChange(addFight(board, fight, aspect))}>Place: {fight.name}</button>)}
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

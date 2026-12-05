// Battle boards: a top-down picture of a location with a square grid and movable tokens.
// All positions are fractions of the picture (0–1), so they survive any screen size.
// Pure functions only; the UI is in Board.jsx and the state is saved with the session.

export const DEFAULT_COLUMNS = 24
export const MIN_COLUMNS = 8
export const MAX_COLUMNS = 48

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export function emptyBoard() {
  return { cols: DEFAULT_COLUMNS, grid: true, tokens: [] }
}

// Accepts whatever was saved and returns a board that is safe to draw.
export function restoreBoard(saved) {
  const cols = Number.isInteger(saved?.cols) ? clamp(saved.cols, MIN_COLUMNS, MAX_COLUMNS) : DEFAULT_COLUMNS
  const tokens = Array.isArray(saved?.tokens) ? saved.tokens.filter((token) =>
    token && typeof token.id === 'string' && typeof token.name === 'string' && typeof token.label === 'string' &&
      (token.kind === 'hero' || token.kind === 'enemy' || token.kind === 'npc') && Number.isFinite(token.x) && Number.isFinite(token.y))
    .map((token) => ({ ...token, x: clamp(token.x, 0, 1), y: clamp(token.y, 0, 1) })) : []
  return { cols, grid: saved?.grid !== false, tokens }
}

// Centre of the square that contains the point. `aspect` is picture width / height.
export function snap(x, y, cols, aspect) {
  const rows = Math.max(1, Math.round(cols / aspect))
  const col = clamp(Math.floor(x * cols), 0, cols - 1)
  const row = clamp(Math.floor(y * rows), 0, rows - 1)
  return { x: (col + 0.5) / cols, y: (row + 0.5) / rows }
}

export function moveToken(board, id, x, y, aspect) {
  const spot = snap(x, y, board.cols, aspect)
  return { ...board, tokens: board.tokens.map((token) => token.id === id ? { ...token, ...spot } : token) }
}

// One square in a direction, for keyboard users.
export function nudgeToken(board, id, dx, dy, aspect) {
  const token = board.tokens.find((entry) => entry.id === id)
  if (!token) return board
  const rows = Math.max(1, Math.round(board.cols / aspect))
  return moveToken(board, id, token.x + dx / board.cols, token.y + dy / rows, aspect)
}

export function removeToken(board, id) {
  return { ...board, tokens: board.tokens.filter((token) => token.id !== id) }
}

const initials = (name) => name.trim().split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase() || '?'

// First free squares in a column, starting from the middle row and working outwards, so new
// tokens land inside the room rather than on its walls and never stack on each other.
function freeSpots(board, column, count, aspect) {
  const rows = Math.max(1, Math.round(board.cols / aspect))
  const taken = new Set(board.tokens.map((token) => `${Math.floor(token.x * board.cols)}:${Math.floor(token.y * rows)}`))
  const spots = []
  for (let col = column; spots.length < count && col >= 0 && col < board.cols; col += column < board.cols / 2 ? 1 : -1) {
    const middle = Math.floor(rows / 2)
    const span = Math.max(1, Math.floor(rows * 0.3))
    for (let step = 0; step <= span * 2 && spots.length < count; step += 1) {
      const row = middle + (step % 2 ? (step + 1) / 2 : -step / 2)
      if (row < 0 || row >= rows || Math.abs(row - middle) > span) continue
      if (!taken.has(`${col}:${row}`)) spots.push({ x: (col + 0.5) / board.cols, y: (row + 0.5) / rows })
    }
  }
  return spots
}

// Puts every party member that is not on the board yet along the left edge.
export function addParty(board, party, aspect) {
  const missing = party.filter((hero) => !board.tokens.some((token) => token.id === `hero:${hero.id}`))
  const spots = freeSpots(board, Math.round(board.cols * 0.14), missing.length, aspect)
  return { ...board, tokens: [...board.tokens, ...missing.slice(0, spots.length).map((hero, i) =>
    ({ id: `hero:${hero.id}`, kind: 'hero', name: hero.name, label: initials(hero.name), ...spots[i] }))] }
}

export function addNpc(board, npc, aspect) {
  if (!npc?.id || board.tokens.some((token) => token.id === `npc:${npc.id}`)) return board
  const [spot] = freeSpots(board, Math.round(board.cols * 0.3), 1, aspect)
  if (!spot) return board
  const token = { id: `npc:${npc.id}`, kind: 'npc', name: npc.name, label: initials(npc.name), ...spot }
  return { ...board, tokens: [...board.tokens, token] }
}

// Adds the enemies of one fight (as listed in the scene) along the right edge, numbered G1, G2…
export function addFight(board, fight, aspect) {
  const wanted = fight.roster.flatMap((enemy) => Array.from({ length: enemy.count }, (_, i) => ({
    name: enemy.count > 1 ? `${enemy.name} ${i + 1}` : enemy.name,
    label: `${initials(enemy.name)[0]}${enemy.count > 1 ? i + 1 : ''}`,
  }))).slice(0, 40)
  const spots = freeSpots(board, Math.round(board.cols * 0.84), wanted.length, aspect)
  const stamp = board.tokens.length
  return { ...board, tokens: [...board.tokens, ...wanted.slice(0, spots.length).map((enemy, i) =>
    ({ id: `enemy:${fight.name}:${stamp + i}`, kind: 'enemy', ...enemy, ...spots[i] }))] }
}

// Everything a fight needs on the board: the party, and that fight's enemies if they are not there yet.
export function setUpFight(board, party, fight, aspect = 16 / 9) {
  const withParty = addParty(restoreBoard(board), party, aspect)
  if (!fight?.roster?.length || withParty.tokens.some((token) => token.id.startsWith(`enemy:${fight.name}:`))) return withParty
  return addFight(withParty, fight, aspect)
}

export const combatBoardFight = (combat) => ({ name: combat.name,
  roster: combat.combatants.filter(({ kind }) => kind !== 'player').map(({ name }) => ({ name, count: 1 })) })

export function placeMissingCombatants(board, combat, party, aspect) {
  let next = addParty(board, party.filter((hero) => combat.combatants.some(({ partyId }) => partyId === hero.id)), aspect)
  const claimed = new Set()
  for (const entry of combat.combatants) {
    if (entry.kind === 'player' && next.tokens.some(({ id }) => id === `hero:${entry.partyId}`)) continue
    const kind = entry.kind === 'player' ? 'hero' : entry.kind === 'ally' ? 'npc' : 'enemy'
    const existing = next.tokens.find((token) => !claimed.has(token.id) && (token.combatantId === entry.id ||
      (!token.combatantId && token.kind === kind && token.name === entry.name && (kind !== 'enemy' || token.id.startsWith(`enemy:${combat.name}:`)))))
    if (existing) { claimed.add(existing.id); continue }
    const [spot] = freeSpots(next, Math.round(next.cols * (kind === 'enemy' ? 0.84 : 0.3)), 1, aspect)
    if (spot) next = { ...next, tokens: [...next.tokens, { id: `combat:${entry.id}`, combatantId: entry.id, kind, name: entry.name, label: initials(entry.name), ...spot }] }
  }
  return next
}

export function clearEnemies(board) {
  return { ...board, tokens: board.tokens.filter((token) => token.kind !== 'enemy') }
}

export function setColumns(board, cols) {
  return { ...board, cols: clamp(Math.round(cols), MIN_COLUMNS, MAX_COLUMNS) }
}

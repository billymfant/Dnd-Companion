// Renders the new board and players' screen without a browser or a running server.
import { createServer } from 'vite'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', plugins: [] })
let failed = 0
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'OK ' : 'BAD', name, extra) }
try {
  const { default: Board } = await vite.ssrLoadModule('/src/dm/Board.jsx')
  const { addFight, addParty, emptyBoard } = await vite.ssrLoadModule('/src/dm/board.js')
  const { localCampaigns } = await vite.ssrLoadModule('/src/data/local-campaigns.js')
  const { startImportedRun, updateImportedRun } = await vite.ssrLoadModule('/src/dm/runs.js')
  const { default: ImportedRun } = await vite.ssrLoadModule('/src/dm/ImportedRun.jsx')
  const { default: PlayerTable } = await vite.ssrLoadModule('/src/pages/PlayerTable.jsx')
  const pkg = localCampaigns.find(({ id }) => id === 'delian-tomb')
  const party = [{ id: 'a', name: 'Ana', level: 1 }, { id: 'b', name: 'Bo', level: 1 }]
  const scene = pkg.scenes.find(({ id }) => id === 'prayer')
  const saved = addFight(addParty(emptyBoard(), party, 16 / 9), scene.encounters[0], 16 / 9)

  const dm = renderToStaticMarkup(h(Board, { url: '/x.jpg', title: scene.title, saved, onChange() {}, party, fights: scene.encounters }))
  check('DM board draws 9 tokens as buttons', (dm.match(/<button[^>]*class="dm-token"/g) ?? []).length === 9)
  check('DM board has controls', ['Place the party', 'Place: The ritual', 'Clear enemies', 'Grid'].every((text) => dm.includes(text)))
  const players = renderToStaticMarkup(h(Board, { url: '/x.jpg', title: scene.title, saved }))
  check('players’ board is read-only', !players.includes('<button') && (players.match(/<span[^>]*class="dm-token"/g) ?? []).length === 9)

  const run = updateImportedRun(startImportedRun(pkg, party), { sceneId: 'prayer', boards: { prayer: saved }, shown: { sceneId: 'prayer', board: true } }, pkg)
  check('session keeps board and shown state', run.boards.prayer.tokens.length === 9 && run.shown.board === true)
  const live = renderToStaticMarkup(h(MemoryRouter, null, h(ImportedRun, { run, localPackage: pkg, onChange() {} })))
  check('session screen renders the scene', live.includes('The Prayer Room') && live.includes('Read aloud'))

  globalThis.localStorage = { getItem: () => JSON.stringify([run]) }
  const table = (id) => renderToStaticMarkup(h(MemoryRouter, { initialEntries: [`/table/${id}`] },
    h(Routes, null, h(Route, { path: '/table/:runId', element: h(PlayerTable) }))))
  const shown = table(run.id)
  check('players’ screen shows the chosen scene, not DM notes', shown.includes('The Prayer Room') && !shown.includes(scene.dm_notes.slice(0, 30)))
  check('players’ screen waits when the session is unknown', table('nope').includes('Waiting for the game'))
} catch (error) {
  failed++
  console.error(error)
} finally {
  await vite.close()
}
process.exit(failed ? 1 : 0)

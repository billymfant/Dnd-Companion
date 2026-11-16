// Test-only service. This provider is never reachable through production configuration.
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FileStore } from '../server/store.mjs'
import { createServer } from '../server/http.mjs'
import { proposal, TestProvider } from './fixtures.mjs'
const provider = new TestProvider(context => {
  if (context.kind === 'start') return proposal({ world: 'Brinewatch is a harbor town facing a spreading curse.', narration: 'At dawn, Captain Vale meets your party beside the old tide gate. A silver lantern flickers in her hands. “The road is changing,” she says. “Will you help us?”', quests: [{ title: 'The lantern road', status: 'active', description: 'Learn why the tide gate has gone silent.' }] })
  if (context.kind === 'action' && /climb/i.test(context.action)) return proposal({ narration: 'The wall is slick with sea mist. Test your footing before you climb.', check: { characterId: context.actorId, skill: 'athletics', dc: 12, reason: 'Climb the tide gate wall' } })
  if (context.kind === 'action' && /bandit/i.test(context.action)) return proposal({ narration: 'A bandit steps from the archway and draws a blade.', encounter: ['bandit'] })
  return proposal({ narration: 'Captain Vale nods as the lantern brightens. Beyond the gate, a narrow path leads toward a ruined tower. What do you do next?' })
})
const directory = await mkdtemp(join(tmpdir(), 'questbound-browser-'))
const store = new FileStore(directory)
const server = createServer({ store, provider, gameOptions: { die: sides => Math.min(sides, 12) } })
server.listen(Number(process.env.AI_BROWSER_PORT ?? 8790), '127.0.0.1', () => console.log(`Test-only AI fixture server on port ${server.address().port}`))
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, () => server.close(async () => { await rm(directory, { recursive: true, force: true }); process.exit(0) }))

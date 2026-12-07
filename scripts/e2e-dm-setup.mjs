// Runs against an isolated Vite server and a mocked account/table API.
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { IMPORTED_RUNS_KEY } from '../src/dm/runs.js'

const origin = 'http://127.0.0.1:5198'
const server = await createServer({
  configFile: false, envFile: false, logLevel: 'error', cacheDir: 'node_modules/.vite-dm-setup', plugins: [react(), tailwindcss()],
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(origin),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-key'),
  },
  server: { host: '127.0.0.1', port: 5198, strictPort: true },
})
await server.listen()
let browser

try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(5000)
  await page.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  await checkPortal(browser)
  await page.goto(`${origin}/dm-helper`)

  const campaign = page.getByLabel('Campaign', { exact: true })
  await campaign.selectOption('winters-crest')
  assert.match(await page.getByRole('region', { name: '1. Choose a campaign' }).innerText(), /Level 5.*3–5 characters/s)
  await page.getByRole('button', { name: /Choose.*premade/i }).click()
  assert.equal(await page.getByLabel('Premade roster').inputValue(), 'winter')
  await page.getByRole('button', { name: /^Add .+ to the party$/ }).first().click()
  const party = page.getByRole('region', { name: '2. Make a party' })
  await party.getByRole('button', { name: /^Remove / }).waitFor()

  await campaign.selectOption('temple-of-the-dragonknights')
  assert.equal(await page.getByLabel('Premade roster').inputValue(), 'starter')
  assert.equal(await party.getByRole('button', { name: /^Remove / }).count(), 1)
  assert.equal(await page.getByRole('button', { name: 'Start session' }).isDisabled(), true)
  await campaign.selectOption('winters-crest')
  await page.getByRole('button', { name: 'Start session' }).click()
  const sessionUrl = page.url()
  assert.match(sessionUrl, /\?run=/)

  const invite = page.getByRole('button', { name: 'Invite players', exact: true })
  await invite.click()
  assert.equal(await invite.getAttribute('aria-expanded'), 'true')
  assert.equal(new URL(page.url()).searchParams.get('run'), new URL(sessionUrl).searchParams.get('run'))
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  console.log('PASS: campaign recommendations, premade roster, party preservation, session launch and invite shortcut')
  await checkUnillustratedMap(browser)
  await checkConnectedWorld(browser)
  await checkInvites(browser)
} finally {
  await browser?.close()
  await server.close()
}

async function checkPortal(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(7500)
  const errors = []
  const mediaRequests = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (request.resourceType() === 'media') mediaRequests.push(new URL(request.url()).pathname)
  })
  await page.context().route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  await page.goto(`${origin}/menu`)
  const gate = page.locator('.sr-portal-image img')
  await gate.waitFor()
  assert.equal(await gate.evaluate((img) => img.decode().then(() => img.naturalWidth)), 1000)
  const motion = page.getByRole('button', { name: 'Pause portal motion' })
  await motion.click()
  assert.equal(await page.locator('.sr-portal-energy').evaluate((node) => getComputedStyle(node).animationPlayState), 'paused')
  await page.getByRole('button', { name: 'Play portal motion' }).click()
  const arch = page.locator('.sr-portal-image')
  const archBefore = await arch.boundingBox()
  const runGame = page.getByRole('link', { name: 'Run a game', exact: true })
  await page.evaluate(() => {
    window.portalFinalFade = false
    const observer = new MutationObserver((records) => {
      if (records.some(({ target }) => target.matches('.sr-portal-release[data-finishing]'))) {
        window.portalFinalFade = true
        observer.disconnect()
      }
    })
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-finishing'], subtree: true })
  })
  await runGame.click()
  const release = page.locator('.sr-portal-release')
  await release.waitFor()
  assert.deepEqual(await arch.boundingBox(), archBefore)
  await page.waitForFunction(() => document.querySelector('.sr-portal-video')?.currentTime > .3)
  const effect = page.locator('.sr-portal-video')
  const media = await effect.evaluate(({ videoWidth, videoHeight, duration, muted, currentSrc }) => ({ videoWidth, videoHeight, duration, muted, currentSrc }))
  assert.equal(media.videoWidth * 9, media.videoHeight * 16)
  assert.match(media.currentSrc, /portal-release-landscape\.mp4/)
  assert.ok(media.duration > 2 && media.duration <= 3.1)
  assert.equal(media.muted, true)
  assert.deepEqual(await arch.boundingBox(), archBefore)
  assert.equal(await page.locator('.sr-portal-visual').evaluate((node) => getComputedStyle(node).opacity), '1')
  assert.equal(await effect.evaluate((node) => getComputedStyle(node).mixBlendMode), 'screen')
  const effectBounds = await effect.boundingBox()
  assert.ok(Math.abs((effectBounds.x + effectBounds.width / 2) - (archBefore.x + archBefore.width / 2)) < 1)
  assert.ok(mediaRequests.length && mediaRequests.every((url) => url.endsWith('/portal-release-landscape.mp4')))
  await page.waitForURL('**/dm-helper')
  assert.equal(await page.evaluate(() => window.portalFinalFade), true)
  await page.waitForFunction(() => document.activeElement?.textContent === 'Run a game')
  const start = page.getByRole('button', { name: 'Start session', exact: true })
  assert.equal(await start.isDisabled(), true)
  assert.equal(await start.evaluate((node) => getComputedStyle(node).cursor), 'default')
  await page.goBack()
  assert.equal(await runGame.count(), 1)

  await page.setViewportSize({ width: 390, height: 844 })
  mediaRequests.length = 0
  await runGame.click()
  await page.waitForFunction(() => document.querySelector('.sr-portal-video')?.currentTime > .3)
  assert.ok(mediaRequests.length && mediaRequests.every((url) => url.endsWith('/portal-release.mp4')))
  await page.waitForURL('**/dm-helper')
  await page.goBack()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  mediaRequests.length = 0
  await page.reload()
  assert.equal(await page.locator('.sr-portal-energy').evaluate((node) => getComputedStyle(node).animationName), 'none')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  await runGame.click()
  await page.waitForURL('**/dm-helper')
  assert.equal(await release.count(), 0)
  assert.deepEqual(mediaRequests, [])
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route((url) => url.pathname.endsWith('/portal-release.mp4') && !url.searchParams.has('import'), (route) => route.abort())
  await page.goto(`${origin}/menu`)
  await page.getByRole('link', { name: 'Run a game', exact: true }).click()
  await page.waitForURL('**/dm-helper')
  await page.goBack()
  await page.waitForURL('**/menu')
  assert.deepEqual(errors, [])
  await page.context().close()
  console.log('PASS: landscape and portrait portal playback, one video per layout, fade, media-error fallback, and reduced motion')
}

async function checkUnillustratedMap(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(7500)
  await page.context().route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  await page.goto(`${origin}/dm-helper`)
  await page.getByLabel('Campaign', { exact: true }).selectOption('clam-island')
  await page.getByRole('button', { name: 'Choose a premade' }).click()
  await page.getByRole('button', { name: 'Add Mira Ironvale to the party' }).click()
  await page.getByRole('button', { name: 'Start session' }).click()
  const tools = page.getByRole('group', { name: 'Session tools' })
  await tools.getByRole('button', { name: 'Combat', exact: true }).click()
  await page.getByRole('button', { name: 'Start an empty fight' }).click()
  const board = page.getByRole('region', { name: 'Board: Arrive in Silverpearl' })
  await board.locator('[data-blank="true"] .dm-board-grid').waitFor()
  const hero = board.getByRole('button', { name: /^Mira Ironvale\. Drag/ })
  await hero.press('ArrowDown')
  const tracker = page.getByRole('region', { name: 'Combat tracker' })
  await tracker.getByLabel('Add participant').fill('Harbor Crab')
  await tracker.getByRole('button', { name: 'Add', exact: true }).click()
  await tools.getByRole('button', { name: 'Map', exact: true }).click()
  await board.getByRole('button', { name: 'Place missing combatants' }).click()
  await board.getByLabel('Scene NPC').selectOption({ label: 'Bharad' })
  await board.getByRole('button', { name: 'Place NPC' }).click()
  const npc = board.getByRole('button', { name: /^Bharad\. Drag/ })
  const moved = new Map()
  const enemy = board.getByRole('button', { name: /^Harbor Crab\. Drag/ })
  for (const [name, token] of [['Mira Ironvale', hero], ['Bharad', npc], ['Harbor Crab', enemy]]) {
    const before = await token.getAttribute('style')
    await token.press('ArrowRight')
    const after = await token.getAttribute('style')
    assert.notEqual(after, before)
    moved.set(name, after)
  }
  await page.reload()
  await tools.getByRole('button', { name: 'Map', exact: true }).click()
  assert.equal(await hero.getAttribute('style'), moved.get('Mira Ironvale'))
  assert.equal(await npc.getAttribute('style'), moved.get('Bharad'))
  assert.equal(await enemy.getAttribute('style'), moved.get('Harbor Crab'))

  await tools.getByRole('button', { name: 'Scene', exact: true }).click()
  await page.getByRole('button', { name: 'Show board on this device' }).click()
  const [screen] = await Promise.all([
    page.waitForEvent('popup'), page.getByRole('link', { name: /Open same-device screen/ }).click(),
  ])
  const playerBoard = screen.getByRole('region', { name: 'Board: Arrive in Silverpearl' })
  await playerBoard.locator('[data-blank="true"] .dm-board-grid').waitFor()
  for (const [name, style] of moved) {
    assert.equal(await playerBoard.locator(`[title="${name}"]`).getAttribute('style'), style)
  }
  await page.context().close()
  console.log('PASS: unillustrated campaign map, hero, NPC and enemy movement, reload, and same-device sharing')
}

async function checkConnectedWorld(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await context.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  const dm = await context.newPage()
  const player = await context.newPage()
  const button = (name) => dm.getByRole('button', { name, exact: true })
  const scene = (name) => dm.getByRole('heading', { name, exact: true })
  try {
    await dm.goto(`${origin}/dm-helper`)
    await button('World map').click()
    await button('Set up your party').click()
    assert.equal(await dm.getByLabel('Campaign', { exact: true }).inputValue(), 'delian-tomb')
    await button('Choose a premade').click()
    await button('Add Mira Ironvale to the party').click()
    await button('Start session').click()
    await scene('A Rough Road').waitFor()
    const runUrl = dm.url()
    const runId = new URL(runUrl).searchParams.get('run')
    const saved = () => dm.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key)).find((run) => run.id === id),
      { key: IMPORTED_RUNS_KEY, id: runId })
    const { party } = await saved()
    await button('Notes').click()
    await dm.getByRole('textbox', { name: 'Session notes' }).fill('Peter returned safely.')
    await button('Locations').click()
    await button('Return to Mabbet Farm').click()
    await button('Show picture on this device').click()
    await player.goto(`${origin}/table/${runId}`)
    await player.getByRole('heading', { name: 'Return to Mabbet Farm' }).waitFor()
    await button('Finish the adventure').click()
    await button('Continue adventure').click()
    await dm.getByRole('button', { name: /^Valhingen Cemetery: open lead/ }).click()
    await button('Start Dues for the Dead').click()
    await scene(/The Doomguide.s Offer/).waitFor()
    assert.equal(dm.url(), runUrl)
    assert.deepEqual((await saved()).party, party)
    await player.getByRole('heading', { name: 'The adventure is about to begin' }).waitFor()
    await button('Show picture on this device').click()
    await player.getByRole('heading', { name: /The Doomguide.s Offer/ }).waitFor()
    await dm.reload()
    await button('World map').click()
    await button('Mabbet Farm: completed').click()
    await dm.getByText('Adventure record', { exact: true }).click()
    await dm.getByText('Peter returned safely.', { exact: true }).waitFor()
    assert.equal(await dm.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await button('Locations').click()
    await button('Report to the Doomguide').click()
    await button('Finish the adventure').click()
    await button('Continue adventure').click()
    await dm.getByRole('button', { name: /^Scholar.s Square: open lead/ }).click()
    await button('Start The Scroll Thief').click()
    await scene('A Job at the Cracked Crown').waitFor()
    assert.deepEqual((await saved()).worldHistory.map(({ campaignId }) => campaignId), ['delian-tomb', 'dues-for-the-dead'])
    assert.deepEqual((await saved()).party, party)
    console.log('PASS: connected adventures preserve the party, history and player screen through reloads')
  } finally { await context.close() }
}

async function checkInvites(browser) {
  const dm = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const player = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const id = '11111111-1111-4111-8111-111111111111'
  const token = '22222222-2222-4222-8222-222222222222'
  const playerId = '33333333-3333-4333-8333-333333333333'
  const dmId = '44444444-4444-4444-8444-444444444444'
  const room = { id, name: 'Test table', members: [], heroes: [], invite: { token }, playing: false, view: null }
  let holdSheetWrite
  let holdPublish

  for (const [page, accountId, name] of [[dm, dmId, 'Test DM'], [player, playerId, 'Test Player']]) {
    page.setDefaultTimeout(7500)
    await page.route('**/*', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.origin !== origin) return route.abort()
      const respond = (json) => route.fulfill({ json })
      if (url.pathname === '/auth/v1/token' || url.pathname === '/auth/v1/signup') {
        const user = { id: accountId, aud: 'authenticated', role: 'authenticated', email: 'test@example.test', user_metadata: { display_name: name } }
        if (url.pathname.endsWith('/signup') && accountId === dmId) return respond({ user })
        const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
        const claims = Buffer.from(JSON.stringify({ sub: accountId, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')
        return respond({ user, access_token: `${header}.${claims}.test`, refresh_token: 'test-refresh', expires_in: 3600, token_type: 'bearer' })
      }
      if (!url.pathname.startsWith('/rest/v1/rpc/')) return route.continue()
      const args = request.postDataJSON()
      switch (url.pathname.split('/').pop()) {
        case 'list_table_rooms': return respond([])
        case 'manage_live_table': return respond(null)
        case 'create_table_room':
          room.runId = args.p_run
          room.campaignTitle = args.p_title
          room.heroes = args.p_party.map(({ id, sheet }) => ({ id, heroId: id, name: sheet.identity.name,
            className: sheet.class, level: sheet.level, status: 'accepted', revision: 1, sheet }))
          return respond(id)
        case 'peek_table_room':
          assert.equal(args.p_token, token)
          return respond({ name: room.name })
        case 'join_table_room':
          assert.equal(args.p_token, token)
          room.members = [{ userId: playerId, name: args.p_name }]
          return respond(id)
        case 'read_table_room':
          return respond({ ...room, role: accountId === dmId ? 'dm' : 'player',
            heroes: room.heroes.map((hero) => ({ ...hero, mine: hero.holder === accountId })) })
        case 'manage_room_hero': {
          const hero = room.heroes.find(({ id }) => id === args.p_hero)
          hero.holder = playerId
          room.members[0].heroId = hero.id
          return respond(null)
        }
        case 'save_campaign_character': {
          const hero = room.heroes.find(({ id }) => id === args.p_id)
          if (holdSheetWrite) await holdSheetWrite
          if (args.p_revision !== hero.revision) return route.fulfill({ status: 409, json: { message: 'Your character changed. Reload its sheet and try again.' } })
          assert.equal(args.p_revision, hero.revision)
          hero.sheet = args.p_sheet
          return respond(++hero.revision)
        }
        case 'manage_table_room':
          if (args.p_action === 'start') room.playing = true
          if (args.p_action === 'publish') {
            if (holdPublish) await holdPublish
            room.view = args.p_arg
          }
          return respond(null)
        default: throw new Error(`Unexpected request: ${url.pathname}`)
      }
    })
  }

  await dm.goto(`${origin}/dm-helper`)
  await dm.getByLabel('Campaign', { exact: true }).selectOption({ label: 'Lost in the High Forest · Level 6 (built-in example)' })
  await dm.getByRole('button', { name: 'Choose a premade' }).click()
  await dm.getByRole('button', { name: 'Add Mira Ironvale to the party' }).click()
  await dm.getByText('Continue with this party', { exact: false }).click()
  await dm.getByRole('button', { name: 'Start session' }).click()
  const runId = new URL(dm.url()).searchParams.get('run')
  await dm.getByRole('button', { name: 'Invite players', exact: true }).click()
  await dm.getByRole('link', { name: 'Sign in to invite players' }).click()
  await dm.getByRole('button', { name: 'Create account', exact: true }).click()
  await dm.getByLabel('Your name').fill('Test DM')
  await enterAccount(dm, 'Create account')
  await dm.getByText('Check your email to confirm your account, then sign in here.').waitFor()
  // The confirmation destination opens without page history from the session.
  await dm.goto(`${origin}/account`)
  await enterAccount(dm, 'Sign in')
  await dm.getByRole('button', { name: 'Create a table room' }).click()
  const invite = await dm.getByLabel('Invite link', { exact: true }).inputValue()
  assert.equal(new URL(dm.url()).searchParams.get('run'), runId)
  assert.equal(await dm.evaluate((runId) => JSON.parse(localStorage.getItem('dm-helper:runs:v1:local')).some(({ id }) => id === runId), runId), false)

  await player.goto(invite)
  await player.getByRole('link', { name: 'Create an account' }).click()
  await player.getByLabel('Your name').fill('Test Player')
  await enterAccount(player, 'Create account')
  await player.getByRole('button', { name: 'Join table', exact: true }).click()
  await dm.getByText('1 joined · 0 ready with a hero').waitFor()
  await player.getByRole('button', { name: 'Choose Mira Ironvale' }).click()
  await player.getByRole('button', { name: 'Take damage' }).waitFor()
  await dm.getByText('1 joined · 1 ready with a hero').waitFor()
  await player.getByLabel('Amount', { exact: true }).fill('2')
  await player.getByRole('button', { name: 'Take damage' }).click()
  const dmHp = dm.getByLabel('Current HP for Mira Ironvale')
  await dm.locator('input[aria-label="Current HP for Mira Ironvale"][value="9"]').waitFor()
  assert.equal(await dmHp.inputValue(), '9')

  await dm.getByRole('button', { name: 'Start play' }).click()
  let releasePublish
  holdPublish = new Promise((resolve) => { releasePublish = resolve })
  const reveal = dm.getByRole('button', { name: 'Show to players', exact: true })
  try {
    await reveal.click()
    await dm.getByText('Updating player view…', { exact: true }).waitFor()
    assert.equal(await reveal.getAttribute('aria-busy'), 'true')
    assert.equal(await reveal.evaluate((node) => getComputedStyle(node).cursor), 'wait')
    assert.equal(await reveal.evaluate((node) => getComputedStyle(node, '::after').animationName), 'sr-operation-spin')
  } finally { releasePublish() }
  await player.getByRole('button', { name: 'Shared view', exact: true }).click()
  await player.getByRole('heading', { name: 'Outer Forest' }).waitFor()
  await player.reload()
  await player.getByRole('heading', { name: 'Outer Forest' }).waitFor()
  await player.getByRole('button', { name: 'My character', exact: true }).click()
  assert.equal(await player.getByLabel('Current HP', { exact: true }).inputValue(), '9')

  await dm.getByRole('group', { name: 'Session tools' }).getByRole('button', { name: 'Combat', exact: true }).click()
  await dm.getByRole('button', { name: 'Start an empty fight' }).click()
  const dmBoard = dm.getByRole('region', { name: 'Board: Outer Forest' })
  const dmToken = dmBoard.getByRole('button', { name: /^Mira Ironvale\. Drag/ })
  await dmToken.press('ArrowRight')
  const position = await dmToken.getAttribute('style')
  await player.getByRole('button', { name: 'Shared view', exact: true }).click()
  assert.equal(await player.getByRole('region', { name: 'Board: Outer Forest' }).count(), 0)
  await dm.getByRole('button', { name: 'Show board to players' }).click()
  const sharedBoard = player.getByRole('region', { name: 'Board: Outer Forest' })
  await sharedBoard.locator('[data-blank="true"] .dm-board-grid').waitFor()
  assert.equal(await sharedBoard.locator('[title="Mira Ironvale"]').getAttribute('style'), position)
  await player.getByRole('button', { name: 'My character', exact: true }).click()
  const tracker = dm.getByRole('region', { name: 'Combat tracker' })
  await tracker.getByLabel('Initiative for Mira Ironvale').fill('17')
  await tracker.getByRole('button', { name: 'Begin first turn' }).click()
  await tracker.getByLabel('Damage or healing', { exact: true }).fill('2')
  await tracker.getByRole('button', { name: 'Apply damage' }).click()
  const playerHp = player.getByLabel('Current HP', { exact: true })
  await playerHp.and(player.locator('input[value="7"]')).waitFor()
  await tracker.getByRole('button', { name: 'Undo last change' }).click()
  await playerHp.and(player.locator('input[value="9"]')).waitFor()

  // A queued undo must not overwrite the player’s newer HP if the earlier damage write conflicts.
  let releaseSheetWrite
  holdSheetWrite = new Promise((resolve) => { releaseSheetWrite = resolve })
  await tracker.getByLabel('Damage or healing', { exact: true }).fill('2')
  await tracker.getByRole('button', { name: 'Apply damage' }).click()
  await tracker.getByRole('button', { name: 'Undo last change' }).click()
  const [sharedHero] = room.heroes
  sharedHero.sheet.hp.current = 8
  sharedHero.revision += 1
  releaseSheetWrite()
  await playerHp.and(player.locator('input[value="8"]')).waitFor()
  await dm.getByRole('group', { name: 'Session tools' }).getByRole('button', { name: 'Party', exact: true }).click()
  await dm.locator('input[aria-label="Current HP for Mira Ironvale"][value="8"]').waitFor()
  assert.equal(sharedHero.sheet.hp.current, 8)

  await dm.goto(`${origin}/dm-helper?run=${runId}`)
  await dm.getByRole('heading', { name: 'Outer Forest' }).waitFor()

  // An old invite-management URL must not restore a guest copy after the DM deletes a session.
  await dm.evaluate(({ dmId }) => localStorage.removeItem(`dm-helper:runs:v1:${dmId}`), { dmId })
  await dm.goto(`${origin}/dm-helper?run=${runId}&invite=1`)
  await dm.getByRole('heading', { name: '1. Choose a campaign' }).waitFor()
  assert.equal(await dm.getByRole('button', { name: 'Invite players', exact: true }).count(), 0)
  console.log('PASS: two isolated accounts, DM sign-in return, invite and sign-up, hero sync, combat damage and undo, manual scene and blank board reveals')
}

async function enterAccount(page, action) {
  await page.getByLabel('Email address').fill('test@example.test')
  await page.getByLabel('Password', { exact: true }).fill('test-password')
  await page.locator('form').getByRole('button', { name: action }).click()
}

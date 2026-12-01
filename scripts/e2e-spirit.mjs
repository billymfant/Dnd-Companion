// Local UI integration. All Supabase traffic is intercepted; no real accounts,
// database mutations or AI charges. Run with the Vite server on port 5173.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { QUESTIONS } from '../src/realm/model.js'

const base = process.env.SPIRIT_TEST_URL || 'http://127.0.0.1:5173'
const env = readFileSync('.env', 'utf8')
const url = env.match(/^VITE_SUPABASE_URL\s*=\s*["']?([^\s"']+)/m)?.[1]
if (!url) throw new Error('Set the local Supabase URL so the client can initialize. Network calls are mocked.')
const host = new URL(url).hostname
const storageKey = `sb-${host.split('.')[0]}-auth-token`
const uid = '11111111-1111-4111-8111-111111111111'
const rid = '22222222-2222-4222-8222-222222222222'
const hid = '33333333-3333-4333-8333-333333333333'
const user = { id: uid, aud: 'authenticated', role: 'authenticated', email: 'mira@example.com', user_metadata: { display_name: 'Mira' } }
const token = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: uid, exp: Math.floor(Date.now()/1000)+3600 })).toString('base64url')}.test-signature`
const session = { access_token: token, refresh_token: 'test-refresh-token', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now()/1000)+3600, user }
let realm, heroes = [], events = [], members = [], failTurn = false
const errors = []
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
mkdirSync('artifacts/spirit', { recursive: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
if (context.routeWebSocket) await context.routeWebSocket(`**://${host}/realtime/**`, () => {})
await context.route('**/*', async route => {
  const request = route.request()
  const target = new URL(request.url())
  if (target.hostname === host) {
    const path = target.pathname
    const body = request.postDataJSON?.() || {}
    let data = null, status = 200
    if (path.includes('/auth/v1/token')) data = session
    else if (path.includes('/auth/v1/user')) data = user
    else if (path.includes('/auth/v1/signup')) data = { user, session: null }
    else if (path.includes('/auth/v1/logout')) data = {}
    else if (path.endsWith('/rpc/create_realm')) {
      realm = { id: rid, owner_id: uid, name: body.p_name, ruleset: body.p_ruleset, capacity: body.p_capacity, invite_code: 'ABCD1234EFGH', phase: 'draft', answers: {}, world: {}, state: {}, recap: '', revision: 0 }
      members = [{ realm_id: rid, user_id: uid, display_name: 'Mira', is_present: true, last_seen_at: new Date().toISOString(), last_read_sequence: 0 }]
      data = rid
    } else if (path.endsWith('/rpc/join_realm')) { if (body.p_code === 'ABCD1234EFGH') data = rid; else { status = 400; data = { message: 'No realm has that invite code.' } } }
    else if (path.endsWith('/rpc/save_realm_answers')) { realm.answers = body.p_answers; data = null }
    else if (path.endsWith('/rpc/save_realm_hero')) { heroes = [{ id: hid, realm_id: rid, user_id: uid, name: body.p_name, sheet: body.p_sheet }]; data = null }
    else if (path.endsWith('/rpc/touch_realm')) data = null
    else if (path.endsWith('/functions/v1/spirit')) {
      if (body.mode === 'generate') {
        realm.phase = 'ready'; realm.world = { description: 'A forest realm held together by ancient promises.', opening: 'The silver bells of Elderglen ring through the mist. A messenger waits beneath the old oak. What do you do?', locations: ['Elderglen'], factions: ['The Keepers'], quests: ['Find the missing bell'] }; realm.state = { location: 'Elderglen', quests: ['Find the missing bell'], npcs: [], inventory: [], combat: 'None' }; realm.recap = realm.world.opening
        events = [{ id: 1, realm_id: rid, kind: 'spirit', author: 'Spirit of the Realm', content: realm.world.opening, created_at: new Date().toISOString() }]
        data = { ok: true }
      } else if (body.mode === 'assist') data = { ok: true, answer: 'A fighter is a durable martial hero. Your Strength helps you wield heavy weapons.' }
      else if (failTurn) { status = 400; data = { error: 'The Spirit is at capacity. Please try again shortly.' }; failTurn = false }
      else {
        events.push({ id: events.length+1, realm_id: rid, user_id: uid, kind: 'player', author: heroes[0].name, content: body.action, created_at: new Date().toISOString() })
        if (body.roll) events.push({ id: events.length+1, realm_id: rid, user_id: uid, kind: 'dice', author: heroes[0].name, content: 'd20: 17', created_at: new Date().toISOString() })
        events.push({ id: events.length+1, realm_id: rid, kind: 'spirit', author: 'Spirit of the Realm', content: 'The messenger offers you a brass key. “The old watchtower,” she whispers. “Before sunset.”', created_at: new Date().toISOString() })
        realm.state.npcs = ['The messenger']; realm.recap = 'Mira met the messenger and received a brass key.'; heroes[0].sheet.inventory.push('Brass key')
        data = { ok: true }
      }
    } else if (path.endsWith('/realms')) data = target.searchParams.get('id') ? realm : realm ? [{ ...realm, realm_members: members }] : []
    else if (path.endsWith('/realm_members')) data = members
    else if (path.endsWith('/realm_heroes')) data = heroes
    else if (path.endsWith('/realm_events')) data = [...events].reverse()
    else { status = 404; data = { message: `Unexpected test endpoint ${path}` } }
    return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
  }
  if (target.hostname === 'fonts.googleapis.com' || target.hostname === 'fonts.gstatic.com') return route.abort()
  return route.continue()
})
const page = await context.newPage()
page.setDefaultTimeout(12000)
page.on('pageerror', e => errors.push(e.message))
async function noOverflow(label) { assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${label}: no horizontal overflow`) }
try {
  await page.goto(base)
  await page.getByRole('heading', { name: 'D&D Companion' }).waitFor()
  await page.getByRole('navigation', { name: 'App sections' }).getByRole('link').last().waitFor()
  await page.screenshot({ path: 'artifacts/spirit/menu-desktop.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await noOverflow('mobile menu')
  await page.screenshot({ path: 'artifacts/spirit/menu-mobile.png', fullPage: true })
  await page.goto(`${base}/realms`)
  await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
  await page.getByLabel('Email address').fill('mira@example.com')
  await page.getByLabel('Password', { exact: true }).fill('test-password')
  await page.getByRole('button', { name: 'Sign in', exact: false }).last().click()
  await page.getByRole('heading', { name: 'Where to, Mira?' }).waitFor()
  await page.getByRole('button', { name: /Join a realm/ }).click()
  await page.getByLabel('Realm invite code').fill('WRONG1234567')
  await page.getByRole('button', { name: /Join the party/ }).click()
  await page.getByRole('alert').filter({ hasText: 'No realm has that invite code.' }).waitFor()
  await page.getByRole('button', { name: /Create a realm/ }).click()
  await page.getByLabel('Realm name', { exact: true }).fill('Elderglen')
  await page.getByRole('radio', { name: /Story Mode/ }).check()
  await page.getByRole('button', { name: 'Create realm & invite friends' }).click()
  for (let i = 0; i < 10; i++) {
    await page.getByRole('heading', { name: QUESTIONS[i].title, exact: true }).waitFor()
    await page.getByLabel('Your party’s answer').fill(`Our shared answer ${i+1}: ${QUESTIONS[i].suggestions[0]}`)
    await noOverflow(`question ${i+1}`)
    if (i === 0) await page.screenshot({ path: 'artifacts/spirit/question-mobile.png', fullPage: true })
    await page.getByRole('button', { name: i === 9 ? 'Review your world' : 'Save & continue' }).click()
  }
  assert.equal(Object.keys(realm.answers).length, 10, 'all ten answers saved')
  await page.getByRole('button', { name: 'Awaken your realm' }).click()
  await page.getByRole('heading', { name: 'Every hero starts somewhere.' }).waitFor()
  await page.getByLabel('Character name').fill('Mira of the Glen')
  await page.getByLabel('Your character concept').fill('A wandering cartographer')
  await page.getByLabel('Strengths', { exact: true }).fill('Maps, courage, careful observation')
  await page.getByRole('button', { name: 'Help me choose a class' }).click()
  await page.getByText('A fighter is a durable martial hero.', { exact: false }).waitFor()
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.getByLabel('Character portrait',{exact:true}).waitFor()
  assert.equal(await page.getByLabel('Hair color').count(),0,'generated avatar controls removed')
  const artwork=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=900;c.height=300;const ctx=c.getContext('2d');ctx.fillStyle='#46756b';ctx.fillRect(0,0,900,300);return c.toDataURL('image/png').split(',')[1]})
  await page.getByLabel('Character portrait',{exact:true}).setInputFiles({name:'hero.png',mimeType:'image/png',buffer:Buffer.from(artwork,'base64')})
  await page.getByRole('button',{name:'Remove portrait',exact:true}).waitFor()
  await page.getByLabel('Character banner',{exact:true}).setInputFiles({name:'realm-banner.png',mimeType:'image/png',buffer:Buffer.from(artwork,'base64')})
  await page.getByRole('button',{name:'Remove banner',exact:true}).waitFor()
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.getByRole('button', { name: 'Save character & enter the world' }).click()
  await page.getByLabel('Current scene').waitFor()
  assert.match(heroes[0].sheet.identity.avatarUrl,/^data:image\/webp;base64,/)
  assert.match(heroes[0].sheet.identity.bannerUrl,/^data:image\/webp;base64,/)
  failTurn = true
  await page.getByLabel('What does Mira of the Glen do?').fill('I approach the messenger.')
  await page.getByRole('checkbox', { name: 'Include a d20 roll' }).check()
  await page.getByRole('button', { name: 'Take action' }).click()
  await page.getByRole('alert').filter({ hasText: 'The Spirit is at capacity.' }).waitFor()
  assert.equal(await page.getByLabel('What does Mira of the Glen do?').inputValue(), 'I approach the messenger.', 'failed actions remain retryable')
  await page.getByRole('button', { name: 'Take action' }).click()
  await page.getByText('rolled d20: 17', { exact: false }).waitFor()
  await page.getByText('The messenger offers you a brass key.', { exact: false }).waitFor()
  await noOverflow('mobile adventure')
  await page.screenshot({ path: 'artifacts/spirit/adventure-mobile.png', fullPage: true })
  await page.getByRole('button', { name: 'World & quests' }).click()
  await page.getByText('The messenger', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'My character', exact:true }).click()
  await page.getByText('Brass key', { exact: true }).waitFor()
  await page.reload()
  await page.getByLabel('Current scene').waitFor()
  await page.getByText('The messenger offers you a brass key.', { exact: false }).waitFor()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await noOverflow('desktop adventure')
  await page.screenshot({ path: 'artifacts/spirit/adventure-desktop.png', fullPage: true })
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.goto(`${base}/realm/${rid}`)
  await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
  // Restore the mocked account and exercise both edition-specific builders.
  await context.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: storageKey, value: session })
  realm.ruleset = '5e-2024'; heroes = []
  await page.goto(`${base}/realm/${rid}`)
  await page.getByRole('heading', { name: 'Every hero starts somewhere.' }).waitFor()
  await page.getByLabel('Character name').fill('Ilyra')
  await page.getByRole('button', { name: /^Continue/ }).click()
  assert.equal(await page.getByRole('radio').count(), 12, 'all twelve core classes available')
  await page.getByRole('radio', { name: /^Wizard/ }).check()
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.getByLabel('Species', { exact: true }).selectOption('Goliath')
  await page.getByLabel('Background', { exact: true }).selectOption('Sage')
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.getByRole('button', { name: 'Point buy', exact:true }).click()
  await page.getByText('27 / 27', {exact:true}).waitFor()
  await page.getByRole('button', { name: 'Increase intelligence' }).click()
  await page.getByText('26 / 27', {exact:true}).waitFor()
  await page.getByRole('button', { name: 'Use suggested wizard scores' }).click()
  await page.getByText('0 / 27', {exact:true}).waitFor()
  await page.setViewportSize({width:390,height:844})
  await noOverflow('guided point buy on mobile')
  await page.screenshot({path:'artifacts/spirit/guided-point-buy.png',fullPage:true})
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.getByRole('checkbox',{name:'insight',exact:true}).check()
  await page.getByRole('checkbox',{name:'investigation',exact:true}).check()
  await page.getByRole('button',{name:'Fill suggested spell names'}).click()
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.getByLabel('Character banner',{exact:true}).waitFor()
  await page.getByLabel('Character title').fill('A keeper of sparks')
  await page.getByRole('button', { name: /^Continue/ }).click()
  await page.getByRole('button', { name: 'Save character & enter the world' }).click()
  await page.getByLabel('Current scene').waitFor()
  assert.equal(heroes[0].sheet.ruleset, '5e-2024')
  assert.equal(heroes[0].sheet.hp.max, 8)
  assert.equal(heroes[0].sheet.speed, 35)
  assert.equal(heroes[0].sheet.abilities.scores.intelligence, 17)
  assert.equal(heroes[0].sheet.identity.title,'A keeper of sparks')
  assert.equal(heroes[0].sheet.abilities.method,'pointbuy')
  realm.ruleset = '5e-2014'; heroes = []
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${base}/realm/${rid}`)
  await page.getByTestId('race-human').click()
  await noOverflow('2014 mobile race builder')
  const next = () => page.getByRole('button', { name: /^Next/ }).click()
  await next()
  await page.getByTestId('class-fighter').click()
  await next()
  for (const [key,value] of Object.entries({ strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8 })) await page.getByTestId(`ability-${key}`).selectOption(String(value))
  await noOverflow('2014 mobile abilities')
  await next()
  await page.getByTestId('background-acolyte').click()
  await next()
  await page.getByTestId('skill-acrobatics').click()
  await page.getByTestId('skill-athletics').click()
  await next()
  await page.getByLabel('Character name', { exact: true }).fill('Rowan')
  await next()
  await next()
  await page.getByRole('button', { name: /Enter the Realm/ }).click()
  await page.getByLabel('Current scene').waitFor()
  assert.equal(heroes[0].sheet.ruleset, '5e-2014')
  assert.equal(heroes[0].sheet.hp.max, 12)
  assert.equal(heroes[0].sheet.identity.class, 'Fighter')
  realm.phase = 'draft'; realm.owner_id = '44444444-4444-4444-8444-444444444444'
  await page.goto(`${base}/realm/${rid}`)
  await page.getByRole('heading', { name: 'Your world is taking shape.' }).waitFor()
  assert.equal(await page.locator('.sr-waiting ol li').count(), 10, 'invited players see discussion prompts')
  assert.equal(await page.getByRole('button', { name: 'Awaken your realm' }).count(), 0, 'only the creator sees generation controls')
  assert.deepEqual(errors, [], 'no browser runtime errors')
  console.log('PASS: splash/menu, mobile layout, account guards/login/logout, join error, create realm, ten saved answers, generation, all three character paths, twelve classes, AI assistance, retryable failed action, dice, journal, inventory, reload persistence and invited-player waiting room. All cloud calls mocked.')
} finally { await browser.close() }

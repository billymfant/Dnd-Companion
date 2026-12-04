// Table rooms in an ephemeral, in-memory PostgreSQL. No cloud access.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { makePremade, premades } from '../src/data/companion-premades.js'
import { validateSheet } from '../src/pages/companion-library.js'

const db = new PGlite()
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  grant usage on schema public,auth to anon,authenticated,service_role;
  grant execute on function auth.uid() to anon,authenticated,service_role;
`)
const dm = '11111111-1111-4111-8111-111111111111'
const ana = '22222222-2222-4222-8222-222222222222'
const ben = '33333333-3333-4333-8333-333333333333'
const stranger = '44444444-4444-4444-8444-444444444444'
const R1 = 'aaaaaaaa-0000-4000-8000-000000000001'
const R2 = 'aaaaaaaa-0000-4000-8000-000000000002'
const R3 = 'aaaaaaaa-0000-4000-8000-000000000003'
const R4 = 'aaaaaaaa-0000-4000-8000-000000000004'
const sheet = (name) => ({ level: 1, premadeId: 'x', class: 'Fighter', identity: { name, classKey: 'fighter' } })
await db.query('insert into auth.users values ($1,$5),($2,$6),($3,$5),($4,$5)',
  [dm, ana, ben, stranger, '{}', JSON.stringify({ display_name: 'Ana' })])

await db.exec(readFileSync('supabase/migrations/202612030001_live_table_shares.sql', 'utf8'))
await db.exec(readFileSync('supabase/migrations/202612030002_campaign_characters.sql', 'utf8'))
const legacy = [[R1, 'Old Campaign', 'Asha', ana], [R1, 'Old Campaign', 'Bryn', ana], [R1, 'Old Campaign', 'Corin', null], [R2, 'Never Shared', 'Dain', null]]
for (const [run, title, name, player] of legacy) {
  await db.query('insert into campaign_characters (owner_id, run_id, hero_id, campaign_title, player_id, sheet) values ($1,$2,$3,$4,$5,$6)',
    [dm, run, crypto.randomUUID(), title, player, JSON.stringify(sheet(name))])
}
await db.exec(readFileSync('supabase/migrations/202612040001_table_rooms.sql', 'utf8'))
await db.exec(readFileSync('supabase/migrations/202612040002_table_room_play.sql', 'utf8'))

async function as(role, id) { await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']); await db.exec(`set role ${role}`) }
async function fail(sql, args, pattern) { await assert.rejects(db.query(sql, args), pattern) }

// Upgrade
await as('authenticated', dm)
const rooms = (await db.query('select list_table_rooms() as r')).rows[0].r
assert.equal(rooms.length, 1)
assert.deepEqual([rooms[0].name, rooms[0].role, rooms[0].playing], ['Old Campaign', 'dm', true])
const old = (await db.query('select read_table_room($1) as r', [rooms[0].id])).rows[0].r
assert.equal(old.runId, R1)
assert.equal(old.heroes.length, 3)
assert.equal(old.heroes.filter((h) => h.holder === ana).length, 1, 'a member keeps one hero')
assert.equal(old.members.length, 1)
assert.equal(old.members[0].name, 'Ana')
await db.exec('reset role')
assert.equal((await db.query("select count(*)::int as n from campaign_characters where room_id is null")).rows[0].n, 1, 'unclaimed group is left in place')

// Create, list, read
await as('authenticated', dm)
const party = [{ id: crypto.randomUUID(), sheet: sheet('Ember') }, { id: crypto.randomUUID(), sheet: sheet('Fern') }]
const room = (await db.query('select create_table_room($1,$2,$3,$4) as id', ['Friday table', R3, 'The Hangover', JSON.stringify(party)])).rows[0].id
const mine = (await db.query('select read_table_room($1) as r', [room])).rows[0].r
assert.equal(mine.role, 'dm'); assert.equal(mine.playing, false); assert.equal(mine.shareSheets, true)
assert.equal(mine.heroes.length, 2); assert.ok(mine.invite.token); assert.ok(mine.heroes[0].sheet)
// The DM's list says which session each table plays; a session gets one table.
const listed = (await db.query('select list_table_rooms() as r')).rows[0].r
assert.equal(listed.find((entry) => entry.id === room).runId, R3)
assert.equal(listed.find((entry) => entry.name === 'Old Campaign').runId, R1)
await fail('select create_table_room($1,$2,$3,$4)', ['Again', R3, 'The Hangover', '[]'], /This session already has a table\./)
await fail('select create_table_room($1,$2,$3,$4)', ['Again', R1, 'Old Campaign', '[]'], /This session already has a table\./)

// Join
await as('authenticated', ana)
assert.deepEqual((await db.query('select peek_table_room($1) as r', [mine.invite.token])).rows[0].r, { name: 'Friday table' })
assert.equal((await db.query('select join_table_room($1,$2) as id', [mine.invite.token, 'Ana'])).rows[0].id, room)
assert.equal((await db.query('select join_table_room($1,$2) as id', [mine.invite.token, 'Ana'])).rows[0].id, room, 'joining twice is harmless')
const seen = (await db.query('select read_table_room($1) as r', [room])).rows[0].r
assert.equal(seen.role, 'player'); assert.equal(seen.invite, undefined); assert.equal(seen.runId, undefined)
const memberList = (await db.query('select list_table_rooms() as r')).rows[0].r
assert.ok(memberList.length > 0 && memberList.every((entry) => entry.role === 'player' && entry.runId === null), 'players never see the session')

// Outsiders and bad tokens
await as('authenticated', '')
await fail('select read_table_room($1)', [room], /sign in/i)
await as('authenticated', stranger)
await fail('select read_table_room($1)', [room], /unavailable/i)
await fail('select attach_table_room($1,$2,$3,$4)', [room, R3, 'x', '[]'], /unavailable/i)
await fail('select join_table_room($1,$2)', [crypto.randomUUID(), 'S'], /invite/i)
assert.deepEqual((await db.query('select list_table_rooms() as r')).rows[0].r, [])
await db.query('select leave_table_room($1)', [room])
await as('authenticated', dm)
assert.equal((await db.query('select read_table_room($1) as r', [room])).rows[0].r.members.length, 1, 'a stranger leaving changes nothing')
await fail('select join_table_room($1,$2)', [mine.invite.token, 'Me'], /run this table/i)
await as('anon', null)
await fail('select list_table_rooms()', [], /permission denied/)
await fail('select peek_table_room($1)', [mine.invite.token], /permission denied/)
await fail("select manage_table_room($1,'start')", [room], /permission denied/)
await fail("select manage_room_hero($1,'take')", [room], /permission denied/)
await fail('select offer_room_hero($1,$2)', [room, sheet('Anon')], /permission denied/)
await fail('select save_campaign_character($1,$2,$3)', [room, 1, sheet('Anon')], /permission denied/)
await as('authenticated', dm)
await fail('select valid_player_view($1)', [{ kind: 'scene', title: 'T' }], /permission denied/)
await fail('select valid_room_sheet($1)', [sheet('T')], /permission denied/)
await as('anon', null)
await fail('select valid_room_sheet($1)', [sheet('T')], /permission denied/)

// Every sheet the app makes passes the room check; remote pictures and broken shapes do not.
await db.exec('reset role')
const appSheet = (premade) => validateSheet(makePremade(premade)).sheet
const roomCheck = async (value) => (await db.query('select valid_room_sheet($1) as ok', [value])).rows[0].ok
for (const premade of premades) assert.equal(await roomCheck(appSheet(premade)), true, premade.id)
const pictured = appSheet(premades[0])
assert.equal(await roomCheck({ ...pictured, identity: { ...pictured.identity, avatarUrl: 'data:image/png;base64,AAAA', bannerUrl: '' } }), true)
assert.equal(await roomCheck({ ...pictured, identity: { ...pictured.identity, avatarUrl: null } }), true)

// Expired invite
await db.exec('reset role'); await db.query("update table_rooms set invite_expires = now() - interval '1 minute' where id = $1", [room])
await as('authenticated', ben)
await fail('select join_table_room($1,$2)', [mine.invite.token, 'Ben'], /invite/i)

// Attach keeps heroes and adds new ones
await db.exec('reset role'); await db.query("update table_rooms set invite_expires = now() + interval '1 day', playing = true where id = $1", [room])
await as('authenticated', dm)
await db.query('select attach_table_room($1,$2,$3,$4)', [room, R4, 'Frog Idol', JSON.stringify([party[0], { id: crypto.randomUUID(), sheet: sheet('Garran') }])])
const next = (await db.query('select read_table_room($1) as r', [room])).rows[0].r
assert.deepEqual([next.runId, next.campaignTitle, next.playing, next.heroes.length], [R4, 'Frog Idol', false, 3])

// Caps (the hero cap is checked while the owner is still under the room cap)
await fail('select create_table_room($1,$2,$3,$4)', ['Big', crypto.randomUUID(), 't', JSON.stringify(Array.from({ length: 51 }, () => ({ id: crypto.randomUUID(), sheet: sheet('X') })))], /50/)
for (let i = 0; i < 18; i++) await db.query('select create_table_room($1,$2,$3,$4)', [`T${i}`, crypto.randomUUID(), 't', '[]'])
await fail('select create_table_room($1,$2,$3,$4)', ['One too many', crypto.randomUUID(), 't', '[]'], /20/)

// Leave
await as('authenticated', ana)
await db.query('select leave_table_room($1)', [room])
await fail('select read_table_room($1)', [room], /unavailable/i)

// Playing in a room. The dm is at the 20-table cap, so free one slot first.
await db.exec('reset role'); await db.query("delete from table_rooms where owner_id = $1 and name = 'T0'", [dm])
await as('authenticated', dm)
const play = (await db.query('select create_table_room($1,$2,$3,$4) as id', ['Play', crypto.randomUUID(), 'Play run',
  JSON.stringify([{ id: crypto.randomUUID(), sheet: sheet('Iona') }, { id: crypto.randomUUID(), sheet: sheet('Kestrel') }])])).rows[0].id
async function heroId(name) {
  await as('authenticated', dm)
  return (await db.query('select read_table_room($1) as r', [play])).rows[0].r.heroes.find((h) => h.name === name).id
}
const iona = await heroId('Iona')
const kestrel = await heroId('Kestrel')
const playToken = (await db.query('select read_table_room($1) as r', [play])).rows[0].r.invite.token
await as('authenticated', ana); await db.query('select join_table_room($1,$2)', [playToken, 'Ana'])
await as('authenticated', ben); await db.query('select join_table_room($1,$2)', [playToken, 'Ben'])

// Take: one winner, one hero each
await as('authenticated', ana); await db.query("select manage_room_hero($1,'take')", [iona])
await as('authenticated', ben); await fail("select manage_room_hero($1,'take')", [iona], /already taken/i)
await as('authenticated', ana); await fail("select manage_room_hero($1,'take')", [kestrel], /already have a hero/i)
await as('authenticated', stranger); await fail("select manage_room_hero($1,'take')", [kestrel], /unavailable/i)
await fail("select manage_room_hero($1,'release')", [iona], /unavailable/i)
await fail('select offer_room_hero($1,$2)', [play, sheet('Nobody')], /unavailable/i)
// Owner-only actions are refused to a member
await as('authenticated', ana)
await fail("select manage_room_hero($1,'assign',$2)", [kestrel, ben], /unavailable for that character/i)
await fail("select manage_room_hero($1,'award')", [iona], /unavailable for that character/i)

// Sheet sharing switch is enforced in the database
await as('authenticated', ben)
let r = (await db.query('select read_table_room($1) as r', [play])).rows[0].r
assert.ok(r.heroes.find((h) => h.id === iona).sheet, 'shared by default')
await as('authenticated', dm); await db.query("select manage_table_room($1,'share_sheets','false')", [play])
await as('authenticated', ben)
r = (await db.query('select read_table_room($1) as r', [play])).rows[0].r
assert.equal(r.heroes.find((h) => h.id === iona).sheet, undefined)
assert.equal(r.heroes.find((h) => h.id === iona).name, 'Iona')

// Release in the lobby only
await as('authenticated', dm); await db.query("select manage_table_room($1,'start')", [play])
await as('authenticated', ana); await fail("select manage_room_hero($1,'release')", [iona], /DM/)
await as('authenticated', dm); await db.query("select manage_table_room($1,'lobby')", [play])
await as('authenticated', ana); await db.query("select manage_room_hero($1,'release')", [iona])

// DM assigns and frees
await as('authenticated', dm)
await db.query("select manage_room_hero($1,'assign',$2)", [iona, ben])
await fail("select manage_room_hero($1,'assign',$2)", [kestrel, stranger], /not at this table/i)
await fail("select manage_room_hero($1,'assign',$2)", [kestrel, ben], /That player already has a hero at this table/)
await db.query("select manage_room_hero($1,'free')", [iona])

// Saving: holder and owner only, stale revision refused, level only by award
await as('authenticated', ana); await db.query("select manage_room_hero($1,'take')", [iona])
const row = () => db.query('select revision, sheet from campaign_characters where id = $1', [iona])
await db.exec('reset role'); let { rows: [cur] } = await row()
await as('authenticated', ben); await fail('select save_campaign_character($1,$2,$3)', [iona, cur.revision, cur.sheet], /unavailable/i)
await as('authenticated', ana)
await fail('select save_campaign_character($1,$2,$3)', [iona, cur.revision, { ...cur.sheet, level: 2 }], /advancement/i)
await db.query('select save_campaign_character($1,$2,$3)', [iona, cur.revision, { ...cur.sheet, notes: 'hi' }])
await fail('select save_campaign_character($1,$2,$3)', [iona, cur.revision, cur.sheet], /changed/i)
// A malformed sheet or a remote picture is refused before anyone else reads it.
await db.exec('reset role'); ({ rows: [cur] } = await row())
const withIdentity = (change) => ({ ...cur.sheet, identity: { ...cur.sheet.identity, ...change } })
const badSheets = [
  { ...cur.sheet, conditions: 'boom' }, { ...cur.sheet, conditions: { a: 1 } }, { ...cur.sheet, hp: 'x' }, { ...cur.sheet, hp: [] },
  { ...cur.sheet, identity: 'x' }, (({ identity: _i, ...rest }) => rest)(cur.sheet),
  withIdentity({ name: '' }), withIdentity({ name: '   ' }), withIdentity({ name: 7 }), withIdentity({ name: 'n'.repeat(81) }),
  withIdentity({ avatarUrl: 'http://tracker.example/p.gif' }), withIdentity({ avatarUrl: 'https://tracker.example/p.gif' }),
  withIdentity({ bannerUrl: '//tracker.example/p.gif' }), withIdentity({ avatarUrl: '/art/hero.png' }), withIdentity({ avatarUrl: 5 }),
  withIdentity({ bannerUrl: 'javascript:alert(1)' }),
]
await as('authenticated', ana)
for (const bad of badSheets) {
  await fail('select save_campaign_character($1,$2,$3)', [iona, cur.revision, bad], /That character sheet cannot be saved\./)
}
await fail('select save_campaign_character($1,$2,$3)', [iona, cur.revision, ['not', 'a', 'sheet']], /That character sheet cannot be saved\./)
await db.query('select save_campaign_character($1,$2,$3)', [iona, cur.revision,
  withIdentity({ avatarUrl: 'data:image/webp;base64,AAAA', bannerUrl: '' })])
await as('authenticated', dm); await db.query("select manage_room_hero($1,'award')", [iona])
await db.exec('reset role'); ({ rows: [cur] } = await row())
await as('authenticated', ana); await db.query('select save_campaign_character($1,$2,$3)', [iona, cur.revision, { ...cur.sheet, level: 2 }])

// Offers: only without a hero, private until accepted, go to the offerer
await as('authenticated', ana); await fail('select offer_room_hero($1,$2)', [play, sheet('Extra')], /already have a hero/i)
await as('authenticated', ben)
for (const bad of [null, [], { name: 'No level' }, { level: 0 }, { level: 21 }, { level: 'one' }, { level: 1 },
  ...badSheets.map((bad) => ({ ...bad, level: 1 }))]) {
  await fail('select offer_room_hero($1,$2)', [play, bad], /That character cannot be offered\./)
}
await fail('select offer_room_hero($1,$2)', [play, { ...sheet('Big'), blob: 'x'.repeat(300000) }],
  /That character is too large to share\. Remove its portrait or banner and try again\./)
// A real premade, as the app sends it, is accepted.
const lark = appSheet(premades[1])
const offer = (await db.query('select offer_room_hero($1,$2) as id', [play, { ...lark, identity: { ...lark.identity, name: 'Lark' } }])).rows[0].id
await fail('select offer_room_hero($1,$2)', [play, sheet('Mara')], /already/i)
await as('authenticated', dm)
await fail("select manage_room_hero($1,'assign',$2)", [kestrel, ben], /That player already has a hero at this table/)
await as('authenticated', ana)
r = (await db.query('select read_table_room($1) as r', [play])).rows[0].r
assert.equal(r.heroes.some((h) => h.id === offer), false, 'other players do not see an open offer')
await as('authenticated', ben); await fail('select save_campaign_character($1,$2,$3)', [offer, 1, sheet('Lark')], /unavailable/i)
await as('authenticated', dm); await db.query("select manage_room_hero($1,'accept')", [offer])
r = (await db.query('select read_table_room($1) as r', [play])).rows[0].r
assert.deepEqual([r.heroes.find((h) => h.id === offer).status, r.heroes.find((h) => h.id === offer).holder], ['accepted', ben])

// Publish: same validation as the anonymous link; members read it
await fail("select manage_table_room($1,'publish',$2)", [play, { kind: 'scene', title: 'T', secret: 'x' }], /Invalid player view/)
await db.query("select manage_table_room($1,'publish',$2)", [play, { kind: 'scene', title: 'The Clearing' }])
await as('authenticated', ana)
assert.equal((await db.query('select read_table_room($1) as r', [play])).rows[0].r.view.title, 'The Clearing')

// New invite, remove member, delete
await as('authenticated', dm)
const before = (await db.query('select read_table_room($1) as r', [play])).rows[0].r.invite.token
await db.query("select manage_table_room($1,'new_invite')", [play])
assert.equal((await db.query('select read_table_room($1) as r', [play])).rows[0].r.members.length, 2, 'a new link keeps the members')
await as('authenticated', stranger); await fail('select join_table_room($1,$2)', [before, 'S'], /invite/i)
await as('authenticated', dm)
await fail("select manage_table_room($1,'remove_member',$2)", [play, JSON.stringify('not-a-uuid')], /unavailable/i)
await db.exec('reset role'); await db.query("update table_rooms set invite_expires = now() + interval '1 hour' where id = $1", [play])
await as('authenticated', dm)
const beforeRemove = (await db.query('select read_table_room($1) as r', [play])).rows[0].r.invite
await db.query("select manage_table_room($1,'remove_member',$2)", [play, JSON.stringify(ben)])
r = (await db.query('select read_table_room($1) as r', [play])).rows[0].r
assert.equal(r.heroes.find((h) => h.id === offer).holder, null, 'a removed player frees their hero')
assert.notEqual(r.invite.token, beforeRemove.token, 'removing a player replaces the invite')
assert.ok(new Date(r.invite.expiresAt) - Date.now() > 6 * 24 * 3600e3, 'the new invite runs for a week')
assert.deepEqual(r.members.map((m) => m.userId), [ana], 'the other players stay')
await as('authenticated', ben)
await fail('select join_table_room($1,$2)', [beforeRemove.token, 'Ben'], /This invite is no longer valid\./)
await fail('select read_table_room($1)', [play], /unavailable/i)
await as('authenticated', ana)
assert.equal((await db.query('select read_table_room($1) as r', [play])).rows[0].r.role, 'player')
await as('authenticated', dm)
await as('authenticated', ana); await fail("select manage_table_room($1,'start')", [play], /unavailable/i)
await as('authenticated', dm); await db.query("select manage_table_room($1,'delete')", [play])
await fail('select read_table_room($1)', [play], /unavailable/i)

// A room upgraded past 50 heroes can still move on to a new campaign, but cannot grow
await db.exec('reset role')
await db.query("insert into campaign_characters (owner_id, room_id, hero_id, campaign_title, sheet) select $1, $2, gen_random_uuid(), 't', $3 from generate_series(1, 48)", [dm, room, sheet('Crowd')])
await as('authenticated', dm)
await db.query('select attach_table_room($1,$2,$3,$4)', [room, R4, 'Crowded', JSON.stringify([party[0]])])
await fail('select attach_table_room($1,$2,$3,$4)', [room, R4, 'Crowded', JSON.stringify([{ id: crypto.randomUUID(), sheet: sheet('One more') }])], /50/)

await db.close()

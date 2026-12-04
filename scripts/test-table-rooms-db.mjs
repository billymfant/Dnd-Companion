// Table rooms in an ephemeral, in-memory PostgreSQL. No cloud access.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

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
await db.exec('reset role')
assert.equal((await db.query("select count(*)::int as n from campaign_characters where room_id is null")).rows[0].n, 1, 'unclaimed group is left in place')

// Create, list, read
await as('authenticated', dm)
const party = [{ id: crypto.randomUUID(), sheet: sheet('Ember') }, { id: crypto.randomUUID(), sheet: sheet('Fern') }]
const room = (await db.query('select create_table_room($1,$2,$3,$4) as id', ['Friday table', R3, 'The Hangover', JSON.stringify(party)])).rows[0].id
const mine = (await db.query('select read_table_room($1) as r', [room])).rows[0].r
assert.equal(mine.role, 'dm'); assert.equal(mine.playing, false); assert.equal(mine.shareSheets, true)
assert.equal(mine.heroes.length, 2); assert.ok(mine.invite.token); assert.ok(mine.heroes[0].sheet)

// Join
await as('authenticated', ana)
assert.deepEqual((await db.query('select peek_table_room($1) as r', [mine.invite.token])).rows[0].r, { name: 'Friday table' })
assert.equal((await db.query('select join_table_room($1,$2) as id', [mine.invite.token, 'Ana'])).rows[0].id, room)
assert.equal((await db.query('select join_table_room($1,$2) as id', [mine.invite.token, 'Ana'])).rows[0].id, room, 'joining twice is harmless')
const seen = (await db.query('select read_table_room($1) as r', [room])).rows[0].r
assert.equal(seen.role, 'player'); assert.equal(seen.invite, undefined); assert.equal(seen.runId, undefined)

// Outsiders and bad tokens
await as('authenticated', stranger)
await fail('select read_table_room($1)', [room], /unavailable/i)
await fail('select attach_table_room($1,$2,$3,$4)', [room, R3, 'x', '[]'], /unavailable/i)
await fail('select join_table_room($1,$2)', [crypto.randomUUID(), 'S'], /invite/i)
await as('authenticated', dm)
await fail('select join_table_room($1,$2)', [mine.invite.token, 'Me'], /run this table/i)
await as('anon', null)
await fail('select list_table_rooms()', [], /permission denied/)
await fail('select peek_table_room($1)', [mine.invite.token], /permission denied/)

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

await db.close()

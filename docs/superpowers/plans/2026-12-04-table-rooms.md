# Table Rooms Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One invite link per group: players join a persistent room, take a hero, and keep it from campaign to campaign.

**Architecture:** Two new Postgres tables (`table_rooms`, `table_room_members`) plus two columns on the existing `campaign_characters`; every read and write goes through `security definer` functions, as the 2026-12-03 migrations do. The DM's run (browser storage) stores a `roomId`; one polled function, `read_table_room`, feeds both the DM's session and the player's room page. The per-hero claim links and the automatic seeding of every run are removed.

**Tech Stack:** React 18, React Router 6, Supabase (Postgres functions via `supabase.rpc`), `@electric-sql/pglite` for database tests, `node:test`, new dependency `qrcode-generator@^2.0.4` (MIT, no dependencies).

**Spec:** `docs/superpowers/specs/2026-12-04-table-rooms-design.md`

## Global Constraints

- Work on a branch named `table-rooms`. Do not push and do not merge to `main`: a push to `main` republishes the live site, and the migrations must be applied by the owner first.
- Do not edit `supabase/migrations/202612030001_live_table_shares.sql` or `202612030002_campaign_characters.sql`; they are applied on the live project.
- Every new table: `enable row level security` and `revoke all ... from public, anon, authenticated`. Every new function: `security definer set search_path = ''`, `revoke all ... from public, anon, authenticated`, then `grant execute ... to authenticated` only. Nothing is granted to `anon`.
- `src/App.jsx` must not statically import anything that imports `src/lib/supabase.js`. Pages are `lazy()`; data modules load the client with `await import('../lib/supabase.js')`, as `src/dm/table-sharing.js` does.
- Colour through token utilities only (`bg-panel`, `text-gold`, `border-panel-2`, `text-muted`, `bg-parchment`, `text-ink`); no hard-coded colours. No generated appearance controls for characters.
- Room features render only when `isSupabaseConfigured && !isLocalPreview` (from `src/lib/supabase-config.js`). A DM who never signs in must see no errors and lose no feature.
- `npm test` stays network-free. `node scripts/e2e-dm-campaigns.mjs` must keep passing with no cloud configured.
- Caps, exact: 20 rooms per owner, 12 members per room, 50 heroes per room. Invite tokens are `gen_random_uuid()` and expire `now() + interval '7 days'`. Polling interval 2500 ms.
- JSON returned by the new functions uses camelCase keys.

## Review Focus

1. Two players take the same free hero at the same moment: exactly one succeeds, the other gets a readable message, nobody ends up holding two heroes. (Task 2, database test.)
2. A signed-in account that is not in a room calls any room function with that room's id or a hero's id: it gets an error and no data. (Tasks 1 and 2, database tests.)
3. A player opens an invite that expired or was replaced: the join screen says so and offers "My tables"; it never shows a blank page or signs them into nothing. (Task 1 database test; Task 6 pure test of `joinMessage`.)
4. Sheet sharing switched off: `read_table_room` must not include another member's sheet, even though the screen would hide it anyway. (Task 2, database test.)
5. A run that carries a `roomId` is opened signed-out, or on a build with no cloud: the session works locally with no error banner. (Task 3 pure test of `roomSyncEnabled`; Task 7 e2e run.)

---

### Task 1: Rooms, members and the upgrade of existing heroes (database)

**Files:**
- Create: `supabase/migrations/202612040001_table_rooms.sql`
- Create: `scripts/test-table-rooms-db.mjs`
- Modify: `package.json` (append ` && node scripts/test-table-rooms-db.mjs` to the `test` script)

**Interfaces:**
- Produces (SQL, all `authenticated` only):
  - `create_table_room(p_name text, p_run uuid, p_title text, p_party jsonb) returns uuid` — `p_party` is `[{ "id": uuid, "sheet": object }]`.
  - `attach_table_room(p_room uuid, p_run uuid, p_title text, p_party jsonb) returns void`
  - `list_table_rooms() returns jsonb` — `[{ id, name, role: 'dm'|'player', campaignTitle, playing, heroName }]`, owner rows first, then by name.
  - `peek_table_room(p_token uuid) returns jsonb` — `{ name }` or `null`.
  - `join_table_room(p_token uuid, p_name text) returns uuid`
  - `leave_table_room(p_room uuid) returns void`
  - `read_table_room(p_room uuid) returns jsonb` — shape below.
- `read_table_room` result:

```
{ id, name, role, campaignTitle, playing, shareSheets, view,
  runId, invite: { token, expiresAt },            // both only when role = 'dm'
  members: [{ userId, name, heroId }],            // heroId = row id of the accepted hero they hold, or null
  heroes:  [{ id, heroId, status, holder, mine, name, className, level,
              revision, levelAwarded, sheet }] }  // sheet omitted when the caller may not read it
```

- [ ] **Step 1: Write the failing database test** in `scripts/test-table-rooms-db.mjs`

Follow `scripts/test-realm-db.mjs` for the harness (PGlite, roles `anon`/`authenticated`, `auth.uid()` from `request.jwt.claim.sub`, helpers `as(role, id)` and `fail(sql, args, pattern)`). Create `auth.users(id uuid primary key, raw_user_meta_data jsonb)`. Users: `dm`, `ana`, `ben`, `stranger`. Apply the two 2026-12-03 migrations, insert the legacy fixture as superuser, then apply the new migration.

Legacy fixture in `campaign_characters` (owner `dm`, sheet `{ "level": 1, "premadeId": "x", "class": "Fighter", "identity": { "name": <name>, "classKey": "fighter" } }`): run `R1`, title `Old Campaign`: `Asha` claimed by `ana`, `Bryn` claimed by `ana`, `Corin` unclaimed. Run `R2`, title `Never Shared`: `Dain` unclaimed.

Assertions:

```js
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
```

(The upgraded room counts toward the 20: 1 upgraded + `Friday table` + 18 = 20.)

- [ ] **Step 2: Run it and see it fail**

Run: `node scripts/test-table-rooms-db.mjs`
Expected: fails reading `supabase/migrations/202612040001_table_rooms.sql` (file not found).

- [ ] **Step 3: Write `supabase/migrations/202612040001_table_rooms.sql`**

Schema:

```sql
create table public.table_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  invite_token uuid not null unique default gen_random_uuid(),
  invite_expires timestamptz not null default (now() + interval '7 days'),
  run_id uuid,
  campaign_title text not null default '',
  playing boolean not null default false,
  share_sheets boolean not null default true,
  player_view jsonb,
  created_at timestamptz not null default now()
);
create table public.table_room_members (
  room_id uuid not null references public.table_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
alter table public.campaign_characters
  add column room_id uuid references public.table_rooms(id) on delete cascade,
  add column status text not null default 'accepted' check (status in ('accepted', 'offered')),
  alter column run_id drop not null;
```

Upgrade, in this order, before the indexes:
1. For each `(owner_id, run_id)` that has a row with `player_id is not null`: insert a room (`name = left(campaign_title, 80)`, falling back to `'My table'` when empty; `run_id`; `campaign_title`; `playing = true`) and set `room_id` on every row of that group.
2. Where one `player_id` holds more than one row in a room, keep the row with the lowest `id` and set `player_id = null` on the others.
3. Insert one member per distinct `(room_id, player_id)`, `display_name = coalesce(nullif(left(auth.users.raw_user_meta_data->>'display_name', 60), ''), 'Player')`.
4. `alter table public.campaign_characters drop column invite_token, drop column invite_expires;`

Then:

```sql
create unique index campaign_characters_room_hero on public.campaign_characters (room_id, hero_id) where room_id is not null;
create unique index campaign_characters_room_holder on public.campaign_characters (room_id, player_id) where room_id is not null and player_id is not null;
drop function public.seed_campaign_characters(uuid, text, jsonb);
drop function public.list_campaign_characters(uuid);
drop function public.manage_campaign_character(uuid, text);
```

Functions, with these rules:
- `create_table_room`: signed in; fewer than 20 rooms owned, else raise `'You can run up to 20 tables.'`; `jsonb_array_length(p_party) <= 50`, else `'A table holds up to 50 heroes.'`; `left(p_title, 200)`; inserts heroes with `owner_id = auth.uid()`, `hero_id = (entry->>'id')::uuid`, `campaign_title`, `run_id = null`.
- `attach_table_room`: owner only, else `'Table unavailable.'`; sets `run_id`, `campaign_title`, `playing = false`; inserts party entries whose `id` is not already a `hero_id` in the room (`on conflict do nothing`); total heroes after insert `<= 50`, else the 50 message.
- `peek_table_room`: returns `{ name }` for an unexpired token, else `null`.
- `join_table_room`: unexpired token, else `'This invite is no longer valid. Ask your DM for a new one.'`; owner raises `'You run this table.'`; an existing member returns the room id; otherwise fewer than 12 members, else `'This table is full.'`; `display_name = coalesce(nullif(left(btrim(p_name), 60), ''), 'Player')`.
- `leave_table_room`: caller's member row deleted; their accepted hero gets `player_id = null`; their offered row is deleted.
- `list_table_rooms`: rooms owned (`role 'dm'`) and rooms joined (`role 'player'`, `heroName` = name on the accepted hero they hold, else null).
- `read_table_room`: caller is owner or member, else `'Table unavailable.'`. `runId` and `invite` only for the owner. A hero row is listed when `status = 'accepted'`, or the caller is the owner, or the caller's id is `player_id`. `sheet` is included when the caller is the owner, or holds the row, or (`share_sheets` and `status = 'accepted'`). `name`/`className`/`level` come from `sheet->'identity'->>'name'`, `sheet->>'class'`, `(sheet->>'level')::int`. `mine` = `player_id = auth.uid()`. Heroes ordered by name.

- [ ] **Step 4: Run the test and see it pass**

Run: `node scripts/test-table-rooms-db.mjs`
Expected: exits 0 with no output (same convention as `test-realm-db.mjs`).

- [ ] **Step 5: Commit**

```bash
git checkout -b table-rooms
git add supabase/migrations/202612040001_table_rooms.sql scripts/test-table-rooms-db.mjs package.json docs/superpowers
git commit -m "Add table rooms, members and the upgrade of shared heroes"
```

---

### Task 2: Playing in a room (database)

**Files:**
- Create: `supabase/migrations/202612040002_table_room_play.sql`
- Modify: `scripts/test-table-rooms-db.mjs` (apply the second migration after the first; append the assertions below)

**Interfaces:**
- Consumes: Task 1 tables and `read_table_room`.
- Produces (SQL, `authenticated` only):
  - `manage_table_room(p_room uuid, p_action text, p_arg jsonb default null) returns void` — owner only. Actions: `'new_invite'`, `'start'`, `'lobby'`, `'share_sheets'` (`p_arg` = `true|false`), `'publish'` (`p_arg` = player view), `'remove_member'` (`p_arg` = `"<user uuid>"`), `'delete'`.
  - `manage_room_hero(p_hero uuid, p_action text, p_user uuid default null) returns void` — `p_hero` is the row `id`. Owner actions: `'assign'` (needs `p_user`), `'free'`, `'award'`, `'accept'`, `'decline'`. Member actions: `'take'`, `'release'`.
  - `offer_room_hero(p_room uuid, p_sheet jsonb) returns uuid`
  - `save_campaign_character(p_id uuid, p_revision integer, p_sheet jsonb) returns integer` — replaced.

- [ ] **Step 1: Append the failing assertions**

Setup inside the test: a fresh room `Play` owned by `dm` with heroes `Iona`, `Kestrel`; `ana` and `ben` join. `heroId(name)` reads the row id from `read_table_room` as `dm`.

```js
// Take: one winner, one hero each
await as('authenticated', ana); await db.query("select manage_room_hero($1,'take')", [iona])
await as('authenticated', ben); await fail("select manage_room_hero($1,'take')", [iona], /already taken/i)
await as('authenticated', ana); await fail("select manage_room_hero($1,'take')", [kestrel], /already have a hero/i)
await as('authenticated', stranger); await fail("select manage_room_hero($1,'take')", [kestrel], /unavailable/i)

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
await as('authenticated', dm); await db.query("select manage_room_hero($1,'award')", [iona])
await db.exec('reset role'); ({ rows: [cur] } = await row())
await as('authenticated', ana); await db.query('select save_campaign_character($1,$2,$3)', [iona, cur.revision, { ...cur.sheet, level: 2 }])

// Offers: only without a hero, private until accepted, go to the offerer
await as('authenticated', ana); await fail('select offer_room_hero($1,$2)', [play, sheet('Extra')], /already have a hero/i)
await as('authenticated', ben)
const offer = (await db.query('select offer_room_hero($1,$2) as id', [play, sheet('Lark')])).rows[0].id
await fail('select offer_room_hero($1,$2)', [play, sheet('Mara')], /already/i)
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
await as('authenticated', stranger); await fail('select join_table_room($1,$2)', [before, 'S'], /invite/i)
await as('authenticated', dm); await db.query("select manage_table_room($1,'remove_member',$2)", [play, JSON.stringify(ben)])
r = (await db.query('select read_table_room($1) as r', [play])).rows[0].r
assert.equal(r.heroes.find((h) => h.id === offer).holder, null, 'a removed player frees their hero')
await as('authenticated', ana); await fail("select manage_table_room($1,'start')", [play], /unavailable/i)
await as('authenticated', dm); await db.query("select manage_table_room($1,'delete')", [play])
await fail('select read_table_room($1)', [play], /unavailable/i)
```

- [ ] **Step 2: Run it and see it fail**

Run: `node scripts/test-table-rooms-db.mjs`
Expected: fails on the missing second migration file.

- [ ] **Step 3: Write `supabase/migrations/202612040002_table_room_play.sql`**

Messages, exact: `'Table unavailable.'` (not owner / not member / unknown), `'That hero is already taken.'`, `'You already have a hero at this table.'`, `'Only the DM can change heroes once play has started.'`, `'That player is not at this table.'`, `'A table holds up to 50 heroes.'`, `'Invalid player view.'`, `'Character unavailable.'`, `'This action is unavailable for that character.'`.

Rules:
- `take`: caller is a member of the hero's room; one `update ... where id = p_hero and player_id is null and status = 'accepted'`; zero rows → "already taken"; `unique_violation` → "already have a hero".
- `release`: caller holds it and the room is not `playing`.
- `assign`: `p_user` is a member; hero free and accepted; same two failure messages as `take`.
- `award`: as the old `'award'` branch of `manage_campaign_character` (level below 20, not already awarded, `revision + 1`).
- `accept`: `status = 'offered'` → `'accepted'`, `player_id` unchanged. `decline`: delete the offered row.
- `offer_room_hero`: caller is a member holding no row in the room; room below 50 heroes; inserts `status = 'offered'`, `player_id = auth.uid()`, `owner_id` = room owner, `hero_id = gen_random_uuid()`, `campaign_title` from the room.
- `save_campaign_character`: `drop function` then recreate with the 2026-12-03 body, plus `status = 'accepted'` and `room_id is not null` in the row lookup.
- `publish`: copy the validation expression from `manage_live_table`'s `'publish'` branch into a helper `public.valid_player_view(p_view jsonb) returns boolean` (immutable, not granted to anyone; called from the definer function).
- `new_invite`: new token, expiry reset to 7 days. `remove_member`: same effect as that user calling `leave_table_room`.

- [ ] **Step 4: Run and pass**

Run: `node scripts/test-table-rooms-db.mjs`
Expected: exits 0.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/202612040002_table_room_play.sql scripts/test-table-rooms-db.mjs
git commit -m "Add hero taking, offers, awards and the room table view"
```

---

### Task 3: Client data layer

**Files:**
- Create: `src/dm/rooms.js`
- Create: `scripts/test-table-rooms.mjs`
- Modify: `src/dm/campaign-characters.js` (remove `seedCampaignCharacters`, `listCampaignCharacters`, `manageCampaignCharacter`; extend `applyCampaignSheets`)
- Modify: `src/dm/runs.js`, `src/data/high-forest.js` (`roomId` in `updateImportedRun` / `updateRun`)
- Modify: `scripts/test-campaign-characters.mjs` (only if an import it uses was removed)
- Modify: `package.json` (add `scripts/test-table-rooms.mjs` to the `node --test` list)

**Interfaces:**
- Consumes: the SQL functions of Tasks 1–2.
- Produces, from `src/dm/rooms.js`:
  - RPC wrappers, each returning the function's data and throwing `Error(message)`: `createTableRoom(name, runId, title, party)`, `attachTableRoom(roomId, runId, title, party)`, `listTableRooms()`, `peekTableRoom(token)`, `joinTableRoom(token, name)`, `leaveTableRoom(roomId)`, `readTableRoom(roomId)`, `manageTableRoom(roomId, action, arg)`, `manageRoomHero(heroRowId, action, userId)`, `offerRoomHero(roomId, sheet)`. `party` arguments are run party arrays; the wrappers convert with `roomPartyPayload`.
  - `roomPartyPayload(party) -> [{ id, sheet }]` — heroes without a full sheet are skipped (uses `campaignSheetFromHero`).
  - `roomRows(room) -> [{ id, hero_id, sheet, revision, level_awarded, claimed }]` — accepted heroes that carry a `sheet`, in the row shape `PartyPanel` and `applyCampaignSheets` already use.
  - `partyFromRoom(room) -> party[]` — `applyCampaignSheets([], roomRows(room))`.
  - `lobbyState(room) -> { mine, free, taken, offer, canTake, canRelease, canOffer }` — `mine` = my accepted hero or null; `offer` = my offered row or null; `canTake = !mine && !offer`; `canRelease = Boolean(mine) && !room.playing`; `canOffer = !mine && !offer`.
  - `inviteLink(token, origin) -> string` — `${origin}/tables/join#${token}`.
  - `rememberInvite(token, storage)`, `pendingInvite(storage) -> token|null`, `forgetInvite(storage)` — key `dnd-companion:pending-room-invite:v1`; `pendingInvite` returns null unless the stored value passes `readSharedLink('#' + value)`.
  - `joinMessage(error) -> string` — maps the Task 1 join errors to on-screen copy; unknown errors → `'Could not join this table. Try again.'`.
  - `roomSyncEnabled({ user, ready, roomId, configured, preview }) -> boolean`.
- `applyCampaignSheets(party, rows)` additionally appends a party member for each row whose `hero_id` is not in `party`: `{ id: row.hero_id, sourceId: null, name, className, level, hp, maxHp, ac, conditions, sheet }` using the same field mapping the function already applies.
- Runs: `changes.roomId` (a uuid or `null`) is stored as `run.roomId`; omitted means unchanged.

- [ ] **Step 1: Write the failing tests** in `scripts/test-table-rooms.mjs`

```js
test('room heroes become a party and new heroes are appended to a running party', () => {
  const room = { heroes: [hero('a', 'Asha'), { ...hero('b', 'Bryn'), status: 'offered' }, { ...hero('c', 'Corin'), sheet: undefined }] }
  assert.deepEqual(roomRows(room).map((r) => r.hero_id), ['a'])
  const party = partyFromRoom(room)
  assert.deepEqual([party.length, party[0].id, party[0].name, party[0].level], [1, 'a', 'Asha', 1])
  const grown = applyCampaignSheets(party, [...roomRows(room), { hero_id: 'z', sheet: sheet('Zed') }])
  assert.deepEqual(grown.map((h) => h.id), ['a', 'z'])
  assert.equal(applyCampaignSheets(party, [])[0], party[0])
})
test('lobby state follows holding, offering and play', () => {
  const free = { playing: false, heroes: [hero('a', 'Asha')] }
  assert.deepEqual(pick(lobbyState(free)), { canTake: true, canRelease: false, canOffer: true })
  const held = { playing: false, heroes: [{ ...hero('a', 'Asha'), mine: true, holder: 'me' }] }
  assert.deepEqual(pick(lobbyState(held)), { canTake: false, canRelease: true, canOffer: false })
  assert.equal(lobbyState({ ...held, playing: true }).canRelease, false)
  const offering = { playing: false, heroes: [{ ...hero('b', 'Bryn'), status: 'offered', mine: true }] }
  assert.deepEqual(pick(lobbyState(offering)), { canTake: false, canRelease: false, canOffer: false })
})
test('invite links round-trip and a remembered invite must look like a token', () => {
  const token = '11111111-1111-4111-8111-111111111111'
  assert.equal(inviteLink(token, 'https://x.test'), `https://x.test/tables/join#${token}`)
  const store = new Map(); const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }
  rememberInvite(token, storage); assert.equal(pendingInvite(storage), token)
  forgetInvite(storage); assert.equal(pendingInvite(storage), null)
  storage.setItem('dnd-companion:pending-room-invite:v1', 'javascript:alert(1)'); assert.equal(pendingInvite(storage), null)
})
test('join errors read as plain messages', () => {
  assert.match(joinMessage(new Error('This invite is no longer valid. Ask your DM for a new one.')), /no longer valid/)
  assert.match(joinMessage(new Error('This table is full.')), /full/)
  assert.equal(joinMessage(new Error('schema cache')), 'Could not join this table. Try again.')
})
test('room sync is off without an account, a room, or a cloud', () => {
  const on = { user: { id: 'u' }, ready: true, roomId: 'r', configured: true, preview: false }
  assert.equal(roomSyncEnabled(on), true)
  for (const off of [{ user: null }, { roomId: null }, { configured: false }, { preview: true }, { ready: false }])
    assert.equal(roomSyncEnabled({ ...on, ...off }), false)
})
test('a run remembers its room', () => {
  const run = startImportedRun(pkg, party)
  const attached = updateImportedRun(run, { roomId: 'r1' }, pkg)
  assert.equal(attached.roomId, 'r1')
  assert.equal(updateImportedRun(attached, { notes: 'n' }, pkg).roomId, 'r1')
  assert.equal(updateImportedRun(attached, { roomId: null }, pkg).roomId, null)
  assert.equal(updateRun(startRun(party), { roomId: 'r1' }).roomId, 'r1')
})
```

`pick` keeps `canTake`, `canRelease`, `canOffer`. `rooms.js` must import nothing that touches `window` at module load, so this file runs under plain Node.

- [ ] **Step 2: Run and see it fail**

Run: `node --test scripts/test-table-rooms.mjs`
Expected: FAIL, cannot find `../src/dm/rooms.js`.

- [ ] **Step 3: Implement `src/dm/rooms.js` and the three modifications**

- [ ] **Step 4: Run and pass**

Run: `node --test scripts/test-table-rooms.mjs scripts/test-campaign-characters.mjs scripts/test-dm-table.mjs`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/dm/rooms.js src/dm/campaign-characters.js src/dm/runs.js src/data/high-forest.js scripts/test-table-rooms.mjs scripts/test-campaign-characters.mjs package.json
git commit -m "Add the client data layer for table rooms"
```

---

### Task 4: The DM's room panel inside a session

**Files:**
- Create: `src/dm/useTableRoom.js`, `src/dm/RoomPanel.jsx`, `src/dm/qr.js`, `src/dm/QrCode.jsx`
- Delete: `src/dm/useCampaignParty.js`
- Modify: `src/dm/SessionWorkspace.jsx`, `src/dm/PartyPanel.jsx`, `src/dm/ImportedRun.jsx`, `src/pages/DMHelper.jsx` (`ForestRun`), `package.json` (dependency)
- Test: `scripts/test-table-rooms.mjs`

**Interfaces:**
- Consumes: everything Task 3 produces.
- Produces:
  - `useTableRoom({ roomId, runId, onSync }) -> { enabled, room, rows, error, act, changeHero, refresh }` — polls `readTableRoom(roomId)` every 2500 ms while `roomSyncEnabled`; `rows = roomRows(room)`; calls `onSync(rows)` with rows whose `revision` changed or that are new; `act(fn)` runs an RPC then refreshes; `changeHero(heroId, update)` keeps the queued, revision-checked save from `useCampaignParty`.
  - `SessionWorkspace` gains props `roomId` and `onRoom(roomId|null)`; `ImportedRun` and `ForestRun` pass `run.roomId` and `(roomId) => change({ roomId })`.
  - `qrMatrix(text) -> boolean[][]` exported from `src/dm/QrCode.jsx`'s sibling pure module `src/dm/qr.js` (so it can be tested without React); `<QrCode value label />` renders an `<svg role="img" aria-label={label}>` with class `bg-parchment text-ink`, modules `fill="currentColor"`, a 4-module quiet zone.

- [ ] **Step 1: Add the failing test**

```js
test('a QR matrix is square, deterministic and has finder corners', async () => {
  const { qrMatrix } = await import('../src/dm/qr.js')
  const m = qrMatrix('https://x.test/tables/join#11111111-1111-4111-8111-111111111111')
  assert.ok(m.length >= 21); assert.ok(m.every((row) => row.length === m.length))
  assert.deepEqual([m[0][0], m[0][6], m[6][0], m[3][3], m[1][1]], [true, true, true, true, false])
  assert.deepEqual(m, qrMatrix('https://x.test/tables/join#11111111-1111-4111-8111-111111111111'))
})
```

- [ ] **Step 2: Run and see it fail**

Run: `node --test scripts/test-table-rooms.mjs`
Expected: FAIL, cannot find `../src/dm/qr.js`.

- [ ] **Step 3: Install the dependency and implement `src/dm/qr.js` and `src/dm/QrCode.jsx`**

Run: `npm install qrcode-generator@^2.0.4`
`qrMatrix` uses type number `0` (automatic) and error correction `'M'`.

- [ ] **Step 4: Implement `useTableRoom.js`; replace `useCampaignParty` in `SessionWorkspace.jsx`**

`syncVitals` keeps working unchanged against `shared.rows` / `shared.changeHero`. The `shared.error` banner shows only when a room is attached.

- [ ] **Step 5: Implement `RoomPanel.jsx` and mount it at the top of the Party tab**

States and copy:
- Cloud off: render nothing.
- Signed out: `Sign in to invite players` linking to `/account` with `state={{ from: '/dm-helper' }}`.
- No room on this run: text field `Table name` (default: the campaign title, max 80) and button `Create a table room` → `createTableRoom(name, runId, title, party)` then `onRoom(id)`.
- Room attached and `room.runId === runId`:
  - Invite: read-only link field, `Copy link`, `Share` (only when `navigator.share` exists; `navigator.share({ title: room.name, url })`), the QR code (label `QR code to join ${room.name}`), `Replace link` behind a confirm step with the text `The old link stops working. Players already at the table stay.`
  - Members: name, hero name or `No hero yet`, a `<select>` `Assign a hero` of free accepted heroes, `Free hero`, `Remove` (confirm step).
  - Offers: for each offered hero: name, class, level, `View sheet` (expands `CompanionSheetPages`), `Accept`, `Decline`.
  - `Start play` / `Back to lobby` (one button, by `room.playing`), checkbox `Players can see each other's sheets`.
  - `Delete this table` using the existing `DeleteControl` component, description `Players lose access to this table and its heroes. Your session stays on this device.`; on success `onRoom(null)`.
- Room attached and `room.runId !== runId`: `This table has moved on to ${room.campaignTitle}.` and button `Use this session for the table again` → `attachTableRoom(roomId, runId, title, party)`.
- `readTableRoom` fails with "unavailable": `This table no longer exists.` and button `Disconnect this session` → `onRoom(null)`.

- [ ] **Step 6: Update `PartyPanel.jsx`**

Remove the claim-link controls from `Assignment`. Keep `Award next level` (now `manageRoomHero(row.id, 'award')` through `shared.act`) and change the sheet link to `/tables/${roomId}?hero=${row.id}`. Status line: `Held by ${memberName}` or `Free`.

- [ ] **Step 7: Verify**

Run: `node --test scripts/test-table-rooms.mjs && npm run build`
Expected: tests pass; build completes with no error. `grep -r "useCampaignParty\|seedCampaignCharacters" src` prints nothing.

- [ ] **Step 8: Commit**

```bash
git add -A src/dm src/pages/DMHelper.jsx package.json package-lock.json scripts/test-table-rooms.mjs
git commit -m "Add the DM room panel with invite link, QR code and member controls"
```

---

### Task 5: Next campaign with the same table, and showing the table to members

**Files:**
- Modify: `src/pages/DMHelper.jsx` (start screen, `begin`)
- Modify: `src/dm/table-sharing.js`, `src/dm/LiveTableShare.jsx`
- Modify: `src/dm/ImportedRun.jsx`, `src/pages/DMHelper.jsx` (`ForestRun`) to pass `roomId` to `LiveTableShare`
- Test: `scripts/test-table-rooms.mjs`

**Interfaces:**
- Consumes: `listTableRooms`, `readTableRoom`, `partyFromRoom`, `attachTableRoom`, `manageTableRoom` (Task 3).
- Produces:
  - `mergeRoomParty(party, roomParty) -> party[]` in `src/dm/rooms.js` — room heroes first, then heroes of `party` whose `id` is not a room hero id; no duplicates.
  - `publishTargets({ roomId, anonymous }) -> ('room'|'link')[]` in `src/dm/table-sharing.js`.
  - `LiveTableShare` gains prop `roomId`.

- [ ] **Step 1: Add the failing tests**

```js
test('choosing a table puts its heroes first and keeps extra heroes once', () => {
  const room = [{ id: 'a' }, { id: 'b' }]
  assert.deepEqual(mergeRoomParty([{ id: 'x' }, { id: 'a' }], room).map((h) => h.id), ['a', 'b', 'x'])
  assert.deepEqual(mergeRoomParty([], room).map((h) => h.id), ['a', 'b'])
})
test('a view is published to the room, the anonymous link, or both', () => {
  assert.deepEqual(publishTargets({ roomId: 'r', anonymous: true }), ['room', 'link'])
  assert.deepEqual(publishTargets({ roomId: 'r', anonymous: false }), ['room'])
  assert.deepEqual(publishTargets({ roomId: null, anonymous: true }), ['link'])
  assert.deepEqual(publishTargets({ roomId: null, anonymous: false }), [])
})
```

- [ ] **Step 2: Run and see it fail**

Run: `node --test scripts/test-table-rooms.mjs`
Expected: FAIL, `mergeRoomParty` is not exported.

- [ ] **Step 3: Start screen**

In "1. Make a party", when the cloud is on and the DM is signed in and `listTableRooms()` returns rooms with `role === 'dm'`, show a `<select>` labelled `Play with my table` (first option `No table`). Choosing a room loads `readTableRoom`, sets `party` to `mergeRoomParty(party, partyFromRoom(room))`, and remembers the room id. Room heroes show without a `Remove` button and with the note `From ${room.name}`. In `begin()`, after the run is created and when a room is chosen: `await attachTableRoom(roomId, newRun.id, title, newRun.party)`, then save the run with `roomId`. If the attach fails, the run is still saved without a room and `startError` shows `The session started, but the table could not be connected: ${message}`.

- [ ] **Step 4: Publishing**

`LiveTableShare`: the `Show to players` and `Show board to players` buttons render when `publishTargets({ roomId, anonymous: Boolean(room) }).length > 0`, and send the view to each target (`manageTableRoom(roomId, 'publish', view)` and/or the existing `manageLiveTable(runId, 'publish', view)`). The status line reads `Players at your table are seeing ${title}.` when the room is a target. The anonymous link's own Start / Copy / Stop controls are unchanged, under a sub-heading `Link for a shared screen (no sign-in)`.

- [ ] **Step 5: Verify and commit**

Run: `node --test scripts/test-table-rooms.mjs scripts/test-table-sharing.mjs && npm run build`
Expected: pass; build clean.

```bash
git add src/pages/DMHelper.jsx src/dm scripts/test-table-rooms.mjs
git commit -m "Start a new campaign with an existing table and show the table view to members"
```

---

### Task 6: The player's side

**Files:**
- Create: `src/pages/TableRoom.jsx`, `src/pages/RoomHeroSheet.jsx`
- Delete: `src/pages/CampaignCharacters.jsx`
- Modify: `src/App.jsx` (routes), `src/realm/Account.jsx` (return path and default), `src/realm/Landing.jsx` (link)
- Test: `scripts/test-table-rooms.mjs`

**Interfaces:**
- Consumes: Task 3 wrappers and helpers; `CharacterSheet`, `EditCharacterProfile` from `src/pages/Companion.jsx`; `SheetTracker` from `src/components/CompanionSheetPages.jsx`; `advanceCampaignSheet`, `saveCampaignCharacter`; `Board` and `makeSharedView` as `LivePlayerTable.jsx` uses them; `addEntry`, `readLibrary`, `writeLibrary`, `validateSheet` from `src/pages/companion-library.js`.
- Produces:
  - Routes: `/tables` (My tables), `/tables/join` (token in the fragment), `/tables/:id` (room; `?hero=<row id>` opens a sheet), and `/campaign-characters/*` → a page with `Shared characters now live in your table. Ask your DM for the table link.` and a link to `/tables`.
  - `returnPathAllowed(path) -> boolean` exported from `src/dm/rooms.js`: true for `/dm-helper`, anything starting `/realm`, `/tables`, `/tables/join#<uuid>`, `/tables/<uuid>` with an optional `?hero=<uuid>`; false otherwise.
  - `<RoomHeroSheet row readOnly back backLabel onSaved />` — the editor moved out of `CampaignCharacters.jsx` (`CampaignLibrary`'s optimistic queue and the `Advancement` form), unchanged in behaviour; `readOnly` renders the sheet with no editor, tracker or level-up form.

- [ ] **Step 1: Add the failing test**

```js
test('only known in-app paths are accepted as a sign-in return path', () => {
  const id = '11111111-1111-4111-8111-111111111111'
  for (const ok of ['/dm-helper', '/realms', '/tables', `/tables/join#${id}`, `/tables/${id}`, `/tables/${id}?hero=${id}`])
    assert.equal(returnPathAllowed(ok), true, ok)
  for (const bad of ['//evil.test', 'https://evil.test', '/tables/../account', `/tables/join#${id}x`, `/tables/${id}?next=//evil.test`, undefined])
    assert.equal(returnPathAllowed(bad), false, String(bad))
})
```

- [ ] **Step 2: Run and see it fail**

Run: `node --test scripts/test-table-rooms.mjs`
Expected: FAIL, `returnPathAllowed` is not exported.

- [ ] **Step 3: `Account.jsx`**

Replace the inline whitelist with `returnPathAllowed`. Destination after sign-in: `pendingInvite()` → `/tables/join#${token}`; else an allowed `location.state.from`; else `/tables` (this replaces the old default `/realms`, whose tables do not exist on the live project).

- [ ] **Step 4: `TableRoom.jsx`**

- Cloud off: `Tables are available on the hosted app.`
- Signed out: on `/tables/join` call `rememberInvite(token)` first; then the `Sign in to continue` link to `/account` with `state={{ from }}`.
- **Join** (`/tables/join#token`): `peekTableRoom` → heading `Join ${name}?`, field `Your name` (default: the account's `display_name`, max 60), button `Join table` → `joinTableRoom` → `forgetInvite()` → navigate to `/tables/${id}` (replace). A null peek or a join error shows `joinMessage(error)` and a link `My tables`; `forgetInvite()` is called then too.
- **My tables** (`/tables`): `listTableRooms()`; each row links to `/tables/${id}` and shows the room name, campaign title, and `Your hero: ${heroName}` or `You run this table` or `No hero yet`. Empty: `Open the invite link from your DM to join a table.`
- **Room** (`/tables/:id`): polls `readTableRoom` every 2500 ms. Three tabs as `aria-pressed` buttons — `Lobby`, `My hero`, `Table`; opens on `Table` when `room.playing`, else `Lobby`. Errors: `This table is unavailable to your account.` with a link to `/tables`.
  - Lobby: heroes list (name, class, level, `Held by ${name}` / `Free`); `Take` on free heroes when `lobbyState(room).canTake`; `Give back` on mine when `canRelease`; a hero with a `sheet` and not mine has `View sheet` → `?hero=`; `Bring my own character` when `canOffer` — a `<select>` of this device's library characters (`readLibrary()`), submit → `offerRoomHero`, then the line `Waiting for your DM to accept ${name}.`; `Leave table` behind a confirm step.
  - My hero: `<RoomHeroSheet row={mine} />` plus `Save a copy to my library` → `addEntry(readLibrary(), sheet)`, `writeLibrary`, notice `Saved to your characters on this device. The copy does not change with the table.` With no hero: `Take a hero in the lobby first.`
  - Table: the published view rendered as `LivePlayerTable` renders it; with none, `Waiting for the DM to share a location`.
  - `?hero=<id>`: `<RoomHeroSheet>` for that row, `readOnly` unless `row.mine` or `room.role === 'dm'`; back link to the room.

- [ ] **Step 5: Routes and link**

`App.jsx`: lazy `TableRoom` on `/tables`, `/tables/join`, `/tables/:id`; `/campaign-characters/*` to the notice page (a small component in `TableRoom.jsx`). `Landing.jsx`: when `isSupabaseConfigured`, a link `My tables` to `/tables`, next to the existing realms link.

- [ ] **Step 6: Verify and commit**

Run: `node --test scripts/test-table-rooms.mjs && npm run build`
Expected: pass; build clean. `grep -r "CampaignCharacters\|campaign-characters/claim" src` prints only the notice route.

```bash
git add -A src scripts/test-table-rooms.mjs
git commit -m "Add the player room page: join, lobby, hero sheet and table view"
```

---

### Task 7: Documentation and full verification

**Files:**
- Modify: `docs/HOSTING.md`, `CLAUDE.md`

- [ ] **Step 1: `docs/HOSTING.md`**

Replace the section "Shared campaign characters" with "Table rooms": apply `202612040001_table_rooms.sql` then `202612040002_table_room_play.sql` in the Supabase SQL Editor **before** the new version is published; then the DM steps (Party tab → Create a table room → share the link or QR code → Start play), the player steps (open link → sign in → Join table → Take a hero), "next campaign" (Start a game → Play with my table), and the limits (20 / 12 / 50, 7-day link, Replace link). State that old per-character claim links no longer work.

- [ ] **Step 2: `CLAUDE.md`**

In "Map", add `src/dm/rooms.js`, `useTableRoom.js`, `RoomPanel.jsx` and `src/pages/TableRoom.jsx` under the DM Helper line, and note that a run may carry `roomId`.

- [ ] **Step 3: Run everything**

Run: `npm test`
Expected: every suite passes, including `test-table-rooms` and `test-table-rooms-db`.

Run: `npm run build`
Expected: completes with no error.

Run: `node scripts/e2e-dm-campaigns.mjs`
Expected: the walk-through passes with no cloud configured (Review Focus 5).

- [ ] **Step 4: Commit**

```bash
git add docs/HOSTING.md CLAUDE.md
git commit -m "Document table rooms and the migration order"
```

- [ ] **Step 5: Hand back to the owner — not automated**

The screens that talk to Supabase cannot be exercised by the test suite. After the owner applies both migrations to the live project, walk through with two accounts: create a room, join by link and by QR code, take a hero, edit HP as the player and see it on the DM side, award and record a level, start a second campaign with "Play with my table", replace the link, remove a player.

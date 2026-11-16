// Real PostgreSQL semantics in an ephemeral, in-memory database. No cloud access.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const db = new PGlite()
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  grant usage on schema public,auth to anon,authenticated,service_role;
  grant execute on function auth.uid() to anon,authenticated,service_role;
`)
const uid = '11111111-1111-4111-8111-111111111111'
const guest = '22222222-2222-4222-8222-222222222222'
const outsider = '33333333-3333-4333-8333-333333333333'
await db.query('insert into auth.users values ($1),($2),($3)', [uid,guest,outsider])
await db.exec(readFileSync('supabase/migrations/202611160001_spirit_realms.sql','utf8'))
// Migration must also be safe to re-run.
await db.exec(readFileSync('supabase/migrations/202611160001_spirit_realms.sql','utf8'))
async function as(role, id) { await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']); await db.exec(`set role ${role}`) }
async function fail(sql, args, pattern) { await assert.rejects(db.query(sql,args), pattern) }
await as('authenticated',uid)
const { rows: [created] } = await db.query("select create_realm('Elderglen','story',2,'Mira') as id")
const rid = created.id
const { rows: [realm] } = await db.query('select * from realms where id=$1',[rid])
assert.equal(realm.capacity,2)
await fail("insert into realm_events(realm_id,kind,author,content) values($1,'spirit','Imposter','Forged narration')",[rid],/permission denied/)
await fail('select * from realm_private',[],/permission denied/)
await fail('select * from realm_ai_requests',[],/permission denied/)
await as('authenticated',outsider)
assert.equal((await db.query('select * from realms')).rows.length,0,'outsiders cannot list realms')
assert.equal((await db.query('select * from realm_members')).rows.length,0,'outsiders cannot list members')
await fail('select save_realm_answers($1,$2)',[rid,{}],/Only the creator/)
await as('authenticated',guest)
assert.equal((await db.query('select join_realm($1,$2) as id',[realm.invite_code,'Rowan'])).rows[0].id,rid)
assert.equal((await db.query('select join_realm($1,$2) as id',[realm.invite_code,'Rowan'])).rows[0].id,rid,'rejoining does not consume a slot')
await as('authenticated',outsider)
await fail('select join_realm($1,$2)',[realm.invite_code,'Stranger'],/full/)
await as('anon',null)
await fail('select create_realm($1,$2,$3,$4)',['Bad','story',1,'Anon'],/permission denied/)
await fail('select * from realms',[],/permission denied/)
await as('authenticated',uid)
const answers = Object.fromEntries(Array.from({ length:10 },(_,i)=>[`q${i+1}`,`Answer ${i+1}`]))
await db.query('select save_realm_answers($1,$2)',[rid,answers])
await fail('select claim_spirit($1,$2,$3,$4)',[rid,uid,'generate',crypto.randomUUID()],/permission denied/)
await as('service_role',null)
const gen = crypto.randomUUID()
const genLease=(await db.query('select claim_spirit($1,$2,$3,$4) as lease',[rid,uid,'generate',gen])).rows[0].lease.lease_token
await fail('select claim_spirit($1,$2,$3,$4)',[rid,uid,'generate',crypto.randomUUID()],/another request/)
await as('authenticated',uid)
await fail('select save_realm_answers($1,$2)',[rid,answers],/generating/)
await as('service_role',null)
await db.query('select finish_spirit($1,$2,$3,$4,$5,p_lease=>$6)',[rid,uid,gen,'generate',{ world:{ description:'A test realm',opening:'The bells ring.',locations:['Gate'],factions:['Wardens'],quests:['Find the bell'] },memory:'The bell is alive.' },genLease])
await as('authenticated',uid)
assert.equal((await db.query('select phase from realms where id=$1',[rid])).rows[0].phase,'ready')
const sheet = { identity:{ name:'Mira' },hp:{ max:10,current:10 },inventory:[],conditions:[] }
await fail('select save_realm_hero($1,$2,$3)',[rid,'Mira',{...sheet,inventory:{}}],/Invalid inventory/)
await fail('select save_realm_hero($1,$2,$3)',[rid,'Mira',{...sheet,hp:{max:10,current:'invalid'}}],/Invalid hit points/)
await fail('select save_realm_hero($1,$2,$3)',[rid,'Mira',{...sheet,hp:{max:10,current:11}}],/Invalid hit points/)
await fail('select save_realm_hero($1,$2,$3)',[rid,'Mira',{...sheet,conditions:{}}],/Invalid conditions/)
await db.query('select save_realm_hero($1,$2,$3)',[rid,'Mira',sheet])
await fail('select save_realm_hero($1,$2,$3)',[rid,'Mira',sheet],/duplicate key/)
const heroId=(await db.query('select id from realm_heroes where user_id=$1',[uid])).rows[0].id
await as('authenticated',guest)
await db.query('select save_realm_hero($1,$2,$3)',[rid,'Rowan',{...sheet,identity:{name:'Rowan'}}])
await db.query('select touch_realm($1,$2)',[rid,false])
const guestHeroId=(await db.query('select id from realm_heroes where user_id=$1',[guest])).rows[0].id
await as('service_role',null)
const turn = crypto.randomUUID()
const turnLease=(await db.query('select claim_spirit($1,$2,$3,$4) as lease',[rid,uid,'turn',turn])).rows[0].lease.lease_token
await fail('select claim_spirit($1,$2,$3,$4)',[rid,guest,'turn',crypto.randomUUID()],/another request/)
const update = { hero_id:heroId,hp_delta:-3,inventory_add:['Brass key'],inventory_remove:[],conditions_add:['Frightened'],conditions_remove:[] }
const payload={narration:'The messenger hands you a key.',summary:'Mira met the messenger.',private_memory:'A spy follows.',state:{location:'Gate',quests:['Find the bell'],npcs:['Messenger'],inventory:[],combat:'None'},hero_updates:[update,{...update,hero_id:guestHeroId}]}
await db.query('select finish_spirit($1,$2,$3,$4,$5,$6,$7,$8)',[rid,uid,turn,'turn',payload,'I approach.',17,turnLease])
await as('authenticated',uid)
let saved=(await db.query('select sheet from realm_heroes where id=$1',[heroId])).rows[0].sheet
assert.equal(saved.hp.current,7,'HP saved with narration')
assert.deepEqual(saved.inventory,['Brass key'])
assert.deepEqual(saved.conditions,['Frightened'])
const absent=(await db.query('select sheet from realm_heroes where id=$1',[guestHeroId])).rows[0].sheet
assert.equal(absent.hp.current,10,'absent heroes are safe even if model tries to alter them')
assert.equal((await db.query('select * from realm_events')).rows.length,4,'opening, action, dice, narration saved')
await as('service_role',null)
assert.equal((await db.query('select claim_spirit($1,$2,$3,$4) as lease',[rid,uid,'turn',turn])).rows[0].lease.done,true,'completed turn retry is idempotent')
await fail('select finish_spirit($1,$2,$3,$4,$5,$6,p_lease=>$7)',[rid,uid,turn,'turn',payload,'Duplicate',turnLease],/expired/)
const failed = crypto.randomUUID()
const failedLease=(await db.query('select claim_spirit($1,$2,$3,$4) as lease',[rid,uid,'turn',failed])).rows[0].lease.lease_token
await db.query('select release_spirit($1,$2,$3)',[rid,failed,failedLease])
await fail('select finish_spirit($1,$2,$3,$4,$5,$6,p_lease=>$7)',[rid,uid,failed,'turn',payload,'Expired',failedLease],/expired/)
await as('authenticated',uid)
assert.equal((await db.query('select * from realm_events')).rows.length,4,'expired/duplicate requests cannot append events')
await as('authenticated',outsider)
assert.equal((await db.query('select * from realm_events')).rows.length,0)
assert.equal((await db.query('select * from realm_heroes')).rows.length,0)
await as('service_role',null)
const overdue = crypto.randomUUID()
const oldLease=(await db.query('select claim_spirit($1,$2,$3,$4) as lease',[rid,uid,'turn',overdue])).rows[0].lease.lease_token
await db.query("update realm_private set lock_until=now()-interval '1 second' where realm_id=$1",[rid])
await fail('select finish_spirit($1,$2,$3,$4,$5,$6,p_lease=>$7)',[rid,uid,overdue,'turn',payload,'Overdue action',oldLease],/expired/)
const replacement=(await db.query('select claim_spirit($1,$2,$3,$4) as lease',[rid,uid,'turn',overdue])).rows[0].lease.lease_token
assert.notEqual(oldLease,replacement,'retry gets a fresh attempt nonce')
await db.query('select release_spirit($1,$2,$3)',[rid,overdue,oldLease])
assert.equal((await db.query('select lock_nonce from realm_private where realm_id=$1',[rid])).rows[0].lock_nonce,replacement,'old worker cannot release new lease')
await fail('select finish_spirit($1,$2,$3,$4,$5,$6,p_lease=>$7)',[rid,uid,overdue,'turn',payload,'Late old worker',oldLease],/expired/)
await db.query('select finish_spirit($1,$2,$3,$4,$5,$6,p_lease=>$7)',[rid,uid,overdue,'turn',payload,'Replacement action',replacement])
assert.equal((await db.query('select * from realm_events')).rows.length,6,'only replacement worker can save the next turn')
console.log('PASS: migration and rerun, Auth/RLS, secret isolation, room capacity, idempotent joins, creator-only drafts, immutable character ownership, service-only AI, serialized turns, atomic saves, resource changes, absent-player protection, duplicate retries and expired leases.')
await db.close()

import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { starterHero, validateHero, buildStarterSheet } from '../src/realm/model.js'
import { customizeSheet, equipItem, normalizeInventory } from '../src/realm/character.js'
const hero = starterHero('fighter','Mira')
assert.equal(buildStarterSheet({...hero,equippedItems:['chain-mail','shield']},'5e-2024').ac,18)
assert.throws(()=>buildStarterSheet({...hero,equippedItems:['missing']},'5e-2024'),/not available/)
hero.abilityMethod='pointbuy'
hero.abilities={strength:15,dexterity:15,constitution:15,intelligence:8,wisdom:8,charisma:8}
assert.equal(validateHero(hero,'5e-2024'),'')
assert.ok(validateHero({...hero,abilities:{...hero.abilities,wisdom:9}},'5e-2024'))
assert.ok(validateHero({...hero,abilities:{...hero.abilities,wisdom:8.5}},'5e-2024'))
assert.ok(validateHero({...hero,abilities:{strength:15}},'5e-2024'))
const sheet=buildStarterSheet(hero,'5e-2024')
assert.equal(sheet.abilities.method,'pointbuy')
const equipped=equipItem(equipItem(sheet,'chain-mail',true),'shield',true)
assert.equal(equipped.ac,18)
const withLeather={...equipped,inventory:[...equipped.inventory,{id:'second-body',name:'Leather armor',qty:1,armor:{base:99},slot:'body'}]}
const lighter=equipItem(withLeather,'second-body',true)
assert.equal(lighter.ac,15)
assert.equal(lighter.inventory.filter(x=>x.slot==='body' && x.equipped).length,1)
assert.equal(sheet.inventory[1].equipped,false)
assert.deepEqual(customizeSheet(sheet,{title:'Warden',hp:{current:1}}).hp,sheet.hp)
assert.equal(normalizeInventory({inventory:['Brass key']})[0].id,'item-0')
assert.equal(normalizeInventory({inventory:[{name:'Plate',weight:0}]})[0].weight,65)
const legacyGear={...sheet,inventory:['Rapier','Short sword','Scimitar','Handaxe','Light crossbow','Longbow','Wooden shield']}
assert.deepEqual(normalizeInventory(legacyGear).map(x=>x.weight),[2,2,3,2,5,2,6])
for(let i=0;i<7;i++) assert.equal(equipItem(legacyGear,`item-${i}`,true).inventory[i].equipped,true)
const legacy={...sheet,inventory:[{id:'plate-legacy',name:'Plate',qty:1,weight:0,armor:{key:'plate',baseAC:99}},...sheet.inventory]}
assert.equal(equipItem(equipItem(legacy,'plate-legacy',true),'shield',true).ac,20)
const handSheet={...sheet,inventory:[...sheet.inventory,{id:'axe',name:'Greataxe'},{id:'knife',name:'Dagger'},{id:'staff',name:'Quarterstaff'}]}
const twoHands=equipItem(equipItem(handSheet,'shield',true),'axe',true)
assert.equal(twoHands.inventory.find(x=>x.id==='shield').equipped,false)
assert.equal(equipItem(twoHands,'shield',true).inventory.find(x=>x.id==='axe').equipped,false)
const holding=equipItem(equipItem(equipItem(handSheet,'knife',true),'staff',true),'shield',true)
assert.equal(holding.inventory.filter(x=>x.equipped && x.slot==='hand').length,1)
assert.throws(()=>customizeSheet(sheet,{look:{outfit:'invalid'}}))
const images={avatarUrl:'data:image/png;base64,'+'A'.repeat(80000),bannerUrl:'data:image/webp;base64,'+'B'.repeat(170000)}
const pictured=customizeSheet(sheet,images)
assert.deepEqual(pictured.hp,sheet.hp)
assert.equal(pictured.identity.bannerUrl,images.bannerUrl)
for(const value of ['javascript:alert(1)','data:image/svg+xml;base64,AAAA','data:image/png;base64,AAAA<script>']) assert.throws(()=>customizeSheet(sheet,{bannerUrl:value}))
assert.throws(()=>customizeSheet(sheet,{bannerUrl:'data:image/png;base64,'+'A'.repeat(180000)}))
const db=new PGlite()
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema public,auth to anon,authenticated,service_role; grant execute on function auth.uid() to anon,authenticated,service_role;`)
for(const path of ['202611160001_spirit_realms.sql','202611160002_hero_customization.sql','202611160002_hero_customization.sql','202611160003_character_images.sql','202611160003_character_images.sql']) await db.exec(readFileSync(`supabase/migrations/${path}`,'utf8'))
const uid='11111111-1111-4111-8111-111111111111', other='22222222-2222-4222-8222-222222222222'
await db.query('insert into auth.users values ($1),($2)',[uid,other])
await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid])
const rid=(await db.query("select create_realm('Test','5e-2024',2,'Mira') as id")).rows[0].id
await db.query("update realms set phase='ready' where id=$1",[rid])
await assert.rejects(db.query('select save_realm_hero($1,$2,$3)',[rid,'Mira',{...sheet,identity:{...sheet.identity,bannerUrl:'javascript:alert(1)'}}]),/Invalid character image/)
await db.query('select save_realm_hero($1,$2,$3)',[rid,'Mira',pictured])
await db.exec('set role authenticated')
let result=(await db.query('select customize_realm_hero($1,$2) as h',[rid,{title:'Warden',look:{outfit:'robes'},hp:{current:1},name:'Imposter'}])).rows[0].h
assert.equal(result.name,'Mira'); assert.deepEqual(result.sheet.hp,sheet.hp); assert.equal(result.sheet.identity.look.outfit,'robes')
assert.equal(result.sheet.identity.bannerUrl,images.bannerUrl)
result=(await db.query('select customize_realm_hero($1,$2) as h',[rid,{...images,hp:{current:1},inventory:[]}])).rows[0].h
assert.deepEqual(result.sheet.hp,sheet.hp); assert.deepEqual(result.sheet.inventory,JSON.parse(JSON.stringify(sheet.inventory)))
assert.equal(result.sheet.identity.avatarUrl,images.avatarUrl)
for(const bannerUrl of ['javascript:alert(1)','data:image/svg+xml;base64,AAAA','data:image/png;base64,AAAA<script>']) await assert.rejects(db.query('select customize_realm_hero($1,$2)',[rid,{bannerUrl}]),/Invalid avatar URL/)
await db.query('select equip_realm_item($1,$2,true)',[rid,'chain-mail'])
result=(await db.query('select equip_realm_item($1,$2,true) as h',[rid,'shield'])).rows[0].h
assert.equal(result.sheet.ac,18); assert.deepEqual(result.sheet.hp,sheet.hp)
await db.exec('reset role')
await db.query('update realm_heroes set sheet=$2 where realm_id=$1',[rid,withLeather])
await db.exec('set role authenticated')
result=(await db.query('select equip_realm_item($1,$2,true) as h',[rid,'second-body'])).rows[0].h
assert.equal(result.sheet.ac,15,'server ignores forged armor metadata')
assert.equal(result.sheet.inventory.filter(x=>x.slot==='body' && x.equipped).length,1)
await db.exec('reset role')
await db.query('update realm_heroes set sheet=$2 where realm_id=$1',[rid,legacy])
await db.exec('set role authenticated')
await db.query('select equip_realm_item($1,$2,true)',[rid,'plate-legacy'])
result=(await db.query('select equip_realm_item($1,$2,true) as h',[rid,'shield'])).rows[0].h
assert.equal(result.sheet.ac,20,'legacy Plate and Shield use canonical armor')
await db.exec('reset role')
await db.query('update realm_heroes set sheet=$2 where realm_id=$1',[rid,handSheet])
await db.exec('set role authenticated')
await db.query('select equip_realm_item($1,$2,true)',[rid,'shield'])
result=(await db.query('select equip_realm_item($1,$2,true) as h',[rid,'axe'])).rows[0].h
assert.equal(result.sheet.inventory.find(x=>x.id==='shield').equipped,false)
result=(await db.query('select equip_realm_item($1,$2,true) as h',[rid,'shield'])).rows[0].h
assert.equal(result.sheet.inventory.find(x=>x.id==='axe').equipped,false)
await db.query('select equip_realm_item($1,$2,true)',[rid,'knife'])
result=(await db.query('select equip_realm_item($1,$2,true) as h',[rid,'staff'])).rows[0].h
assert.equal(result.sheet.inventory.filter(x=>x.equipped && x.slot==='hand').length,1)
await db.exec('reset role')
await db.query('update realm_heroes set sheet=$2 where realm_id=$1',[rid,legacyGear])
await db.exec('set role authenticated')
for(let i=0;i<7;i++) {
  result=(await db.query('select equip_realm_item($1,$2,true) as h',[rid,`item-${i}`])).rows[0].h
  assert.equal(result.sheet.inventory[i].equipped,true)
}
assert.deepEqual(result.sheet.inventory.map(x=>x.weight),[2,2,3,2,5,2,6])
assert.equal(result.sheet.inventory[6].armor.bonus,2)
await assert.rejects(db.query('select equip_realm_item($1,$2,true)',[rid,'absent']),/not available/)
await assert.rejects(db.query('select customize_realm_hero($1,$2)',[rid,{accent:'invalid'}]),/Invalid/)
await db.exec('reset role')
await db.query("update realm_private set lock_until=now()+interval '1 minute' where realm_id=$1",[rid])
await db.exec('set role authenticated')
await assert.rejects(db.query('select customize_realm_hero($1,$2)',[rid,{title:'Blocked'}]),/Spirit is working/)
await assert.rejects(db.query('select equip_realm_item($1,$2,false)',[rid,'shield']),/Spirit is working/)
await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other])
await assert.rejects(db.query('select customize_realm_hero($1,$2)',[rid,{title:'Stolen'}]),/membership/)
await db.exec('reset role; set role anon')
await assert.rejects(db.query('select customize_realm_hero($1,$2)',[rid,{}]),/permission denied/)
await db.close()
console.log('PASS: point buy, immutable customization, equipment AC, migration rerun, ownership, grants and Spirit locking')

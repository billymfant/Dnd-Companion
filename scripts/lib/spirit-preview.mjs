// Local-only test backend. Never imported by application or production bundles.
import { createServer } from 'node:http'
import { randomUUID, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { deriveSheet } from '../../src/lib/rules.js'
import { QUESTIONS, RULESETS, validateRealm } from '../../src/realm/model.js'

import { createLiveAI, resolveLive, commitLive } from './live-ai.mjs'
import { equipItem, customizeSheet } from '../../src/realm/character.js'
export const PREVIEW_EMAIL = 'admin@spirit.local'
const uid = '11111111-1111-4111-8111-111111111111'
const now = () => new Date().toISOString()
const answers = Object.fromEntries(QUESTIONS.map(q => [q.id,q.suggestions[0]]))
function world(name) {
  return { description:`${name} is a forest realm of lantern-lit villages, ancient promises and forgotten watchtowers. This is sample content for the local preview; live AI generation is not connected.`, opening:'[Scripted preview] The silver bells of Elderglen ring through the mist. Beneath an ancient oak, a messenger holds a sealed letter. Beyond her, a trail leads toward a ruined watchtower. What do you do?', locations:['Elderglen village','The old watchtower','The Whispering Wood'], factions:['The Lantern Keepers','The Thorn Court'], quests:['Discover why the watchtower bell is ringing'] }
}
function seed() {
  const readyId = randomUUID(), draftId = randomUUID()
  const make = (id,name,phase,ruleset) => ({id,owner_id:uid,name,ruleset,capacity:8,invite_code:randomBytes(6).toString('hex').toUpperCase(),phase,answers:phase==='ready'?answers:{},world:phase==='ready'?world(name):{},state:phase==='ready'?{location:'Elderglen village',quests:['Discover why the watchtower bell is ringing'],npcs:['A messenger beneath the oak'],inventory:[],combat:'No active encounter.'}:{},recap:phase==='ready'?'You have arrived in Elderglen. A messenger waits with a letter. Your adventure is ready to begin.':'',revision:0,created_at:now()})
  const realms=[make(readyId,'Elderglen · Sample Adventure','ready','5e-2014'),make(draftId,'Your Unwritten Realm','draft','story')]
  const sheet=deriveSheet({raceKey:'human',classKey:'fighter',backgroundKey:'soldier',level:1,abilities:{method:'standard',base:{strength:15,dexterity:13,constitution:14,intelligence:8,wisdom:12,charisma:10}},classSkills:['acrobatics','perception'],identity:{name:'Rowan Ashford',description:'A wandering guardian with a weathered map and a promise to keep.',backstory:'A former soldier seeking a missing friend.'}})
  sheet.ruleset='5e-2014'
  return { realms, members:realms.map(r=>({realm_id:r.id,user_id:uid,display_name:'Preview Admin',last_seen_at:now(),last_read_sequence:0,is_present:false,joined_at:now()})), heroes:[{id:randomUUID(),realm_id:readyId,user_id:uid,name:sheet.identity.name,sheet,created_at:now()}], events:[{id:1,realm_id:readyId,user_id:null,kind:'spirit',author:'Spirit of the Realm · Preview',content:realms[0].world.opening,created_at:now()}], completed:[] }
}

export function createPreviewBackend({ password, filename, fetchImpl, localToken } = {}) {
  if (!password) throw new Error('A preview password is required.')
  let db = filename && existsSync(filename) ? JSON.parse(readFileSync(filename,'utf8')) : seed()
  const ai=createLiveAI({fetchImpl,localToken}), locks=new Set()
  db.private_memory ||= {}; db.responses ||= {}
  const save=()=>{if(filename){mkdirSync(dirname(filename),{recursive:true});writeFileSync(filename+'.tmp',JSON.stringify(db,null,2));renameSync(filename+'.tmp',filename)}}
  save()
  const payload=Buffer.from(JSON.stringify({sub:uid,exp:Math.floor(Date.now()/1000)+86400,aud:'authenticated',role:'authenticated'})).toString('base64url')
  const token=`${Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url')}.${payload}.${randomBytes(32).toString('base64url')}`
  const refresh=randomBytes(24).toString('hex')
  const user={id:uid,aud:'authenticated',role:'authenticated',email:PREVIEW_EMAIL,user_metadata:{display_name:'Preview Admin'},created_at:now()}
  const session=()=>({access_token:token,refresh_token:refresh,token_type:'bearer',expires_in:86400,expires_at:Math.floor(Date.now()/1000)+86400,user})
  const append=(rid,kind,author,content,requestId)=>{const event={id:Math.max(0,...db.events.map(e=>e.id))+1,realm_id:rid,user_id:kind==='spirit'?null:uid,kind,author,content,request_id:requestId,created_at:now()};db.events.push(event);return event}
  return createServer(async(req,res)=>{
    if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)){res.writeHead(403);res.end();return}
    const origin=req.headers.origin
    if(origin && !/^http:\/\/(localhost|127\.0\.0\.1):5174$/.test(origin)){res.writeHead(403);res.end();return}
    const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':origin || 'http://localhost:5174','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'GET,POST,DELETE,OPTIONS','Vary':'Origin'}
    const send=(data,status=200)=>{res.writeHead(status,headers);res.end(JSON.stringify(data))}
    if(req.method==='OPTIONS'){send({});return}
    try {
      const url=new URL(req.url,'http://127.0.0.1'), path=url.pathname
      let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>500000)throw new Error('Preview request is too large.')}
      const body=raw?JSON.parse(raw):{}
      if(path==='/auth/v1/token'){
        if(url.searchParams.get('grant_type')==='refresh_token'?body.refresh_token===refresh:body.email?.toLowerCase()===PREVIEW_EMAIL&&body.password===password){send(session());return}
        send({error:'invalid_grant',error_description:'Invalid preview ID or password. Use the supplied local preview login.',msg:'Invalid preview ID or password.'},400);return
      }
      if(path==='/auth/v1/signup'){send({msg:'This is the local preview. Sign in with the supplied preview account. Real registration needs the online backend.'},400);return}
      if(req.headers.authorization!==`Bearer ${token}`){send({message:'Sign in with the local preview account.',error:'Sign in with the local preview account.'},401);return}
      if(path==='/preview-admin/ai/status' && req.method==='GET'){send(ai.status());return}
      if(path==='/preview-admin/ai/connect' && req.method==='POST'){send(await ai.connect(body));return}
      if(path==='/preview-admin/ai/disconnect' && ['POST','DELETE'].includes(req.method)){ai.disconnect();send(ai.status());return}
      if(path==='/auth/v1/user'){send(user);return}
      if(path==='/auth/v1/logout'){send({});return}
      if(path.startsWith('/rest/v1/rpc/')){
        const op=path.split('/').at(-1)
        if(op==='create_realm'){
          if(!body.p_name?.trim()||!RULESETS.some(r=>r.id===body.p_ruleset)||!Number.isInteger(body.p_capacity)||body.p_capacity<1||body.p_capacity>8)throw new Error('Choose a realm name, rules system and 1–8 places.')
          const id=randomUUID()
          db.realms.unshift({id,owner_id:uid,name:body.p_name.trim(),ruleset:body.p_ruleset,capacity:body.p_capacity,invite_code:randomBytes(6).toString('hex').toUpperCase(),phase:'draft',answers:{},world:{},state:{},recap:'',revision:0,created_at:now()})
          db.members.push({realm_id:id,user_id:uid,display_name:'Preview Admin',last_seen_at:now(),last_read_sequence:0,is_present:true,joined_at:now()})
          save();send(id);return
        }
        if(op==='join_realm'){
          const realm=db.realms.find(r=>r.invite_code===body.p_code?.trim().toUpperCase())
          if(!realm)throw new Error('No preview realm has that invite code.')
          send(realm.id);return
        }
        if(!['save_realm_answers','save_realm_hero','touch_realm','equip_realm_item','customize_realm_hero'].includes(op)){send({message:'Unknown preview operation.'},404);return}
        const realm=db.realms.find(r=>r.id===body.p_realm)
        if(!realm)throw new Error('Preview realm not found.')
        if(locks.has(realm.id))throw new Error('Spirit is resolving an action; try again shortly.')
        if(['equip_realm_item','customize_realm_hero'].includes(op)){
          const hero=db.heroes.find(h=>h.realm_id===realm.id&&h.user_id===uid)
          if(realm.phase!=='ready'||!hero)throw new Error('Build your character in a ready realm first.')
          hero.sheet=op==='equip_realm_item'?equipItem(hero.sheet,body.p_item_id,body.p_equipped):customizeSheet(hero.sheet,body.p_customization)
          save();send(hero);return
        }
        if(op==='save_realm_answers'){if(realm.phase!=='draft')throw new Error('This realm is already generated.');realm.answers=body.p_answers}
        else if(op==='save_realm_hero'){
          if(db.heroes.some(h=>h.realm_id===realm.id&&h.user_id===uid))throw new Error('You already have a hero in this realm.')
          if(!body.p_sheet?.identity?.name)throw new Error('Give your hero a name.')
          db.heroes.push({id:randomUUID(),realm_id:realm.id,user_id:uid,name:body.p_name,sheet:body.p_sheet,created_at:now()})
        }else if(op==='touch_realm'){
          const member=db.members.find(m=>m.realm_id===realm.id&&m.user_id===uid)
          member.is_present=body.p_present;member.last_seen_at=now();member.last_read_sequence=Math.max(member.last_read_sequence,body.p_read||0)
        }else{send({message:'Unknown preview operation.'},404);return}
        save();send(null);return
      }
      if(path==='/functions/v1/spirit'){
        const realm=db.realms.find(r=>r.id===body.realm_id)
        if(!realm)throw new Error('Preview realm not found.')
        if(typeof body.request_id!=='string'||!body.request_id||body.request_id.length>100)throw new Error('Provide a request ID.')
        const requestKey=realm.id+':'+body.request_id
        if(db.responses[requestKey]){send(db.responses[requestKey]);return}
        if(locks.has(realm.id))throw new Error('Spirit is resolving another action. Retry shortly with the same request ID.')
        if(db.completed.includes(body.request_id)){send({ok:true,already_saved:true});return}
        if(ai.status().ready){
          locks.add(realm.id)
          try {
            const result=await resolveLive({ai,db,realm,body,userId:uid,validateRealm})
            const previous=structuredClone(db)
            try {
              commitLive({db,realm,body,result,append,userId:uid})
              const response={ok:true,...(result.answer?{answer:result.answer}:{})}
              db.responses[requestKey]=response;save();send(response)
            }catch(error){db=previous;throw error}
            return
          }finally{locks.delete(realm.id)}
        }
        if(db.completed.includes(body.request_id)){send({ok:true,already_saved:true});return}
        if(body.mode==='assist'){
          send({ok:true,answer:'[Scripted preview, not live AI]\n\nA fighter is a durable martial hero; a rogue excels at skills and stealth; a wizard learns versatile spells; a cleric supports the party with divine magic. Your highest ability should support your class, with Constitution helping you survive.\n\nThis sample shows where tailored build guidance will appear once the live AI backend is connected.'});return
        }
        if(body.mode==='generate'){
          const invalid=validateRealm(realm);if(invalid)throw new Error(invalid)
          realm.world=world(realm.name);realm.phase='ready';realm.state={location:'Elderglen village',quests:realm.world.quests,npcs:[],inventory:[],combat:'No active encounter.'};realm.recap=realm.world.opening
          append(realm.id,'spirit','Spirit of the Realm · Preview',realm.world.opening,body.request_id)
        }else if(body.mode==='turn'){
          const hero=db.heroes.find(h=>h.realm_id===realm.id&&h.user_id===uid)
          if(!hero)throw new Error('Build your character first.')
          if(!body.action?.trim())throw new Error('Write an action first.')
          append(realm.id,'player',hero.name,body.action,body.request_id)
          if(body.roll)append(realm.id,'dice',hero.name,`d20: ${Math.floor(Math.random()*20)+1}`,body.request_id)
          const count=db.events.filter(e=>e.realm_id===realm.id&&e.kind==='player').length
          const scenes=['The messenger offers you a brass key. “The watchtower,” she says. “Before sunset.” You can ask about the letter, inspect the key, or follow the trail.','The forest path opens onto a moss-covered bridge. An old lantern swings above the water. Beyond it, the watchtower bell rings once. Do you cross, inspect the lantern, or search the bank?','At the foot of the tower, a stone door bears three carved symbols: a leaf, a flame and a crescent moon. A shallow keyhole waits beneath them. What will you try?']
          append(realm.id,'spirit','Spirit of the Realm · Preview',`[Scripted preview]\n\n${scenes[(count-1)%scenes.length]}\n\nLive AI will respond specifically to your actions when connected.`,body.request_id)
          realm.recap=`Preview adventure: ${hero.name} arrived in ${realm.name}. Most recent action: ${body.action}`
          realm.state.npcs=['The messenger'];realm.state.location=count===1?'Elderglen village':count%3===2?'The forest bridge':'The old watchtower'
          if(count===1&&!hero.sheet.inventory.some(i=>(i.name||i)==='Brass key'))hero.sheet.inventory.push('Brass key')
        }else throw new Error('Unknown preview Spirit operation.')
        realm.revision++;db.completed.push(body.request_id);save();send({ok:true});return
      }
      if(path.startsWith('/rest/v1/')){
        const table=path.split('/').at(-1)
        const rid=url.searchParams.get(table==='realms'?'id':'realm_id')?.replace(/^eq\./,'')
        let rows=table==='realms'?db.realms.map(r=>({...r,realm_members:db.members.filter(m=>m.realm_id===r.id)})):table==='realm_members'?db.members:table==='realm_heroes'?db.heroes:table==='realm_events'?db.events:null
        if(!rows){send({message:'Unknown preview table.'},404);return}
        if(rid)rows=rows.filter(r=>(table==='realms'?r.id:r.realm_id)===rid)
        if(table==='realm_events'){
          const before=url.searchParams.get('id')?.replace(/^lt\./,'');if(before)rows=rows.filter(e=>e.id<Number(before))
          rows=[...rows].sort((a,b)=>b.id-a.id).slice(0,Number(url.searchParams.get('limit')||100))
        }
        if(req.headers.accept?.includes('vnd.pgrst.object')){if(!rows[0]){send({message:'Preview realm not found.'},404);return}send(rows[0]);return}
        send(rows);return
      }
      send({message:'Not found.'},404)
    }catch(error){send({message:error.message,error:error.message},400)}
  })
}

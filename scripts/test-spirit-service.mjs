// Execute the actual Edge handler with mocked Auth/DB/AI transports. SQL behavior
// itself is covered separately by test-realm-db.mjs. No external requests.
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { parseWorld, parseTurn, WORLD_SCHEMA, TURN_SCHEMA } from '../supabase/functions/_shared/realm.mjs'
import { modelData } from '../supabase/functions/_shared/presentation.mjs'

const uid='11111111-1111-4111-8111-111111111111', rid='22222222-2222-4222-8222-222222222222', hid='33333333-3333-4333-8333-333333333333'
const nonce='44444444-4444-4444-8444-444444444444'
const world={description:'A forest realm',opening:'Bells ring.',locations:['Gate'],factions:['Keepers'],quests:['Find the bell'],secrets:'The bell is alive.'}
const turn={narration:'The gate opens.',summary:'Mira arrived.',private_memory:'A spy watches.',state:{location:'Gate',quests:[],npcs:[],inventory:[],combat:'None'},hero_updates:[]}
let handler, calls=[], prompts=[], mode='normal', phase='draft'
const fixture={
  realms:()=>({id:rid,name:'Elderglen',ruleset:'story',phase,answers:Object.fromEntries(Array.from({length:10},(_,i)=>[`q${i+1}`,`Answer ${i+1}`])),world:{},state:{},recap:''}),
  realm_private:()=>({memory:'NEVER_SEND_TO_ASSISTANT'}),
  realm_heroes:()=>[{id:hid,user_id:uid,name:'Mira',sheet:{identity:{name:'Mira'},inventory:[]}}],
  realm_members:()=>[{user_id:uid,is_present:true,last_seen_at:new Date().toISOString()}],
  realm_events:()=>[],
}
class Query {
  constructor(table){this.table=table}
  select(){return this} eq(){return this} order(){return this} limit(){return this} single(){return this}
  then(resolve,reject){return Promise.resolve({data:fixture[this.table](),error:null}).then(resolve,reject)}
}
const admin={
  auth:{getUser:async token=>token==='valid-token'?{data:{user:{id:uid}},error:null}:{data:{user:null},error:{message:'bad token'}}},
  from:table=>new Query(table),
  rpc:async(name,args)=>{calls.push({name,args});return {data:name==='claim_spirit'?{done:mode==='duplicate',lease_token:nonce}:null,error:null}},
}
const source=readFileSync('supabase/functions/spirit/index.ts','utf8').replace(/^import .*\r?\n/gm,'')
const code=transformSync(source,{loader:'ts',format:'iife'}).code
const context=vm.createContext({
  Request,Response,AbortSignal,Uint32Array,crypto,console:{error:()=>{}},parseWorld,parseTurn,WORLD_SCHEMA,TURN_SCHEMA,modelData,
  createClient:()=>admin,
  Deno:{env:{get:key=>({SUPABASE_URL:'https://test.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-service',OPENAI_API_KEY:'test-ai-key'})[key]},serve:fn=>{handler=fn}},
  fetch:async(url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses')
    const body=JSON.parse(options.body),input=JSON.parse(body.input)
    prompts.push(input)
    if(mode==='upstream-failure')return new Response('{}',{status:500})
    const answer=body.text?JSON.stringify(input.task.startsWith('Generate')?world:mode==='bad-hero'?{...turn,hero_updates:[{hero_id:'unknown',hp_delta:-1,inventory_add:[],inventory_remove:[],conditions_add:[],conditions_remove:[]}]}:turn):'Choose a class you enjoy.'
    return new Response(JSON.stringify({status:'completed',output:[{content:[{type:'output_text',text:answer}]}]}))
  },
})
vm.runInContext(code,context)
async function invoke(body={},token='valid-token',method='POST'){
  calls=[];prompts=[]
  return handler(new Request('https://test.supabase.co/functions/v1/spirit',{method,headers:token?{Authorization:`Bearer ${token}`}:{},...(method==='POST'?{body:JSON.stringify({realm_id:rid,request_id:crypto.randomUUID(),mode:'generate',...body})}:{})}))
}
assert.equal((await invoke({},null,'OPTIONS')).status,200)
assert.equal((await invoke({},null)).status,401)
assert.equal((await invoke({},'bad-token')).status,401)
assert.equal((await invoke({realm_id:'bad'})).status,400)
assert.equal((await invoke({mode:'assist',question:'x'.repeat(16000)})).status,413)
let response=await invoke()
assert.equal(response.status,200)
assert.equal((await response.json()).ok,true)
assert.equal(calls.at(-1).name,'finish_spirit')
assert.equal(calls.at(-1).args.p_lease,nonce)
assert.equal(calls.at(-1).args.p_payload.memory,world.secrets)
assert.equal(prompts[0].worldbuilding.length,10)
phase='ready'
response=await invoke({mode:'turn',action:'Open the gate.',roll:true})
assert.equal(response.status,200)
assert.ok(calls.at(-1).args.p_roll>=1&&calls.at(-1).args.p_roll<=20)
assert.equal(prompts[0].private_memory,'NEVER_SEND_TO_ASSISTANT')
response=await invoke({mode:'assist',question:'Which class?',build:{classKey:'fighter'}})
assert.equal(response.status,200)
assert.equal((await response.json()).answer,'Choose a class you enjoy.')
assert.equal(JSON.stringify(prompts).includes('NEVER_SEND_TO_ASSISTANT'),false,'assistance never receives hidden DM memory')
mode='upstream-failure'
assert.equal((await invoke({mode:'turn',action:'Investigate.'})).status,400)
assert.equal(calls.at(-1).name,'release_spirit')
assert.equal(calls.at(-1).args.p_lease,nonce)
assert.equal(calls.some(c=>c.name==='finish_spirit'),false)
mode='bad-hero'
assert.equal((await invoke({mode:'turn',action:'Investigate.'})).status,400)
assert.equal(calls.at(-1).name,'release_spirit')
mode='duplicate'
response=await invoke({mode:'turn',action:'Investigate.'})
assert.equal((await response.json()).already_saved,true)
assert.equal(prompts.length,0,'completed retries never call the AI again')
console.log('PASS: actual Edge handler authentication, CORS, request validation, generation, lease propagation, server dice, secret-free assistance, upstream failure recovery, invalid hero rejection and duplicate retry handling. Transports mocked; no network.')

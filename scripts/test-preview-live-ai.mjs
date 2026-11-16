import test from 'node:test'
import assert from 'node:assert/strict'
import { createLiveAI } from './lib/live-ai.mjs'
test('connection validates upstream and never exposes key', async()=>{
 const calls=[]; const ai=createLiveAI({fetchImpl:async(url,opts)=>{calls.push({url,opts});return {ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:'Connected'}]}]})}}})
 assert.equal(ai.status().ready,false)
 await ai.connect({provider:'openai',api_key:'test-secret',model:'gpt-4.1-mini'})
 assert.equal(ai.status().ready,true);assert.ok(!JSON.stringify(ai.status()).includes('test-secret'))
 assert.equal(calls[0].url,'https://api.openai.com/v1/responses');assert.equal(JSON.parse(calls[0].opts.body).store,false)
 ai.disconnect();assert.equal(ai.status().ready,false)
})
test('upstream rejection cannot activate or disclose upstream body',async()=>{
 const ai=createLiveAI({fetchImpl:async()=>({ok:false,status:401,json:async()=>({error:'secret'})})})
 await assert.rejects(ai.connect({provider:'openai',api_key:'secret'}),/rejected/);assert.equal(ai.status().ready,false)
})
import {createPreviewBackend,PREVIEW_EMAIL} from './lib/spirit-preview.mjs'
test('settings require auth; live turn failures and duplicate requests preserve state',async(t)=>{
 let count=0,fail=false; const output={narration:'You inspect the bell.',summary:'The bell was inspected.',private_memory:'secret lore',state:{location:'Tower',quests:[],npcs:[],inventory:[],combat:'None'},hero_updates:[]}
 const backend=createPreviewBackend({password:'pw',fetchImpl:async()=>{count++;if(fail===true)return {ok:false,status:503};return {ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:count===1?'Connected':fail==='malformed'?'{"narration":':JSON.stringify(output)}]}]})}}})
 await new Promise(r=>backend.listen(0,'127.0.0.1',r));t.after(()=>backend.close());const base=`http://127.0.0.1:${backend.address().port}`
 const call=async(path,body,token,method='POST')=>{const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()}}
 assert.equal((await call('/preview-admin/ai/status',null,null,'GET')).status,401)
 const token=(await call('/auth/v1/token',{email:PREVIEW_EMAIL,password:'pw'})).data.access_token
 assert.equal((await call('/preview-admin/ai/connect',{provider:'openai',api_key:'key'},token)).data.ready,true)
 const realm=(await call('/rest/v1/realms',null,token,'GET')).data.find(r=>r.phase==='ready')
 const turn={realm_id:realm.id,request_id:'test-live-turn',mode:'turn',action:'Inspect bell',roll:true}
 fail=true;assert.equal((await call('/functions/v1/spirit',turn,token)).status,400)
 let events=(await call('/rest/v1/realm_events',null,token,'GET')).data;assert.equal(events.length,1)
 fail='malformed';const beforeInvalid=(await call('/rest/v1/realms',null,token,'GET')).data;assert.equal((await call('/functions/v1/spirit',turn,token)).status,400);assert.deepEqual((await call('/rest/v1/realms',null,token,'GET')).data,beforeInvalid);assert.equal((await call('/rest/v1/realm_events',null,token,'GET')).data.length,1)
 fail=false;assert.equal((await call('/functions/v1/spirit',turn,token)).status,200)
 const before=count;await call('/functions/v1/spirit',turn,token);assert.equal(count,before)
 events=(await call('/rest/v1/realm_events',null,token,'GET')).data;assert.equal(events.length,4)
 const realms=(await call('/rest/v1/realms',null,token,'GET')).data;assert.ok(!JSON.stringify(realms).includes('secret lore'))
})
import {resolveLive,commitLive} from './lib/live-ai.mjs'
test('validated resource changes and truthful supplied server roll commit together',async()=>{
 const hero={id:'hero',realm_id:'realm',user_id:'user',sheet:{hp:{max:12,current:10},inventory:['Torch'],conditions:['Poisoned']}}
 const realm={id:'realm',phase:'ready',revision:0,state:{},world:{},ruleset:'story'}
 const db={heroes:[hero],events:[],private_memory:{realm:'Hidden fact'}}
 let input;const turn={narration:'A trap costs two HP; you take a key.',summary:'A trap was sprung.',private_memory:'The trapmaker watches.',state:{location:'Tower',quests:[],npcs:[],inventory:[],combat:'None'},hero_updates:[{hero_id:'hero',hp_delta:-2,inventory_add:['Key'],inventory_remove:['Torch'],conditions_add:[],conditions_remove:['Poisoned']}]}
 const ai={ask:async(i)=>{input=i;return turn}},body={mode:'turn',action:'Open door',roll:true,request_id:'request'}
 const result=await resolveLive({ai,db,realm,body,userId:'user'})
 assert.ok(Number.isInteger(result.roll)&&result.roll>=1&&result.roll<=20);assert.equal(input.server_d20,result.roll);assert.equal(hero.sheet.hp.current,10)
 const events=[];commitLive({db,realm,body,result,userId:'user',append:(...args)=>events.push(args)})
 assert.equal(hero.sheet.hp.current,8);assert.deepEqual(hero.sheet.inventory,['Key']);assert.deepEqual(hero.sheet.conditions,[]);assert.equal(events[1][3],`d20: ${result.roll}`);assert.equal(db.private_memory.realm,'The trapmaker watches.')
})
test('assistance receives public context only and invalid hero deltas reject',async()=>{
 const realm={id:'r',phase:'ready',ruleset:'story'},db={heroes:[{id:'h',realm_id:'r',user_id:'u',sheet:{}}],events:[],private_memory:{r:'Do not reveal'}}
 await resolveLive({ai:{ask:async(input)=>{assert.ok(!JSON.stringify(input).includes('Do not reveal'));return 'Use a skill check.'}},db,realm,body:{mode:'assist',question:'What is a check?'},userId:'u'})
 await assert.rejects(resolveLive({ai:{ask:async()=>({narration:'ok',summary:'ok',private_memory:'ok',state:{location:'a',quests:[],npcs:[],inventory:[],combat:'none'},hero_updates:[{hero_id:'stranger',hp_delta:1,inventory_add:[],inventory_remove:[],conditions_add:[],conditions_remove:[]}]})},db,realm,body:{mode:'turn',action:'Go'},userId:'u'}),/inconsistent/)
})
test('overlapping turns are locked and retrying the same request cannot duplicate',async(t)=>{
 let release,entered;const gate=new Promise(r=>release=r),started=new Promise(r=>entered=r);let calls=0
 const narration={narration:'The path opens.',summary:'A path opened.',private_memory:'Hidden path.',state:{location:'Path',quests:[],npcs:[],inventory:[],combat:'None'},hero_updates:[]}
 const backend=createPreviewBackend({password:'pw',fetchImpl:async()=>{if(++calls>1){entered();await gate}return {ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:calls===1?'Connected':JSON.stringify(narration)}]}]})}}})
 await new Promise(r=>backend.listen(0,'127.0.0.1',r));t.after(()=>backend.close());const base=`http://127.0.0.1:${backend.address().port}`;let token
 const call=async(path,body)=>{const r=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()}}
 token=(await call('/auth/v1/token',{email:PREVIEW_EMAIL,password:'pw'})).data.access_token
 await call('/preview-admin/ai/connect',{provider:'openai',api_key:'key'})
 const realm=(await call('/rest/v1/realms')).data.find(r=>r.phase==='ready'),body={realm_id:realm.id,request_id:'overlap',mode:'turn',action:'Walk'}
 const first=call('/functions/v1/spirit',body);await started
 assert.equal((await call('/functions/v1/spirit',body)).status,400)
 assert.equal((await call('/rest/v1/rpc/customize_realm_hero',{p_realm:realm.id,p_customization:{title:'Changed'}})).status,400)
 release();assert.equal((await first).status,200);assert.equal((await call('/functions/v1/spirit',body)).status,200);assert.equal(calls,2)
})
test('local Qwen connects without key through fixed loopback only',async()=>{
 const calls=[];const ai=createLiveAI({localToken:'ephemeral',fetchImpl:async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:'Connected'}]}]})}}})
 const status=await ai.connect({provider:'local-qwen'});assert.equal(status.provider,'local-qwen');assert.equal(status.model,'Qwen3-VL-2B-Instruct');assert.equal(calls[0].url,'http://127.0.0.1:54330/v1/responses');assert.equal(calls[0].options.headers.Authorization,'Bearer ephemeral');assert.equal(JSON.parse(calls[0].options.body).max_output_tokens,1500)
})
import {compactLiveContext} from './lib/live-ai.mjs'
test('local context excludes portraits and bounds history without truncating boundaries or action',()=>{
 const boundary='Avoid '+ 'sensitive boundaries '.repeat(70),hero={id:'h',user_id:'u',name:'Mira',sheet:{identity:{name:'Mira',backstory:'b'.repeat(20000),avatarUrl:'data:image/png;base64,'+'x'.repeat(100000)},avatarUrl:'x'.repeat(100000),abilities:{strength:12},hp:{max:10,current:8},inventory:[{name:'Sword',quantity:1,equipped:true}],features:[{name:'Second wind',description:'Recover HP'}]}}
 const db={heroes:[{...hero,realm_id:'r'}],events:Array.from({length:40},(_,i)=>({realm_id:'r',id:i,kind:'spirit',content:'History'.repeat(3000)}))},realm={id:'r',ruleset:'story',name:'Realm',answers:{q1:'a'.repeat(2000),q10:boundary},world:{description:'w'.repeat(20000)},state:{location:'Tower',quests:Array(30).fill('quest'.repeat(200))},recap:'r'.repeat(20000)}
 const context=compactLiveContext({db,realm,userId:'u',local:true})
 assert.ok(JSON.stringify(context).length<18000);assert.ok(!JSON.stringify(context).includes('data:image'));assert.equal(context.answers.q10,boundary);assert.equal(context.history.length,4);assert.equal(context.heroes[0].sheet.identity.backstory.length,500)
})
test('local full request preserves action, private facts and boundaries while discarding huge portrait',async()=>{
 const action='I inspect the brass key carefully.',secret='The key opens the cellar. '+'lore '.repeat(1000),boundary='No graphic violence '+ 'and no spiders '.repeat(90)
 const realm={id:'r',phase:'ready',ruleset:'story',answers:{q10:boundary},state:{location:'Tower'}},db={private_memory:{r:secret},events:[],heroes:[{id:'h',realm_id:'r',user_id:'u',name:'Mira',sheet:{identity:{name:'Mira',avatarUrl:'data:image/png;base64,'+'x'.repeat(100000),backstory:'b'.repeat(20000)}}}]}
 await resolveLive({ai:{status:()=>({provider:'local-qwen'}),ask:async(input)=>{assert.equal(input.action,action);assert.equal(input.answers.q10,boundary);assert.equal(input.private_memory,secret.slice(0,3500));assert.ok(JSON.stringify(input).length<30000);assert.ok(!JSON.stringify(input).includes('data:image'));return {narration:'The brass key has a small engraved leaf.',summary:'Mira inspected the key.',private_memory:'The key opens the cellar.',state:{location:'Tower',quests:[],npcs:[],inventory:[],combat:'None'},hero_updates:[]}}},db,realm,body:{mode:'turn',action},userId:'u'})
})
test('assistance preserves builder DTO decisions and complete boundaries',async()=>{
 const build={name:'Mira',classKey:'wizard',race:'elf',background:'Sage',abilities:{strength:8,intelligence:15},concept:'peaceful researcher',backstory_excerpt:'Studies ancient languages',preferences:'Avoid combat',abilityMethod:'pointbuy',boost1:'intelligence',boost2:'dexterity',classSkills:['arcana','history']},boundary='No graphic violence; no spiders.'
 await resolveLive({ai:{status:()=>({provider:'local-qwen'}),ask:async(input)=>{assert.deepEqual(input.current_build,build);assert.equal(input.answers.q10,boundary);return 'Intelligence supports your research and wizard spells.'}},db:{heroes:[],events:[]},realm:{id:'r',ruleset:'5e-2014',answers:{q10:boundary}},body:{mode:'assist',question:'Is my point buy sensible?',build},userId:'u'})
})
import {parseStructuredOutput} from './lib/live-ai.mjs'
test('structured output accepts whole JSON or one enclosing fence, rejects partial and trailing text',()=>{
 assert.deepEqual(parseStructuredOutput('{"ok":true}'),{ok:true});assert.deepEqual(parseStructuredOutput('```json\n{"ok":true}\n```'),{ok:true})
 for(const invalid of ['{"ok":','before {"ok":true}','{"ok":true} after','```json\n{"ok":true}\n``` trailing'])assert.throws(()=>parseStructuredOutput(invalid),/structured content/)
})
test('incomplete generation is rejected even when the partial output looks parseable',async()=>{
 let call=0;const ai=createLiveAI({fetchImpl:async()=>({ok:true,json:async()=>++call===1?{status:'completed',output:[{content:[{type:'output_text',text:'Connected'}]}]}:{status:'incomplete',output:[{content:[{type:'output_text',text:'{"ok":true}'}]}]}})})
 await ai.connect({provider:'openai',api_key:'key'});await assert.rejects(ai.ask({task:'test'},{}),/incomplete/)
})

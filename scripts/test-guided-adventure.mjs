import test from 'node:test'
import assert from 'node:assert/strict'
import { currentScene, defaultChoices, sceneRoll } from '../src/realm/scene.js'
import { parseTurn } from '../supabase/functions/_shared/realm.mjs'

test('adventure shows the latest scene rather than concatenating the transcript',()=>{
  const scene=currentScene({name:'Glen',state:{location:'Old bridge'}},[{id:1,kind:'spirit',content:'An old scene.'},{id:2,kind:'player',content:'I cross.'},{id:3,kind:'spirit',content:'Mist rises from the river.'}])
  assert.equal(scene.prose,'Mist rises from the river.')
  assert.equal(scene.title,'Old bridge')
  assert.equal(scene.choices.length,3)
})
test('AI scene choices retain explanations and actions',()=>{
  const value={narration:'A locked door.',summary:'We reached the tower.',private_memory:'A spy waits.',hero_updates:[],state:{location:'Tower',quests:[],npcs:[],inventory:[],combat:'None',scene:{title:'A door in the dark',mood:'mystery',choices:[{label:'Inspect the lock',action:'I inspect the lock without touching it.',explanation:'Look for danger before acting. The Spirit may ask for a check.'}],tip:'You can try something else too.'}}}
  const parsed=parseTurn(value)
  assert.equal(parsed.state.scene.choices[0].action,value.state.scene.choices[0].action)
  assert.equal(currentScene({state:parsed.state},[{kind:'spirit',content:value.narration}]).title,'A door in the dark')
  assert.throws(()=>parseTurn({...value,state:{...value.state,scene:{...value.state.scene,choices:Array(8).fill(value.state.scene.choices[0])}}}),/choices/)
})
test('fallback choices are suggestions, never automatic player actions',()=>{
  const options=defaultChoices('Forest gate')
  assert.ok(options.every(o=>o.label&&o.action&&o.explanation))
  assert.ok(options.some(o=>/look|inspect/i.test(o.action)))
})
test('a new scene cannot display a dice roll from an earlier action',()=>{
  const events=[{id:1,kind:'player'},{id:2,kind:'dice',content:'d20:17'},{id:3,kind:'spirit'},{id:4,kind:'player'},{id:5,kind:'spirit'}]
  assert.equal(sceneRoll(events,3).content,'d20:17')
  assert.equal(sceneRoll(events,5),null)
})

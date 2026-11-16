import test from 'node:test'
import assert from 'node:assert/strict'
import { customizeSheet } from '../src/realm/character.js'
import { modelData } from '../supabase/functions/_shared/presentation.mjs'
import { deriveSheet, applyLevelUp } from '../src/lib/rules.js'

test('level-up preserves uploaded character artwork and title',()=>{
  const sheet=deriveSheet({name:'Mira',classKey:'fighter',raceKey:'human',backgroundKey:'soldier',level:1})
  sheet.identity={...sheet.identity,avatarUrl:'data:image/webp;base64,YQ==',bannerUrl:'data:image/webp;base64,Yg==',title:'Keeper of the bridge'}
  const next=applyLevelUp(sheet,{hpMode:'avg'})
  assert.deepEqual(next.identity,sheet.identity)
  assert.equal(next.level,2)
})
test('large portrait and banner persist once instead of duplicating in 2014 build',()=>{
  const portrait='data:image/webp;base64,'+'a'.repeat(88000),banner='data:image/webp;base64,'+'b'.repeat(178000)
  const choices={classKey:'fighter',avatarUrl:portrait,customization:{avatarUrl:portrait,bannerUrl:banner}}
  const sheet=customizeSheet({identity:{name:'Mira',avatarUrl:portrait},hp:{max:12,current:12},build:choices},choices.customization)
  assert.ok(JSON.stringify(sheet).length<400000)
  assert.equal(sheet.identity.avatarUrl,portrait);assert.equal(sheet.identity.bannerUrl,banner)
  assert.equal(sheet.build.avatarUrl,undefined);assert.equal(sheet.build.customization.bannerUrl,undefined)
  assert.equal(choices.avatarUrl,portrait,'draft remains unchanged')
})
test('hosted text prompts exclude artwork and duplicated build data',()=>{
  const data=modelData({heroes:[{sheet:{identity:{name:'Mira',avatarUrl:'data:image/webp;base64,abc',bannerUrl:'https://images.example/banner.jpg'},hp:{current:12},build:{avatarUrl:'data:image/webp;base64,def'}}}],current_build:{classKey:'fighter'}})
  assert.equal(data.heroes[0].sheet.identity.name,'Mira');assert.equal(data.heroes[0].sheet.hp.current,12)
  assert.equal(JSON.stringify(data).includes('data:image'),false);assert.equal(JSON.stringify(data).includes('images.example'),false)
  assert.equal(data.current_build.classKey,'fighter')
})

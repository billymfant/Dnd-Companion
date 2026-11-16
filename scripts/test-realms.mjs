import test from 'node:test'
import assert from 'node:assert/strict'
import { QUESTIONS, validateRealm, validateHero, starterHero } from '../src/realm/model.js'
import { parseWorld, parseTurn } from '../supabase/functions/_shared/realm.mjs'
import { compactBuild } from '../src/realm/buildContext.js'

const answers = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`q${i + 1}`, 'A shared answer']))
test('realm requires all ten answers and a known edition', () => {
  assert.equal(QUESTIONS.length, 10)
  assert.equal(validateRealm({ name: 'Elderglen', ruleset: '5e-2014', capacity: 8, answers }), '')
  assert.match(validateRealm({ name: 'X', ruleset: '5e-2014', capacity: 8, answers: {} }), /answer/i)
  assert.match(validateRealm({ name: 'X', ruleset: 'unknown', capacity: 8, answers }), /rules/i)
})
test('realm capacity is an integer from one to eight', () => {
  for (const capacity of [0, 9, 1.5, NaN]) assert.match(validateRealm({ name: 'X', ruleset: 'story', capacity, answers }), /1.*8/)
})
test('starter heroes use standard array exactly once and reject unknown classes', () => {
  const hero = starterHero('wizard', 'Mira')
  assert.deepEqual(Object.values(hero.abilities).sort((a,b) => a-b), [8,10,12,13,14,15])
  assert.equal(hero.abilities.intelligence, 15)
  assert.equal(validateHero(hero, '5e-2024'), '')
  assert.match(validateHero({ ...hero, classKey: 'invented' }, '5e-2024'), /class/i)
  assert.match(validateHero({ ...hero, abilities: { ...hero.abilities, strength: 99 } }, '5e-2024'), /array/i)
})
test('story heroes require identity and a strength, without 5e requirements', () => {
  assert.equal(validateHero({ name: 'Mira', concept: 'A lost cartographer', strengths: 'Finding paths' }, 'story'), '')
  assert.match(validateHero({ name: 'Mira', concept: 'A lost cartographer' }, 'story'), /strength/i)
})
test('world parsing separates private memory and rejects incomplete generation', () => {
  const world = { description: 'A forest kingdom', opening: 'The bells ring.', locations: ['Glen'], factions: ['Wardens'], quests: ['Find the bell'], secrets: 'The bell is alive.' }
  const parsed = parseWorld(world)
  assert.equal(parsed.publicWorld.secrets, undefined)
  assert.equal(parsed.privateMemory, world.secrets)
  assert.throws(() => parseWorld({ ...world, opening: '' }), /opening/)
})
test('turn requires structured durable state and bounds model output', () => {
  const turn = { narration: 'The gate opens.', summary: 'The party entered.', private_memory: 'A spy follows.', state: { location: 'Gate', quests: [], npcs: [], inventory: [], combat: 'None' } }
  assert.equal(parseTurn(turn).state.location, 'Gate')
  assert.throws(() => parseTurn({ ...turn, state: null }), /state/)
  assert.throws(() => parseTurn({ ...turn, narration: 'x'.repeat(25001) }), /narration/)
})
test('AI resource updates are bounded and only use explicit character operations', () => {
  const base = { narration: 'An arrow hits.', summary: 'The party fought.', private_memory: 'The archer fled.', state: { location: 'Gate', quests: [], npcs: [], inventory: [], combat: 'Ended' } }
  const update = { hero_id: 'a', hp_delta: -3, inventory_add: ['Key'], inventory_remove: [], conditions_add: [], conditions_remove: [] }
  assert.deepEqual(parseTurn({ ...base, hero_updates: [update] }).hero_updates, [update])
  assert.throws(() => parseTurn({ ...base, hero_updates: [{ ...update, hp_delta: -1000 }] }), /hp_delta/)
})
test('long backstories and portraits cannot exceed assistance request size', () => {
  const build = { classKey:'wizard', identity:{ name:'Mira',backstory:'x'.repeat(16000) },avatarUrl:'data:image/png;base64,'+'a'.repeat(100000) }
  const compact = compactBuild({ build,identity:build.identity,abilities:{scores:{intelligence:16}},features:Array(100).fill({desc:'x'.repeat(1000)}),inventory:Array(100).fill('Item') })
  assert.equal(compact.backstory_excerpt.length,500)
  assert.equal(compact.classKey,'wizard')
  assert.equal(compact.abilities.intelligence,16)
  assert.equal(compact.avatarUrl,undefined)
  assert.ok(JSON.stringify({build:compact,question:'q'.repeat(2000)}).length < 5000)
})
test('workbench and guided ability choices are visible to the Spirit guide',()=>{
  const context=compactBuild({sheet:{identity:{name:'Mira',classKey:'wizard',background:'Sage'},abilities:{scores:{intelligence:17},method:'pointbuy'}}})
  assert.equal(context.name,'Mira')
  assert.equal(context.background,'Sage')
  assert.equal(context.abilityMethod,'pointbuy')
  assert.equal(context.abilities.intelligence,17)
  const choices=compactBuild({name:'Mira',classKey:'wizard',background:'Sage',concept:'A peaceful researcher',abilityMethod:'pointbuy',boost1:'constitution',boost2:'intelligence',classSkills:['insight']})
  assert.equal(choices.concept,'A peaceful researcher')
  assert.equal(choices.boost2,'intelligence')
  assert.deepEqual(choices.classSkills,['insight'])
})

import { CLASSES } from '../data/srd/classes.js'
import { POINT_BUY_COST, POINT_BUY_BUDGET, POINT_BUY_MIN, POINT_BUY_MAX, STANDARD_ARRAY } from '../data/srd/pointbuy.js'
import { abilityModifier } from '../lib/dnd.js'
import { customizeSheet, kitForClass, armorClass, equipItem } from './character.js'

export const RULESETS = [
  { id: '5e-2014', name: 'D&D 5e · 2014', detail: 'Classic fifth edition. A detailed, guided character builder.' },
  { id: '5e-2024', name: 'D&D 5e · 2024', detail: 'Revised fifth edition. SRD starter characters with background ability boosts.' },
  { id: 'story', name: 'Story Mode', detail: 'Your imagination first. Simple characters, fewer rules.' },
]
export const QUESTIONS = [
  { id: 'q1', title: 'What kind of world calls to you?', hint: 'High fantasy, haunted wilderness, floating islands, a fallen empire…', suggestions: ['Ancient high fantasy', 'Dark fairytale', 'Wild frontier', 'Arcane cities'] },
  { id: 'q2', title: 'What should the adventure feel like?', hint: 'Agree on a tone your whole group enjoys.', suggestions: ['Hopeful and heroic', 'Mysterious and eerie', 'Lighthearted', 'Gritty survival'] },
  { id: 'q3', title: 'How does magic shape everyday life?', hint: 'Is it a rare secret, a feared power, or something in every household?', suggestions: ['Rare and mysterious', 'Everywhere', 'Forbidden', 'Returning after centuries'] },
  { id: 'q4', title: 'Where does your story begin?', hint: 'Describe the place where your characters first meet.', suggestions: ['A crossroads tavern', 'A besieged city', 'A ship at sea', 'An abandoned shrine'] },
  { id: 'q5', title: 'What threatens this realm?', hint: 'A looming danger gives your world something to struggle against.', suggestions: ['A spreading corruption', 'A war of kingdoms', 'An awakening god', 'A vanishing sun'] },
  { id: 'q6', title: 'Who holds power?', hint: 'Think about rulers, factions, faiths, and who gets left behind.', suggestions: ['Rival noble houses', 'A council of mages', 'Independent towns', 'A distant empire'] },
  { id: 'q7', title: 'What brings your party together?', hint: 'A shared purpose helps strangers become an adventuring party.', suggestions: ['An impossible debt', 'A shared prophecy', 'Someone gone missing', 'A promise to a friend'] },
  { id: 'q8', title: 'What do you most want to do?', hint: 'Tell the Spirit how to balance your adventure.', suggestions: ['Explore and discover', 'Roleplay and intrigue', 'Tactical combat', 'A balance of everything'] },
  { id: 'q9', title: 'How challenging should the journey be?', hint: 'Choose the stakes, pace, and how forgiving the game should feel.', suggestions: ['Gentle, beginner friendly', 'Balanced adventure', 'Dangerous with consequences', 'Epic, long-running saga'] },
  { id: 'q10', title: 'What belongs outside your story?', hint: 'Set boundaries together. List themes to avoid, fade to black, and anything else the Spirit should know. “None” is a valid answer.', suggestions: ['No graphic violence', 'No horror', 'Fade to black on romance', 'Keep it family friendly'] },
]
export const ABILITY_KEYS = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']
export const SPECIES_2024 = ['Dragonborn', 'Dwarf', 'Elf', 'Gnome', 'Goliath', 'Halfling', 'Human', 'Orc', 'Tiefling']
export const BACKGROUNDS_2024 = {
  Acolyte: { abilities: ['intelligence', 'wisdom', 'charisma'], feat: 'Magic Initiate (Cleric)', skills: ['Insight', 'Religion'] },
  Criminal: { abilities: ['dexterity', 'constitution', 'intelligence'], feat: 'Alert', skills: ['Sleight of Hand', 'Stealth'] },
  Sage: { abilities: ['constitution', 'intelligence', 'wisdom'], feat: 'Magic Initiate (Wizard)', skills: ['Arcana', 'History'] },
  Soldier: { abilities: ['strength', 'dexterity', 'constitution'], feat: 'Savage Attacker', skills: ['Athletics', 'Intimidation'] },
}

export function validateRealm({ name, ruleset, capacity, answers }) {
  if (!name?.trim() || name.length > 80) return 'Give your realm a name of 1–80 characters.'
  if (!RULESETS.some(r => r.id === ruleset)) return 'Choose a rules system.'
  if (!Number.isInteger(Number(capacity)) || Number(capacity) < 1 || Number(capacity) > 8) return 'Choose 1 to 8 player places.'
  if (QUESTIONS.some(q => typeof answers?.[q.id] !== 'string' || !answers[q.id].trim() || answers[q.id].length > 2000)) return 'Answer all 10 questions (up to 2,000 characters each).'
  return ''
}

export function starterHero(classKey, name = '') {
  const klass = CLASSES.find(c => c.key === classKey) || CLASSES[0]
  const order = [...new Set([...klass.primaryAbility, 'constitution', 'dexterity', ...ABILITY_KEYS])]
  return { abilityMethod: 'standard', classSkills: [], name, classKey: klass.key, species: 'Human', background: 'Soldier', abilities: Object.fromEntries(order.map((k, i) => [k, STANDARD_ARRAY[i]])), boost2: 'strength', boost1: 'constitution', concept: '', strengths: '', weakness: '', details: '' }
}

export function validateHero(hero, ruleset) {
  if (!hero.name?.trim() || hero.name.length > 60) return 'Give your character a name of 1–60 characters.'
  if (ruleset === 'story') {
    if (!hero.concept?.trim()) return 'Describe your character’s concept.'
    if (!hero.strengths?.trim()) return 'Add at least one strength.'
    return ''
  }
  if (!CLASSES.some(c => c.key === hero.classKey)) return 'Choose a class.'
  if (!SPECIES_2024.includes(hero.species)) return 'Choose a species.'
  const bg = BACKGROUNDS_2024[hero.background]
  if (!bg) return 'Choose a background.'
  const values = ABILITY_KEYS.map(k => hero.abilities?.[k]).sort((a,b) => a-b)
  const method = hero.abilityMethod || 'standard'
  if (!['standard', 'pointbuy'].includes(method)) return 'Choose an ability score method.'
  if (Object.keys(hero.abilities || {}).length !== 6) return 'Assign all six ability scores.'
  if (method === 'pointbuy') {
    if (values.some(v => !Number.isInteger(v) || v < POINT_BUY_MIN || v > POINT_BUY_MAX) || values.reduce((sum,v) => sum + POINT_BUY_COST[v],0) > POINT_BUY_BUDGET) return `Point buy allows ${POINT_BUY_BUDGET} points and six whole scores from ${POINT_BUY_MIN} to ${POINT_BUY_MAX}.`
  }
  if (method === 'standard' && JSON.stringify(values) !== JSON.stringify([...STANDARD_ARRAY].sort((a,b) => a-b))) return 'Assign each standard array value exactly once.'
  if (!bg.abilities.includes(hero.boost2) || !bg.abilities.includes(hero.boost1) || hero.boost1 === hero.boost2) return 'Choose different background abilities for +2 and +1.'
  return ''
}

export function buildStarterSheet(hero, ruleset) {
  const error = validateHero(hero, ruleset)
  if (error) throw new Error(error)
  if (ruleset === 'story') return customizeSheet({ ruleset, level: 1, identity: { name: hero.name.trim(), description: hero.concept, backstory: hero.details }, traits: { strengths: hero.strengths, weakness: hero.weakness }, inventory: [], conditions: [] }, hero.customization)
  const klass = CLASSES.find(c => c.key === hero.classKey)
  const scores = { ...hero.abilities }
  scores[hero.boost2] += 2
  scores[hero.boost1] += 1
  const mod = k => abilityModifier(scores[k])
  const hp = klass.hitDie + mod('constitution') + (hero.species === 'Dwarf' ? 1 : 0)
  const castingAbility = klass.spellcastingAbility || ({paladin:'charisma',ranger:'wisdom'})[klass.key]
  const sheet = {
    ruleset, level: 1, class: klass.name,
    identity: { name: hero.name.trim(), class: klass.name, classKey: klass.key, race: hero.species, background: hero.background, description: hero.concept, backstory: hero.details },
    abilities: { base: { ...hero.abilities }, scores, method: hero.abilityMethod || 'standard' },
    hp: { max: hp, current: hp, temp: 0 },
    ac: 10, // replaced below by armorClass(sheet), the single AC formula
    speed: hero.species === 'Goliath' ? 35 : 30,
    originFeat: BACKGROUNDS_2024[hero.background].feat,
    skills: [...new Set([...BACKGROUNDS_2024[hero.background].skills, ...(hero.classSkills || []).filter(s => klass.skillChoices.from.includes(s)).slice(0, klass.skillChoices.count)])],
    features: [{ name: BACKGROUNDS_2024[hero.background].feat, desc: 'Your background origin feat. Review its choices with the Spirit.' }],
    spellcasting: klass.casts || ['paladin','ranger'].includes(klass.key) ? { ability: castingAbility, dc: 10 + mod(castingAbility), attack: 2 + mod(castingAbility), slots: {1:{total:klass.key === 'warlock' ? 1 : 2,used:0}}, cantrips: spellList(hero.cantrips), spells: spellList(hero.spells), note: 'Confirm spell availability and preparation under the revised rules with the Spirit.' } : null,
    inventory: kitForClass(klass.key), currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    buildNotes: hero.details,
    automation: 'Editable suggested equipment kit, not an exhaustive rules equipment entitlement. Starter sheet: unarmored AC and level-one HP. Choose class skills, species options, spells, equipment and feature choices with the Spirit before the first scene. Revised rules apply; do not use the 2014 rules engine.',
  }
  if (sheet.spellcasting && hero.classKey === 'wizard' && Array.isArray(hero.prepared)) {
    sheet.spellcasting.spellbook = sheet.spellcasting.spells
    sheet.spellcasting.spells = spellList(hero.prepared).filter((name) => sheet.spellcasting.spellbook.includes(name))
  }
  if (sheet.spellcasting && hero.classKey === 'ranger' && !sheet.spellcasting.spells.includes('Hunter’s Mark')) {
    sheet.spellcasting.spells.push('Hunter’s Mark')
  }
  sheet.ac = armorClass(sheet)
  let result = customizeSheet(sheet, hero.customization)
  for (const itemId of hero.equippedItems || []) result = equipItem(result, itemId, true)
  return result
}
function spellList(value) {
  return [...new Set((Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : []).filter(v => typeof v === 'string').map(v => v.trim()).filter(Boolean))].slice(0,30)
}

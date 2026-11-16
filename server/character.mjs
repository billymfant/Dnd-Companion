import { randomUUID } from 'node:crypto'
import { deriveSheet } from '../src/lib/rules.js'
import { ABILITIES, SKILLS } from '../src/lib/dnd.js'
import { getRace, getSubrace, getClass, getBackground, getSubclassInfo, getSubclassOption, isValidPointBuy, castsAtLevel1, SPELLCASTING, levelOneSpellPicks, cantripCount } from '../src/data/srd/index.js'
import { requireThat, text } from './errors.mjs'

export function buildCharacter(input, memberId) {
  requireThat(input && input.ruleset === '2014', 'AI campaigns currently use 2014 rules.')
  requireThat(!input.level || input.level === 1, 'New characters must be level one.')
  requireThat(!input.improvements?.length && !input.progression?.length && !input.extraFeatures?.length, 'Starting improvements are not allowed.')
  const race = getRace(input.raceKey), klass = getClass(input.classKey), background = getBackground(input.backgroundKey)
  requireThat(race && klass && background, 'Choose a valid race, class and background.')
  requireThat(!race.subraces?.length || getSubrace(race.key, input.subraceKey), 'Choose a subrace.')
  const base = Object.fromEntries(ABILITIES.map(({ key }) => [key, input.abilities?.base?.[key]]))
  const scores = Object.values(base)
  requireThat(scores.every(Number.isInteger), 'Complete all ability scores.')
  if (input.abilities.method === 'standard') requireThat(scores.sort((a,b) => a-b).join(',') === '8,10,12,13,14,15', 'Assign each standard ability score once.')
  else requireThat(input.abilities.method === 'pointbuy' && isValidPointBuy(base), 'Use valid point-buy scores or the standard array.')
  const bonuses = input.raceChoiceBonuses || {}
  const bonusKeys = Object.keys(bonuses)
  requireThat(race.choiceBonuses ? bonusKeys.length === race.choiceBonuses.count && bonusKeys.every(k => ABILITIES.some(a => a.key === k) && !race.choiceBonuses.exclude?.includes(k) && bonuses[k] === race.choiceBonuses.amount) : bonusKeys.length === 0, 'Invalid racial ability choices.')
  function skills(list = [], cfg) {
    requireThat(Array.isArray(list) && list.length === (cfg?.count || 0) && new Set(list).size === list.length && list.every(k => (cfg?.from || SKILLS.map(s => s.key)).includes(k)), 'Choose valid, distinct skills.')
    return list
  }
  const classSkills = skills(input.classSkills, klass.skillChoices)
  const raceSkills = skills(input.raceSkills, race.skillChoices)
  const subclass = getSubclassInfo(klass.key)
  requireThat(subclass?.level !== 1 || getSubclassOption(klass.key, input.subclassKey), 'Choose a subclass.')
  const identity = { name: text(input.identity?.name, 'Character name', 40) }
  for (const key of ['alignment', 'description', 'backstory']) identity[key] = String(input.identity?.[key] || '').slice(0, 2000)
  identity.personality = Object.fromEntries(['traits','ideals','bonds','flaws'].map(k => [k, String(input.identity?.personality?.[k] || '').slice(0, 500)]))
  const choices = { ruleset: '2014', level: 1, raceKey: race.key, subraceKey: input.subraceKey, classKey: klass.key,
    subclassKey: subclass?.level === 1 ? input.subclassKey : null, backgroundKey: background.key,
    abilities: { method: input.abilities.method, base }, raceChoiceBonuses: bonuses, classSkills, raceSkills, identity,
    avatarUrl: /^https:\/\//.test(input.avatarUrl || '') ? input.avatarUrl.slice(0, 500) : '',
    spellSelections: { cantrips: [], spells: [] },
  }
  let sheet = deriveSheet(choices)
  if (castsAtLevel1(klass.key)) {
    const cfg = SPELLCASTING[klass.key]
    const selections = input.spellSelections || {}
    for (const [key, count] of [['cantrips', cantripCount(klass.key, 1)], ['spells', levelOneSpellPicks(klass.key, sheet.abilities.scores[cfg.ability], 1)]]) {
      requireThat(Array.isArray(selections[key]) && selections[key].length === count && new Set(selections[key]).size === count && selections[key].every(s => typeof s === 'string' && /^[a-z0-9-]{1,80}$/.test(s)), 'Complete your spell selections.')
    }
    choices.spellSelections = selections
    sheet = deriveSheet(choices)
  }
  sheet.ruleset = '2014'
  return { id: randomUUID(), memberId, name: identity.name, sheet }
}

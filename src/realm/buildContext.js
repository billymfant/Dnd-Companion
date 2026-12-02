// Keep browser assistance requests small and omit portraits, duplicated build
// trees, inventory and long private backstories. The server loads the saved
// player's own sheet when needed; build assistance never needs image data.
export function compactBuild(input = {}) {
  const sheet = input.sheet || input.build || input
  const identity = input.identity || sheet.identity || {}
  const text = (value, max = 500) => typeof value === 'string' ? value.slice(0,max) : ''
  const abilities = input.abilities?.scores || sheet.abilities?.scores || sheet.abilities?.base || sheet.abilities || {}
  return {
    name: text(input.name || sheet.name || identity.name,60),
    classKey: text(input.classKey || sheet.classKey || identity.classKey,40),
    race: text(input.species || input.race || sheet.raceKey || identity.race,60),
    background: text(input.background || sheet.backgroundKey || identity.background,60),
    abilities: Object.fromEntries(['strength','dexterity','constitution','intelligence','wisdom','charisma'].filter(k => typeof abilities[k] === 'number').map(k => [k,abilities[k]])),
    concept: text(input.concept || sheet.concept || identity.description),
    backstory_excerpt: text(input.backstory_excerpt || identity.backstory),
    preferences: text(input.preferences || input.details || sheet.details),
    abilityMethod: text(input.abilityMethod || sheet.abilities?.method || sheet.abilityMethod,30),
    boost1: text(input.boost1 || sheet.boost1,30),
    boost2: text(input.boost2 || sheet.boost2,30),
    classSkills: (Array.isArray(input.classSkills || sheet.classSkills)?input.classSkills || sheet.classSkills:[]).filter(v=>typeof v==='string').map(v=>v.slice(0,50)).slice(0,6),
  }
}

// Merges a saved builder draft over the defaults and repairs anything the
// current rules data no longer knows (a class, species or background that was
// renamed or removed, or damaged ability scores). Without this, an old draft in
// localStorage crashed the builder on open. `rules` carries the valid options:
// { classes: [{ key }], species: [name], backgrounds: { name: { abilities } }, starter(classKey) }.
export function restoreDraft(defaults, saved, rules) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return defaults
  const draft = { ...defaults, ...saved }
  const strings = (value) => Array.isArray(value) ? value.filter((entry) => typeof entry === 'string') : []
  for (const key of ['name', 'concept', 'strengths', 'weakness', 'details']) {
    if (typeof draft[key] !== 'string') draft[key] = defaults[key] ?? ''
  }

  const classChanged = !rules.classes.some(({ key }) => key === draft.classKey)
  if (classChanged) draft.classKey = defaults.classKey
  if (!rules.species.includes(draft.species)) draft.species = defaults.species
  if (!rules.backgrounds[draft.background]) draft.background = defaults.background

  const scores = draft.abilities
  const validScores = scores && typeof scores === 'object' && ABILITY_ORDER.every((key) =>
    Number.isInteger(scores[key]) && scores[key] >= 8 && scores[key] <= 15)
  if (classChanged || !validScores) {
    draft.abilities = rules.starter(draft.classKey).abilities
    draft.abilityMethod = 'standard'
  }
  if (!['standard', 'pointbuy'].includes(draft.abilityMethod)) draft.abilityMethod = 'standard'

  const eligible = rules.backgrounds[draft.background].abilities
  if (!eligible.includes(draft.boost2) || !eligible.includes(draft.boost1) || draft.boost1 === draft.boost2) {
    const ordered = [...eligible].sort((a, b) => draft.abilities[b] - draft.abilities[a])
    draft.boost2 = ordered[0]
    draft.boost1 = ordered[1]
  }

  draft.classSkills = classChanged ? [] : strings(draft.classSkills)
  draft.equippedItems = classChanged ? [] : strings(draft.equippedItems)
  for (const key of ['cantrips', 'spells', 'prepared']) {
    if (classChanged || (draft[key] !== undefined && !Array.isArray(draft[key]) && typeof draft[key] !== 'string')) draft[key] = []
  }
  if (draft.customization !== undefined && (!draft.customization || typeof draft.customization !== 'object' || Array.isArray(draft.customization))) {
    delete draft.customization
  }
  return draft
}
const ABILITY_ORDER = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']

// True when switching class would throw away choices the player has made.
export function hasClassChoices(hero, starterAbilities) {
  const filled = (value) => Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim() !== ''
  const scoresChanged = starterAbilities && ABILITY_ORDER.some((key) => hero.abilities?.[key] !== starterAbilities[key])
  return Boolean(filled(hero.classSkills) || filled(hero.equippedItems) || filled(hero.cantrips) || filled(hero.spells) || scoresChanged)
}

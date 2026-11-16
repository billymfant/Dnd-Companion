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

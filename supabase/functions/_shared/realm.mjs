function string(value, key, max = 12000) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`Invalid ${key} in Spirit response.`)
  return value
}
function list(value, key) {
  if (!Array.isArray(value) || value.length > 40 || value.some(v => typeof v !== 'string' || v.length > 2000)) throw new Error(`Invalid ${key} in Spirit response.`)
  return value
}
export function parseWorld(value) {
  return {
    publicWorld: { description: string(value.description, 'description'), opening: string(value.opening, 'opening'), locations: list(value.locations, 'locations'), factions: list(value.factions, 'factions'), quests: list(value.quests, 'quests') },
    privateMemory: string(value.secrets, 'secrets'),
  }
}
export function parseTurn(value) {
  if (!value.state || typeof value.state !== 'object') throw new Error('Invalid state in Spirit response.')
  const updates = value.hero_updates || []
  if (!Array.isArray(updates) || updates.length > 8) throw new Error('Invalid hero_updates in Spirit response.')
  const hero_updates = updates.map(u => {
    if (!Number.isInteger(u.hp_delta) || Math.abs(u.hp_delta) > 100) throw new Error('Invalid hp_delta in Spirit response.')
    return { hero_id: string(u.hero_id, 'hero_id', 100), hp_delta: u.hp_delta, inventory_add: list(u.inventory_add, 'inventory_add'), inventory_remove: list(u.inventory_remove, 'inventory_remove'), conditions_add: list(u.conditions_add, 'conditions_add'), conditions_remove: list(u.conditions_remove, 'conditions_remove') }
  })
  return {
    hero_updates,
    narration: string(value.narration, 'narration', 25000), summary: string(value.summary, 'summary'), private_memory: string(value.private_memory, 'private_memory'),
    state: { location: string(value.state.location, 'location', 500), quests: list(value.state.quests, 'quests'), npcs: list(value.state.npcs, 'npcs'), inventory: list(value.state.inventory, 'inventory'), combat: string(value.state.combat, 'combat', 6000), ...(value.state.scene ? {scene:parseScene(value.state.scene)}:{}) },
  }
}
const str = { type: 'string' }
const arr = { type: 'array', items: str }
export const SCENE_SCHEMA={type:'object',additionalProperties:false,properties:{title:str,mood:{type:'string',enum:['forest','mystery','danger','settlement','travel']},choices:{type:'array',items:{type:'object',additionalProperties:false,properties:{label:str,action:str,explanation:str},required:['label','action','explanation']}},tip:str},required:['title','mood','choices','tip']}
function parseScene(scene){
  if(!Array.isArray(scene.choices)||scene.choices.length<1||scene.choices.length>4)throw new Error('Invalid scene choices in Spirit response.')
  if(!['forest','mystery','danger','settlement','travel'].includes(scene.mood))throw new Error('Invalid scene mood in Spirit response.')
  return {title:string(scene.title,'scene title',100),mood:scene.mood,tip:string(scene.tip,'scene tip',800),choices:scene.choices.map(c=>({label:string(c.label,'choice label',80),action:string(c.action,'choice action',1000),explanation:string(c.explanation,'choice explanation',500)}))}
}
export const WORLD_SCHEMA = { type: 'object', additionalProperties: false, properties: { description: str, opening: str, locations: arr, factions: arr, quests: arr, secrets: str }, required: ['description','opening','locations','factions','quests','secrets'] }
export const TURN_SCHEMA = { type: 'object', additionalProperties: false, properties: { narration: str, summary: str, private_memory: str, state: { type: 'object', additionalProperties: false, properties: { location: str, quests: arr, npcs: arr, inventory: arr, combat: str }, required: ['location','quests','npcs','inventory','combat'] } }, required: ['narration','summary','private_memory','state'] }
TURN_SCHEMA.properties.hero_updates = { type: 'array', items: { type: 'object', additionalProperties: false, properties: { hero_id: str, hp_delta: { type: 'integer' }, inventory_add: arr, inventory_remove: arr, conditions_add: arr, conditions_remove: arr }, required: ['hero_id','hp_delta','inventory_add','inventory_remove','conditions_add','conditions_remove'] } }
TURN_SCHEMA.required.push('hero_updates')
TURN_SCHEMA.properties.state.properties.scene=SCENE_SCHEMA
TURN_SCHEMA.properties.state.required.push('scene')

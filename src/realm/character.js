import { ARMORS } from '../data/srd/armor.js'
import { armorClassFor } from '../lib/dnd.js'
import { singleCopyArtwork } from '../../supabase/functions/_shared/presentation.mjs'
export const ABILITY_HELP = {
  strength: { name: 'Strength', short: 'Physical power', example: 'Lift a gate or swing a heavy weapon.' },
  dexterity: { name: 'Dexterity', short: 'Agility and precision', example: 'Dodge danger, sneak, or aim a bow.' },
  constitution: { name: 'Constitution', short: 'Endurance', example: 'Withstand poison and keep fighting.' },
  intelligence: { name: 'Intelligence', short: 'Knowledge and reasoning', example: 'Recall magical lore or solve a puzzle.' },
  wisdom: { name: 'Wisdom', short: 'Awareness and intuition', example: 'Spot an ambush or read someone’s intentions.' },
  charisma: { name: 'Charisma', short: 'Presence and influence', example: 'Persuade a guard or inspire a friend.' },
}
const item = (id,name,weight,type,slot,desc,armor) => ({id,name,qty:1,weight,type,slot,equipped:false,desc,...(armor ? {armor} : {})})
export const ITEM_CATALOG = [
  item('dagger','Dagger',1,'weapon','hand','A small blade for close combat or throwing.'),
  item('quarterstaff','Quarterstaff',4,'weapon','hand','A sturdy staff used as a walking aid or weapon.'),
  item('longsword','Longsword',3,'weapon','hand','A versatile sword held in one or two hands.'),
  item('greataxe','Greataxe',7,'weapon','hands','A large axe requiring two hands.'),
  item('mace','Mace',4,'weapon','hand','A simple bludgeoning weapon.'),
  item('shortbow','Shortbow',2,'weapon','hands','A two-handed bow; ammunition is tracked separately.'),
  item('leather','Leather armor',10,'armor','body','Light armor: AC 11 + Dexterity modifier.',{base:11,dexCap:null}),
  item('scale-mail','Scale mail',45,'armor','body','Medium armor: AC 14 + Dexterity modifier (maximum +2).',{base:14,dexCap:2}),
  item('chain-mail','Chain mail',55,'armor','body','Heavy armor: AC 16. Review Strength requirements and training with the Spirit.',{base:16,dexCap:0}),
  item('shield','Shield',6,'armor','shield','A carried shield adds 2 AC; it occupies a hand.',{bonus:2}),
  item('pack','Explorer’s pack',59,'utility','pack','A suggested bundle of travel basics; review and adjust its contents with the Spirit.'),
  item('focus','Spellcasting focus',1,'utility','hand','A focus for appropriate spells; choose its form with the Spirit.'),
  item('spellbook','Spellbook',3,'utility','pack','A wizard’s book of spells. Choose and record spells before play.'),
  item('instrument','Musical instrument',2,'utility','hand','Choose an instrument that suits your character.'),
]
export function normalizeInventory(sheet) {
  return (Array.isArray(sheet?.inventory) ? sheet.inventory : []).map((raw,i) => {
    const source = typeof raw === 'string' ? {name:raw} : raw && typeof raw === 'object' ? raw : {name:'Unknown item'}
    const normalizedName = String(source.name).toLowerCase().replace(/^wooden shield$/,'shield').replace(/^short sword$/,'shortsword')
    const canonicalArmor = ARMORS.find(x => x.key === source.armor?.key || x.key === source.id || x.name.toLowerCase() === normalizedName.replace(/ armor$/,''))
    const legacyWeapon = {rapier:[2,'hand'],shortsword:[2,'hand'],scimitar:[3,'hand'],handaxe:[2,'hand'],'light crossbow':[5,'hands'],longbow:[2,'hands']}[normalizedName]
    const known = ITEM_CATALOG.find(x => x.id === source.id || x.name.toLowerCase() === normalizedName) || (canonicalArmor ? {name:canonicalArmor.name,weight:canonicalArmor.weight,type:'armor',slot:canonicalArmor.category === 'shield' ? 'shield' : 'body',armor:canonicalArmor.category === 'shield' ? {bonus:2} : {base:canonicalArmor.baseAC,dexCap:canonicalArmor.dexMax}} : legacyWeapon ? {name:source.name,weight:legacyWeapon[0],type:'weapon',slot:legacyWeapon[1]} : null)
    return {...known,...source,id:String(source.id || `item-${i}`),name:String(known?.name || source.name || 'Unknown item'),qty:Number.isFinite(Number(source.qty)) ? Math.max(0,Number(source.qty)) : 1,weight:Number.isFinite(Number(source.weight)) && Number(source.weight)>0 ? Number(source.weight) : known?.weight || 0,type:known?.type || source.type || 'utility',slot:known?.slot || source.slot || 'pack',equipped:source.equipped === true,desc:String(source.desc || known?.desc || 'An item collected during your adventure.'),...(known?.armor ? {armor:{...known.armor}} : {armor:undefined})}
  })
}
// AC for the 2024/story sheet. The formula itself lives in lib/dnd.js
// (armorClassFor) and is shared with the 2014 engine; this only reads the
// slot-based inventory. A shield does nothing while a two-handed item is held.
export function armorClass(sheet, inventory = normalizeInventory(sheet)) {
  const body = inventory.find(x => x.equipped && x.slot === 'body' && x.armor)
  const shield = !inventory.some(x => x.equipped && x.slot === 'hands') && inventory.some(x => x.equipped && x.slot === 'shield' && x.armor)
  const classKey = sheet.identity?.classKey || String(sheet.class || '').toLowerCase()
  return armorClassFor({ classKey, scores: sheet.abilities?.scores, body: body ? { base: body.armor.base, dexCap: body.armor.dexCap } : null, shield })
}
export function equipItem(sheet,itemId,equipped) {
  const inventory = normalizeInventory(sheet)
  const target = inventory.find(x => x.id === itemId)
  if (!target || target.qty < 1) throw new Error('That item is not available.')
  if (!['hand','hands','body','shield'].includes(target.slot)) throw new Error('That item cannot be equipped.')
  for (const entry of inventory) {
    if (entry.id === itemId) entry.equipped = equipped === true
    else if (equipped && ['body','shield'].includes(target.slot) && entry.slot === target.slot) entry.equipped = false
  }
  if (equipped) {
    const others = inventory.filter(x => x.id !== itemId && x.equipped)
    if (target.slot === 'hands') for (const entry of others) {
      if (['hand','hands','shield'].includes(entry.slot)) entry.equipped = false
    }
    if (['hand','shield'].includes(target.slot)) {
      for (const entry of others) if (entry.slot === 'hands') entry.equipped = false
      let available = target.slot === 'shield' ? 1 : inventory.some(x => x.equipped && x.slot === 'shield') ? 0 : 1
      for (const entry of others) if (entry.slot === 'hand' && entry.equipped) {
        if (available > 0) available--
        else entry.equipped = false
      }
    }
  }
  return {...sheet,inventory,...(sheet.ruleset === 'story' ? {} : {ac:armorClass(sheet,inventory)})}
}
export function kitForClass(classKey) {
  const kits = {barbarian:['greataxe','dagger','pack'],bard:['dagger','leather','instrument','pack'],cleric:['mace','scale-mail','shield','focus','pack'],druid:['quarterstaff','leather','focus','pack'],fighter:['longsword','chain-mail','shield','pack'],monk:['quarterstaff','dagger','pack'],paladin:['longsword','chain-mail','shield','focus','pack'],ranger:['shortbow','dagger','leather','pack'],rogue:['dagger','shortbow','leather','pack'],sorcerer:['dagger','focus','pack'],warlock:['dagger','leather','focus','pack'],wizard:['quarterstaff','spellbook','focus','pack']}
  return (kits[classKey] || ['dagger','pack']).map(id => ({...ITEM_CATALOG.find(x=>x.id===id),armor:ITEM_CATALOG.find(x=>x.id===id).armor ? {...ITEM_CATALOG.find(x=>x.id===id).armor} : undefined}))
}
export const CUSTOMIZATION = {banner:['forest','ember','moon','ocean'],sigil:['sun','moon','leaf','sword','star','rune'],accent:['sage','copper','violet','blue']}
export const LOOK_OPTIONS = {skinTone:['warm','deep','fair','olive','ashen'],hairColor:['brown','black','silver','red','gold'],hairStyle:['short','long','braided','shaved'],outfit:['armor','cloak','robes']}
export function customizeSheet(sheet, customization = {}) {
  const identity = {...sheet.identity}
  for (const key of ['banner','sigil','accent']) if (Object.hasOwn(customization,key)) {
    if (!CUSTOMIZATION[key].includes(customization[key])) throw new Error(`Choose a valid ${key}.`)
    identity[key] = customization[key]
  }
  if (Object.hasOwn(customization,'look')) {
    if (!customization.look || typeof customization.look !== 'object' || Array.isArray(customization.look)) throw new Error('Invalid portrait choices.')
    identity.look = {...identity.look}
    for (const [key,options] of Object.entries(LOOK_OPTIONS)) if (Object.hasOwn(customization.look,key)) {
      if (!options.includes(customization.look[key])) throw new Error(`Invalid ${key}.`)
      identity.look[key] = customization.look[key]
    }
  }
  for (const [key,max] of [['appearance',2000],['title',80],['avatarUrl',90000],['bannerUrl',180000]]) if (Object.hasOwn(customization,key)) {
    if (typeof customization[key] !== 'string' || customization[key].length > max) throw new Error(`Invalid ${key}.`)
    if (['avatarUrl','bannerUrl'].includes(key) && customization[key] && !/^(https:\/\/\S+|data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*)$/i.test(customization[key])) throw new Error('Use an HTTPS URL or PNG, JPEG, or WebP image.')
    identity[key] = customization[key].trim()
  }
  return singleCopyArtwork({...sheet,identity})
}

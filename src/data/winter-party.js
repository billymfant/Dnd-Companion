import { makePremade, premades } from './companion-premades.js'
import { CLASSES_BY_KEY } from './srd/classes.js'
import { abilityModifier, proficiencyBonus } from '../lib/dnd.js'
import { armorClass } from '../realm/character.js'

const fighterFeatures = [
  ['Second Wind', 'Bonus Action: regain 1d10 + 5 HP. Three uses. Recover one on a Short Rest and all on a Long Rest.'],
  ['Action Surge', 'Take one extra action on your turn, except the Magic action. Once per Short or Long Rest.'],
  ['Tactical Mind and Shift', 'After failing an ability check you can spend Second Wind to add 1d10 instead of healing. If it still fails, keep the use. When you use Second Wind as a Bonus Action you can move half your Speed without provoking Opportunity Attacks.'],
  ['Extra Attack', 'Attack twice when you take the Attack action.'],
  ['Champion', 'Weapon and Unarmed Strike attacks crit on 19 or 20. You have Advantage on Initiative and Strength (Athletics). After a critical hit, you can move half your Speed without provoking Opportunity Attacks.'],
]

const variants = [
  { base: 'fighter-1', subclass: 'Champion', boost: 'strength', role: 'Front-line defender',
    turn: 'Stand between the raiders and Luka. Take two longsword attacks. Use Second Wind to recover and reposition, or Action Surge when the party needs another push.',
    features: [...fighterFeatures, ['Weapon Mastery', 'Longsword (Sap), Javelin (Slow), and Greatsword (Graze). Sap gives the target Disadvantage on its next attack before your next turn.']] },
  { base: 'fighter-2', subclass: 'Champion', boost: 'dexterity', role: 'Ranged defender',
    turn: 'Pick a line of fire from cover and take two shortbow attacks. Use Vex to make follow-up shots more reliable, and change position when the attackers find your angle.',
    features: [...fighterFeatures, ['Weapon Mastery', 'Shortbow (Vex), Dagger (Nick), and Light Crossbow (Slow). Vex gives you Advantage on your next attack against the target before the end of your next turn.']] },
  { base: 'rogue-1', subclass: 'Thief', boost: 'dexterity', role: 'Scout and rescuer',
    turn: 'Use cover or an ally to set up a shortbow Sneak Attack for +3d6. Use your Bonus Action to Hide, Dash, Disengage, or handle a tool. Save Uncanny Dodge for a big hit.',
    features: [
      ['Sneak Attack', 'Once per turn, add 3d6 to an eligible finesse or ranged weapon hit. You need Advantage, or another active enemy of the target within 5 feet of it and no Disadvantage.'],
      ['Cunning Action and Steady Aim', 'Bonus Action: Dash, Disengage, or Hide. Alternatively, if you haven’t moved this turn, give yourself Advantage on your next attack this turn and set your Speed to 0 for the rest of the turn.'],
      ['Cunning Strike', 'Spend one Sneak Attack die to try Poison or Trip, or to Withdraw by moving up to half Speed without provoking. Save DC is 8 + Dexterity modifier + proficiency. Poison requires a Poisoner’s Kit.'],
      ['Uncanny Dodge', 'When an attacker you can see hits you, use your Reaction to halve the attack’s damage against you.'],
      ['Thief', 'Use Fast Hands to make certain tool checks, take Utilize, or activate certain magic items as a Bonus Action. You gain a Climb Speed equal to your Speed. Use Dexterity for your running-jump distance.'],
      ['Weapon Mastery', 'Shortbow (Vex) and Dagger (Nick).'],
    ] },
  { base: 'cleric-1', subclass: 'Life Domain', boost: 'wisdom', role: 'Healer and warder',
    turn: 'Use Bless before the party’s first attacks, or Spirit Guardians if several enemies close around you. Save Healing Word for a fallen ally. You can concentrate on only one of those spells at a time.',
    features: [
      ['Channel Divinity', 'Two uses. Recover one on a Short Rest and all on a Long Rest. Choose Divine Spark, Turn Undead, or Preserve Life when you spend a use.'],
      ['Life Domain', 'When a spell heals using a slot, Disciple of Life gives extra healing of 2 + the slot’s level. Preserve Life distributes up to 25 HP among Bloodied creatures within 30 feet, up to half each target’s maximum.'],
      ['Sear Undead', 'When you use Turn Undead, you can roll a number of d8s equal to your Wisdom modifier. Undead that fail their save take that much radiant damage.'],
    ],
    addCantrip: 'Mending',
    prepared: ['Command', 'Detect Magic', 'Guiding Bolt', 'Healing Word', 'Sanctuary', 'Spiritual Weapon', 'Silence', 'Dispel Magic', 'Spirit Guardians'],
    always: ['Aid', 'Bless', 'Cure Wounds', 'Lesser Restoration', 'Mass Healing Word', 'Revivify'] },
  { base: 'wizard-1', subclass: 'Evoker', boost: 'intelligence', role: 'Crowd control and shelter',
    turn: 'Use Web to slow a breach, or Fireball when the party can keep the blast clear. If the party buys enough time, cast Tiny Hut as a ritual from your spellbook.',
    features: [
      ['Arcane Recovery', 'Once per Long Rest after a Short Rest, recover spell slots totaling up to 3 levels.'],
      ['Scholar', 'Gain Expertise in Arcana.'],
      ['Memorize Spell', 'After a Short Rest, replace one prepared levelled Wizard spell with another in your spellbook.'],
      ['Evoker · Potent Cantrip', 'If an attacking cantrip misses or its target succeeds on a save, the target takes half damage if the cantrip deals damage and suffers no other effect.'],
    ],
    addCantrip: 'Shocking Grasp',
    prepared: ['Grease', 'Mage Armor', 'Magic Missile', 'Shield', 'Misty Step', 'Web', 'Counterspell', 'Fireball', 'Dispel Magic'],
    spellbook: ['Alarm', 'Detect Magic', 'Grease', 'Mage Armor', 'Magic Missile', 'Shield', 'Misty Step', 'Web', 'Invisibility', 'Scorching Ray', 'Counterspell', 'Fireball', 'Dispel Magic', 'Tiny Hut', 'Thunderwave', 'Shatter', 'Lightning Bolt'] },
]

export const winterPremades = variants.map((variant) => {
  const base = premades.find(({ id }) => id === variant.base)
  return { ...base, ...variant, id: `winter-${base.id}`, level: 5 }
})

export function makeWinterPremade(premade) {
  const sheet = makePremade(premade)
  const klass = CLASSES_BY_KEY[premade.classKey]
  const level = premade.level
  const proficiency = proficiencyBonus(level)
  sheet.level = level
  sheet.identity.subclass = premade.subclass
  sheet.abilities.scores[premade.boost] = Math.min(20, sheet.abilities.scores[premade.boost] + 2)
  const constitution = abilityModifier(sheet.abilities.scores.constitution)
  const hp = klass.hitDie + constitution + (level - 1) * (klass.hitDie / 2 + 1 + constitution)
  sheet.hp = { max: hp, current: hp, temp: 0 }
  sheet.ac = armorClass(sheet)
  const attack = sheet.quickAttack
  attack.modifier = abilityModifier(sheet.abilities.scores[attack.ability])
  attack.bonus = attack.modifier + proficiency + (premade.archery ? 2 : 0)
  sheet.quickResources = []
  const replaces = new Set(premade.features.map(([name]) => name))
  sheet.features = sheet.features.filter(({ name }) => !replaces.has(name))
  sheet.features.push(...premade.features.map(([name, desc]) => ({ name, desc })))
  if (premade.classKey === 'wizard') sheet.expertise = ['arcana']
  if (sheet.spellcasting) {
    const magic = sheet.spellcasting
    const modifier = abilityModifier(sheet.abilities.scores[magic.ability])
    magic.dc = 8 + proficiency + modifier
    magic.attack = proficiency + modifier
    magic.cantrips = [...new Set([...magic.cantrips, premade.addCantrip])]
    magic.spells = [...new Set([...premade.prepared, ...(premade.always ?? []), ...(premade.initiate ? [premade.initiate.spell] : [])])]
    magic.slots = { 1: { total: 4, used: 0 }, 2: { total: 3, used: 0 }, 3: { total: 2, used: 0 } }
    if (premade.spellbook) magic.spellbook = [...premade.spellbook]
    magic.note = 'Check components, range, and concentration before casting. Some spells on this sheet are always prepared from a feature.'
  }
  return sheet
}

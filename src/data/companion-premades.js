import { CLASSES_BY_KEY } from './srd/classes.js'
import { BACKGROUNDS_2024, buildStarterSheet, starterHero } from '../realm/model.js'
import { kitForClass } from '../realm/character.js'

const builds = {
  barbarian: [['Bryn Ashmantle', 'Soldier', 'Stand between danger and the party.', 'Rage when a fight gets serious, then close in with your greataxe.'], ['Tova Reed', 'Acolyte', 'Guide travelers through dangerous country.', 'Lead with Survival. In battle, rage and hold a route open for allies.']],
  bard: [['Lark Bellweather', 'Acolyte', 'Win trust and keep allies on their feet.', 'Use Bardic Inspiration before an important ally roll. Save Healing Word for an ally who falls.'], ['Pip Lantern', 'Criminal', 'Talk your way through trouble.', 'Use a distraction to open a path. In battle, use Faerie Fire to help the party hit several foes.']],
  cleric: [['Mara Dawnwell', 'Acolyte', 'Protect and heal the party.', 'Open with Bless when several allies can benefit. Heal a fallen ally with Healing Word.'], ['Orin Flint', 'Soldier', 'Hold the front line beside other defenders.', 'Keep your shield up and use Sacred Flame against an enemy you can see.']],
  druid: [['Fern Alder', 'Sage', 'Control terrain and read signs of nature.', 'Use Entangle to slow a group of enemies, then help allies from a safe distance.'], ['Rowan Moss', 'Acolyte', 'Support the party from behind the front line.', 'Use Guidance outside combat and keep Cure Wounds ready for an injured ally.']],
  fighter: [['Mira Ironvale', 'Soldier', 'Hold the line with sword and shield.', 'Move beside an ally who needs protection and attack with your longsword. Use Second Wind when hurt.'], ['Dain Quickstep', 'Criminal', 'Find a clear shot and cover the party from range.', 'Keep distance, use your shortbow, and move behind cover when you can.']],
  monk: [['Sable Wind', 'Criminal', 'Move quickly and threaten exposed foes.', 'Attack with your staff and follow up with a Bonus Action Unarmed Strike.'], ['Iona Stone', 'Acolyte', 'Stand watch and intervene when an ally is threatened.', 'Use your movement to reach the fight, then strike with your staff and follow up unarmed.']],
  paladin: [['Garran Oakshield', 'Soldier', 'Keep the front line steady.', 'Fight with sword and shield. Use Lay on Hands to bring an ally back into the fight.'], ['Seren Bright', 'Acolyte', 'Lead negotiations and protect the vulnerable.', 'Try Persuasion first. If fighting starts, use Bless to help allies land hits.']],
  ranger: [['Kestrel Fen', 'Criminal', 'Scout and attack from range.', 'Find a clear line for your shortbow. Use Hunter’s Mark on a target you expect to keep attacking.'], ['Asha Brook', 'Sage', 'Track enemies and get the party through rough terrain.', 'Follow signs with Survival and use Ensnaring Strike when stopping a foe matters.']],
  rogue: [['Nim Copperlock', 'Criminal', 'Find traps and strike from cover.', 'Use your shortbow against a foe an ally is engaging to set up Sneak Attack when eligible.'], ['Vela Thread', 'Acolyte', 'Read people and get information quietly.', 'Use Insight before you commit to a story. In battle, stay near an ally and look for Sneak Attack.']],
  sorcerer: [['Ember Voss', 'Acolyte', 'Handle negotiations and deal ranged magic damage.', 'Use Fire Bolt at range, Magic Missile when you need reliable damage, and Shield to protect yourself.'], ['Nessa Spark', 'Criminal', 'Open escapes and distract enemies.', 'Use Minor Illusion to create a distraction. In combat, keep space between you and the enemy.']],
  warlock: [['Vale Nightglass', 'Acolyte', 'Keep pressure on enemies from a distance.', 'Use Eldritch Blast as your usual attack. Use Hex when you expect a longer fight.'], ['Corin Ash', 'Sage', 'Investigate strange magic and guard the rear.', 'Use Eldritch Blast from cover and Armor of Agathys if you expect to be hit.']],
  wizard: [['Elia Quill', 'Sage', 'Solve magical problems and control fights.', 'Use Grease to hinder a group or Ray of Frost to slow one enemy. Keep Shield ready.'], ['Tamsin Starling', 'Criminal', 'Scout with magic and create openings.', 'Use Mage Hand or Minor Illusion to test a plan. Cast Magic Missile when you need reliable damage.']],
}

const magic = {
  bard: [['Light', 'Vicious Mockery'], ['Healing Word', 'Dissonant Whispers', 'Faerie Fire', 'Thunderwave']],
  cleric: [['Guidance', 'Sacred Flame', 'Thaumaturgy'], ['Bless', 'Cure Wounds', 'Guiding Bolt', 'Healing Word']],
  druid: [['Druidcraft', 'Guidance'], ['Cure Wounds', 'Entangle', 'Faerie Fire', 'Thunderwave']],
  paladin: [[], ['Bless', 'Cure Wounds']],
  ranger: [[], ['Cure Wounds', 'Ensnaring Strike']],
  sorcerer: [['Fire Bolt', 'Light', 'Mage Hand', 'Minor Illusion'], ['Magic Missile', 'Shield']],
  warlock: [['Eldritch Blast', 'Mage Hand'], ['Armor of Agathys', 'Hex']],
  wizard: [['Ray of Frost', 'Mage Hand', 'Minor Illusion'], ['Grease', 'Mage Armor', 'Magic Missile', 'Shield']],
}

const classFeature = {
  barbarian: ['Rage', 'Bonus Action, twice per Long Rest at level 1. While raging, add 2 damage to Strength attacks and resist bludgeoning, piercing, and slashing damage. One use returns on a Short Rest.'],
  bard: ['Bardic Inspiration', 'Bonus Action to inspire another creature within 60 feet that can see or hear you. It can add a d6 after failing a D20 Test within the next hour. Uses equal your Charisma modifier, minimum one, per Long Rest.'],
  cleric: ['Divine Order · Protector', 'You have proficiency with martial weapons and training with heavy armor.'],
  druid: ['Primal Order · Magician', 'Learn one extra Druid cantrip and add your Wisdom modifier, minimum +1, to Intelligence (Arcana or Nature) checks.'],
  fighter: ['Second Wind', 'Bonus Action to restore 1d10 + 1 HP. Two uses, one returns on a Short Rest and all on a Long Rest.'],
  monk: ['Martial Arts', 'With no armor or shield, you can use Dexterity for monk weapons and Unarmed Strikes. Your Martial Arts die is d6, and you can make an Unarmed Strike as a Bonus Action.'],
  paladin: ['Lay on Hands', 'Bonus Action to touch a creature and spend up to 5 healing points from your pool. The pool returns on a Long Rest.'],
  ranger: ['Favored Enemy', 'Hunter’s Mark is always prepared. You can cast it twice without a slot per Long Rest at level 1.'],
  rogue: ['Sneak Attack', 'Once per turn, deal an extra 1d6 on a hit with a finesse or ranged weapon if you have Advantage. An ally next to the target can also qualify you if that ally is active and you don’t have Disadvantage.'],
  sorcerer: ['Innate Sorcery', 'Bonus Action, twice per Long Rest. For one minute, your Sorcerer spell save DC increases by 1 and your Sorcerer spell attacks have Advantage.'],
  warlock: ['Eldritch Invocation · Pact of the Tome', 'Your Book of Shadows grants three cantrips and two level-1 rituals. This build uses Guidance, Light, Minor Illusion, Alarm, and Detect Magic.'],
  wizard: ['Arcane Recovery', 'Once per Long Rest, recover one level-1 spell slot when you finish a Short Rest.'],
}

const weaponProfiles = {
  greataxe: ['Greataxe', 'strength', '1d12 slashing'],
  longsword: ['Longsword', 'strength', '1d8 slashing'],
  mace: ['Mace', 'strength', '1d6 bludgeoning'],
  quarterstaff: ['Quarterstaff', 'strength', '1d6 bludgeoning'],
  dagger: ['Dagger', 'dexterity', '1d4 piercing'],
  shortbow: ['Shortbow', 'dexterity', '1d6 piercing'],
}

export const premades = Object.entries(builds).flatMap(([classKey, variants]) =>
  variants.map(([name, background, concept, turn], index) => ({
    id: `${classKey}-${index + 1}`, classKey, name, background, concept, turn,
  })))

export function makePremade(premade) {
  const { classKey, name, background, concept, turn } = premade
  const klass = CLASSES_BY_KEY[classKey]
  const origin = BACKGROUNDS_2024[background]
  const hero = starterHero(classKey, name)
  const rangedFighter = premade.id === 'fighter-2'
  if (rangedFighter) [hero.abilities.dexterity, hero.abilities.strength] = [hero.abilities.strength, hero.abilities.dexterity]
  const [boost2, boost1] = [...origin.abilities].sort((a, b) => hero.abilities[b] - hero.abilities[a])
  const originSkills = origin.skills.map((skill) => skill.toLowerCase().replaceAll(' ', '_'))
  const classSkills = klass.skillChoices.from.filter((skill) => !originSkills.includes(skill)).slice(0, klass.skillChoices.count)
  const [cantrips, spells] = magic[classKey] ?? [[], []]
  const kit = kitForClass(classKey)
  const equippedItems = kit.filter(({ slot }) => ['body', 'shield'].includes(slot)).map(({ id }) => id)
  const weapon = ['rogue', 'ranger'].includes(classKey) ?
    kit.find(({ id }) => id === 'shortbow') : kit.find(({ type }) => type === 'weapon')
  if (weapon) equippedItems.push(weapon.id)
  const sheet = buildStarterSheet({ ...hero, background, boost2, boost1, classSkills, cantrips, spells, concept,
    details: `${name} took up adventuring to put their training to work and earn the trust of a new party.`,
    equippedItems,
  }, '5e-2024')
  if (rangedFighter) {
    sheet.inventory = [...kitForClass('ranger').map((item) => ({ ...item, equipped: ['shortbow', 'leather'].includes(item.id) }))]
    sheet.ac = 11 + Math.floor((sheet.abilities.scores.dexterity - 10) / 2)
  }
  if (classKey === 'wizard') sheet.spellcasting.spellbook = [...spells, 'Detect Magic', 'Find Familiar']
  if (classKey === 'druid') sheet.spellcasting.cantrips.push('Produce Flame')
  if (classKey === 'warlock') {
    sheet.spellcasting.cantrips.push('Guidance', 'Light', 'Minor Illusion')
    sheet.spellcasting.rituals = ['Alarm', 'Detect Magic']
  }
  const [featureName, featureText] = classFeature[classKey]
  sheet.features.push({ name: featureName, desc: featureText })
  const [weaponName, ability, damage] = weaponProfiles[rangedFighter ? 'shortbow' : weapon.id]
  const key = classKey === 'monk' ? 'dexterity' : ability
  const modifier = Math.floor((sheet.abilities.scores[key] - 10) / 2)
  const attackBonus = modifier + 2 + (rangedFighter ? 2 : 0)
  if (rangedFighter) sheet.features.push({ name: 'Fighting Style · Archery', desc: '+2 to attack rolls with ranged weapons.' })
  return { ...sheet, premadeId: premade.id, quickTurn: turn,
    quickAttack: { name: weaponName, bonus: attackBonus, damage, modifier } }
}

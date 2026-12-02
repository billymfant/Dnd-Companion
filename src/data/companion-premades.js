import { CLASSES_BY_KEY } from './srd/classes.js'
import { spellLists } from './starting-spell-lists.js'
import { BACKGROUNDS_2024, buildStarterSheet, starterHero } from '../realm/model.js'
import { armorClass, equipItem, kitForClass } from '../realm/character.js'

// Two ready-to-play level-1 characters for each of the twelve classes.
// Only choices are written here (name, background, skills, spells, weapon).
// Every number on the finished sheet (ability scores, HP, AC, spell save DC,
// attack bonuses) is derived by the engine in makePremade, never typed by hand.
//
// Fields: name, background, concept (one line), hook (why they travel),
// turn (what to do on a typical turn), skills (class skill picks),
// weapon (item id from the class kit), and optional swapAbilities,
// kit (use another class's kit), expertise, initiate (Magic Initiate picks).
const builds = {
  barbarian: [
    { name: 'Bryn Ashmantle', background: 'Soldier', skills: ['perception', 'survival'], weapon: 'greataxe',
      concept: 'Stand between danger and the party.',
      hook: 'A caravan guard who lost a convoy on the forest road and wants to know what took it.',
      turn: 'Use a Bonus Action to Rage when a real fight starts, then move next to the biggest threat and attack with your greataxe.' },
    { name: 'Tova Reed', background: 'Criminal', skills: ['perception', 'survival'], weapon: 'greataxe',
      concept: 'A tough former smuggler who knows the hidden trails.',
      hook: 'She owes a debt to the people funding the expedition and is working it off as their guide.',
      turn: 'Scout ahead with Stealth and Survival. In a fight, Rage, then hold a doorway or path so enemies must come through you.' },
  ],
  bard: [
    { name: 'Lark Bellweather', background: 'Acolyte', skills: ['performance', 'persuasion', 'medicine'], weapon: 'dagger',
      initiate: { cantrips: ['Guidance', 'Sacred Flame'], spell: 'Bless' },
      concept: 'Win trust and keep allies on their feet.',
      hook: 'A temple singer sent to bring comfort to the frontier villages, and to report what frightens them.',
      turn: 'Give Bardic Inspiration (Bonus Action) to an ally before an important roll. Cast Vicious Mockery at range. Save Healing Word for an ally who drops to 0 HP.' },
    { name: 'Pip Lantern', background: 'Criminal', skills: ['deception', 'persuasion', 'perception'], weapon: 'dagger',
      concept: 'Talk your way through trouble.',
      hook: 'A travelling entertainer who talked his way onto the expedition one step ahead of an angry patron.',
      turn: 'Outside combat, lead with Deception or Persuasion. In a fight, open with Faerie Fire on a group so allies attack with Advantage, then use Vicious Mockery.' },
  ],
  cleric: [
    { name: 'Mara Dawnwell', background: 'Acolyte', skills: ['medicine', 'persuasion'], weapon: 'mace',
      initiate: { cantrips: ['Light', 'Spare the Dying'], spell: 'Shield of Faith' },
      concept: 'Protect and heal the party.',
      hook: 'Her shrine lost contact with a hermit in the forest, and she volunteered to find out why.',
      turn: 'Open with Bless when three allies can benefit. After that, Sacred Flame at range. Healing Word (Bonus Action) picks up an ally at 0 HP.' },
    { name: 'Orin Flint', background: 'Soldier', skills: ['insight', 'medicine'], weapon: 'mace',
      concept: 'Hold the front line beside other defenders.',
      hook: 'A retired field chaplain who still walks at the front of any group heading into danger.',
      turn: 'Stand at the front with shield raised. Attack with your mace or cast Sacred Flame, and use Guiding Bolt on a dangerous enemy so the next attack against it has Advantage.' },
  ],
  druid: [
    { name: 'Fern Alder', background: 'Sage', skills: ['nature', 'perception'], weapon: 'quarterstaff',
      initiate: { cantrips: ['Mage Hand', 'Light'], spell: 'Detect Magic' },
      concept: 'Control terrain and read signs of nature.',
      hook: 'She has studied this forest from books for years and wants to see whether the old accounts are true.',
      turn: 'Cast Entangle on a group before they reach your friends, then throw Produce Flame from a safe distance each turn.' },
    { name: 'Rowan Moss', background: 'Acolyte', skills: ['medicine', 'survival'], weapon: 'quarterstaff',
      initiate: { cantrips: ['Sacred Flame', 'Spare the Dying'], spell: 'Healing Word' },
      concept: 'Support the party from behind the front line.',
      hook: 'A grove-keeper whose stream has turned bitter. The source lies somewhere deeper in the forest.',
      turn: 'Give Guidance before skill checks outside combat. In a fight, use Faerie Fire to help allies hit, and keep a slot for Cure Wounds or Healing Word.' },
  ],
  fighter: [
    { name: 'Mira Ironvale', background: 'Soldier', skills: ['perception', 'survival'], weapon: 'longsword',
      style: ['Fighting Style · Protection', 'When a creature you can see attacks someone else within 5 feet of you, use your Reaction and your shield to give that attack Disadvantage.'],
      concept: 'Hold the line with sword and shield.',
      hook: 'A militia sergeant hired to make sure everyone on the expedition comes home.',
      turn: 'Move beside the ally who most needs protection and attack with your longsword. Use Second Wind (Bonus Action) when you are below half HP.' },
    { name: 'Dain Quickstep', background: 'Criminal', skills: ['acrobatics', 'perception'], weapon: 'shortbow',
      swapAbilities: ['strength', 'dexterity'], kit: 'ranger', archery: true,
      style: ['Fighting Style · Archery', '+2 to attack rolls with ranged weapons. This is already included in your shortbow attack.'],
      concept: 'Find a clear shot and cover the party from range.',
      hook: 'A poacher offered a pardon in exchange for keeping the expedition fed and alive.',
      turn: 'Stay 30 feet or more from enemies, shoot your shortbow, and end your move behind cover when you can. Use Second Wind if you get hurt.' },
  ],
  monk: [
    { name: 'Sable Wind', background: 'Criminal', skills: ['acrobatics', 'insight'], weapon: 'quarterstaff',
      concept: 'Move quickly and threaten exposed foes.',
      hook: 'A former street runner looking for the teacher who vanished on the forest road.',
      turn: 'Attack with your staff, then make an Unarmed Strike as a Bonus Action. Pick targets at the edge of the fight, such as archers and spellcasters.' },
    { name: 'Iona Stone', background: 'Soldier', skills: ['insight', 'stealth'], weapon: 'quarterstaff',
      concept: 'Stand watch and intervene when an ally is threatened.',
      hook: 'A monastery gate-warden sent to escort the expedition past the old shrine.',
      turn: 'Stay near the most fragile ally. When an enemy reaches them, strike with your staff and follow up with a Bonus Action Unarmed Strike.' },
  ],
  paladin: [
    { name: 'Garran Oakshield', background: 'Soldier', skills: ['insight', 'persuasion'], weapon: 'longsword',
      concept: 'Keep the front line steady.',
      hook: 'He swore an oath to a dying friend to finish the journey she could not.',
      turn: 'Fight at the front with sword and shield. Use Lay on Hands (Bonus Action) to bring a fallen ally back into the fight.' },
    { name: 'Seren Bright', background: 'Acolyte', skills: ['persuasion', 'medicine'], weapon: 'longsword',
      initiate: { cantrips: ['Guidance', 'Light'], spell: 'Shield of Faith' },
      concept: 'Lead negotiations and protect the vulnerable.',
      hook: 'An envoy of her order, sent to make peace with whoever, or whatever, lives in the forest.',
      turn: 'Try Persuasion before swords. If a fight starts, cast Bless on yourself and two allies, then attack with your longsword.' },
  ],
  ranger: [
    { name: 'Kestrel Fen', background: 'Criminal', skills: ['perception', 'survival', 'nature'], weapon: 'shortbow',
      concept: 'Scout and attack from range.',
      hook: 'A trapper who knows the forest edge and wants to see what lies past it.',
      turn: 'Cast Hunter’s Mark (Bonus Action) on a target you expect to keep attacking, then shoot it with your shortbow each turn.' },
    { name: 'Asha Brook', background: 'Sage', skills: ['perception', 'survival', 'investigation'], weapon: 'shortbow',
      initiate: { cantrips: ['Mage Hand', 'Light'], spell: 'Detect Magic' },
      concept: 'Track enemies and get the party through rough terrain.',
      hook: 'A map-maker’s apprentice determined to chart the parts of the forest marked “unknown”.',
      turn: 'Follow tracks with Survival and study clues with Investigation. In a fight, shoot from range and use Ensnaring Strike when stopping one foe matters.' },
  ],
  rogue: [
    { name: 'Nim Copperlock', background: 'Criminal', skills: ['perception', 'investigation', 'acrobatics', 'deception'], weapon: 'shortbow',
      expertise: ['stealth', 'sleight_of_hand'],
      concept: 'Find traps and strike from cover.',
      hook: 'A locksmith’s apprentice who heard there is a sealed vault somewhere under the trees.',
      turn: 'Shoot a foe that an ally is standing next to, so Sneak Attack applies. Then move behind cover.' },
    { name: 'Vela Thread', background: 'Soldier', skills: ['insight', 'perception', 'persuasion', 'stealth'], weapon: 'dagger',
      expertise: ['insight', 'stealth'],
      concept: 'A former army scout who reads people and fights up close.',
      hook: 'She left the army after a bad order and now chooses for herself whom to follow.',
      turn: 'Use Insight before you trust a story. In a fight, stab a foe that an ally is next to for Sneak Attack, and do not stand alone.' },
  ],
  sorcerer: [
    { name: 'Ember Voss', background: 'Acolyte', skills: ['persuasion', 'arcana'], weapon: 'dagger',
      initiate: { cantrips: ['Guidance', 'Sacred Flame'], spell: 'Healing Word' },
      concept: 'Handle negotiations and deal ranged magic damage.',
      hook: 'Raised in a temple that feared her magic, she wants to learn where it comes from.',
      turn: 'Cast Fire Bolt from range each turn. Use Magic Missile when you must not miss, and keep a slot for Shield (Reaction) when an attack would hit you.' },
    { name: 'Nessa Spark', background: 'Criminal', skills: ['deception', 'insight'], weapon: 'dagger',
      concept: 'Open escapes and distract enemies.',
      hook: 'Her powers appeared during a burglary. She is leaving town until people stop asking questions.',
      turn: 'Use Minor Illusion to create a distraction before a fight. In combat, stay 30 feet back and cast Fire Bolt.' },
  ],
  warlock: [
    { name: 'Vale Nightglass', background: 'Acolyte', skills: ['arcana', 'intimidation'], weapon: 'dagger',
      initiate: { cantrips: ['Sacred Flame', 'Thaumaturgy'], spell: 'Healing Word' },
      concept: 'Keep pressure on enemies from a distance.',
      hook: 'His patron whispered one word, the name of the forest, and has said nothing since.',
      turn: 'Cast Eldritch Blast every turn. In a longer fight, cast Hex (Bonus Action) on your target first. Your one spell slot returns on a Short Rest.' },
    { name: 'Corin Ash', background: 'Sage', skills: ['investigation', 'nature'], weapon: 'dagger',
      initiate: { cantrips: ['Prestidigitation', 'Fire Bolt'], spell: 'Shield' },
      concept: 'Investigate strange magic and guard the rear.',
      hook: 'A scholar who signed a pact for knowledge and now wants to read what he agreed to.',
      turn: 'Cast Eldritch Blast from behind cover. If an enemy hurts you, answer with Hellish Rebuke (Reaction). Your one spell slot returns on a Short Rest.' },
  ],
  wizard: [
    { name: 'Elia Quill', background: 'Sage', skills: ['investigation', 'insight'], weapon: 'quarterstaff',
      initiate: { cantrips: ['Light', 'Prestidigitation'], spell: 'Feather Fall' },
      concept: 'Solve magical problems and control fights.',
      hook: 'Her college sent her to copy the inscriptions at a ruin nobody has visited in a century.',
      turn: 'Cast Grease under a group of enemies or Ray of Frost to slow one. Keep a slot for Shield (Reaction) when an attack would hit you.' },
    { name: 'Tamsin Starling', background: 'Criminal', skills: ['arcana', 'investigation'], weapon: 'quarterstaff',
      concept: 'Scout with magic and create openings.',
      hook: 'A self-taught wizard who learned from a stolen spellbook and hopes its owner is not on this road.',
      turn: 'Test a plan with Mage Hand or Minor Illusion before anyone takes a risk. In a fight, stay back and use Magic Missile for reliable damage.' },
  ],
}

// [cantrips, level-1 spells]. For the wizard the spells are the spellbook and
// `prepared` lists the four ready to cast.
const magic = {
  bard: [['Light', 'Vicious Mockery'], ['Healing Word', 'Dissonant Whispers', 'Faerie Fire', 'Thunderwave']],
  cleric: [['Guidance', 'Sacred Flame', 'Thaumaturgy'], ['Bless', 'Cure Wounds', 'Guiding Bolt', 'Healing Word']],
  druid: [['Druidcraft', 'Guidance'], ['Cure Wounds', 'Entangle', 'Faerie Fire', 'Thunderwave']],
  paladin: [[], ['Bless', 'Cure Wounds']],
  ranger: [[], ['Cure Wounds', 'Ensnaring Strike']],
  sorcerer: [['Fire Bolt', 'Light', 'Mage Hand', 'Minor Illusion'], ['Magic Missile', 'Shield']],
  warlock: [['Eldritch Blast', 'Mage Hand'], ['Hellish Rebuke', 'Hex']],
  wizard: [['Ray of Frost', 'Mage Hand', 'Minor Illusion'], ['Grease', 'Mage Armor', 'Magic Missile', 'Shield', 'Detect Magic', 'Find Familiar']],
}
const wizardPrepared = ['Grease', 'Mage Armor', 'Magic Missile', 'Shield']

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

// What to keep an eye on during play. Shown on the sheet and the printout.
const classResources = {
  barbarian: ['Rage: 2 uses. One returns on a Short Rest, all on a Long Rest.'],
  bard: ['Bardic Inspiration: uses equal to your Charisma modifier, back on a Long Rest.', 'Spell slots: two level-1 slots, back on a Long Rest.'],
  cleric: ['Spell slots: two level-1 slots, back on a Long Rest.', 'Cantrips such as Sacred Flame never run out.'],
  druid: ['Spell slots: two level-1 slots, back on a Long Rest.', 'Cantrips such as Produce Flame never run out.'],
  fighter: ['Second Wind: 2 uses. One returns on a Short Rest, all on a Long Rest.'],
  monk: ['Bonus Action Unarmed Strike: every turn, no cost.'],
  paladin: ['Lay on Hands: a pool of 5 HP of healing, back on a Long Rest.', 'Spell slots: two level-1 slots, back on a Long Rest.'],
  ranger: ['Hunter’s Mark: 2 free casts per Long Rest.', 'Spell slots: two level-1 slots, back on a Long Rest.'],
  rogue: ['Sneak Attack: once per turn, no limit per day.'],
  sorcerer: ['Innate Sorcery: 2 uses per Long Rest.', 'Spell slots: two level-1 slots, back on a Long Rest.'],
  warlock: ['Pact Magic: one level-1 slot, back on a Short or Long Rest.', 'Eldritch Blast is a cantrip and never runs out.'],
  wizard: ['Spell slots: two level-1 slots, back on a Long Rest.', 'Arcane Recovery: regain one level-1 slot on a Short Rest, once per Long Rest.'],
}

const originFeatText = {
  Alert: 'Add your Proficiency Bonus to Initiative rolls (already included on this sheet). After rolling Initiative you can swap your result with a willing ally.',
  'Savage Attacker': 'Once per turn when you hit with a weapon, roll the weapon’s damage dice twice and use either result.',
}

// [name, ability, damage]. Finesse and ranged weapons use Dexterity.
const weaponProfiles = {
  greataxe: ['Greataxe', 'strength', '1d12 slashing'],
  longsword: ['Longsword', 'strength', '1d8 slashing'],
  mace: ['Mace', 'strength', '1d6 bludgeoning'],
  quarterstaff: ['Quarterstaff', 'strength', '1d6 bludgeoning'],
  dagger: ['Dagger', 'dexterity', '1d4 piercing'],
  shortbow: ['Shortbow', 'dexterity', '1d6 piercing'],
}

const LEVEL_ONE_PROFICIENCY = 2
const modifierOf = (score) => Math.floor((score - 10) / 2)
const titleCase = (key) => key.replace(/(^|_)(\w)/g, (_, gap, letter) => (gap ? ' ' : '') + letter.toUpperCase()).replace(' Of ', ' of ')

export const premades = Object.entries(builds).flatMap(([classKey, variants]) =>
  variants.map((build, index) => ({ ...build, id: `${classKey}-${index + 1}`, classKey })))

// Which ability a premade's Magic Initiate spells use: the class's own casting
// ability, so the spell save DC printed on the sheet applies to them too.
export function initiateList(premade) {
  const feat = BACKGROUNDS_2024[premade.background].feat
  return feat.includes('Cleric') ? 'cleric' : feat.includes('Wizard') ? 'wizard' : null
}

export function makePremade(premade) {
  const { classKey, name, background, concept, hook, turn } = premade
  const klass = CLASSES_BY_KEY[classKey]
  const origin = BACKGROUNDS_2024[background]
  const hero = starterHero(classKey, name)
  if (premade.swapAbilities) {
    const [a, b] = premade.swapAbilities
    ;[hero.abilities[a], hero.abilities[b]] = [hero.abilities[b], hero.abilities[a]]
  }
  // The larger background boost goes to the higher of the eligible scores.
  const [boost2, boost1] = [...origin.abilities].sort((a, b) => hero.abilities[b] - hero.abilities[a])
  const [cantrips, spells] = magic[classKey] ?? [[], []]

  let sheet = buildStarterSheet({ ...hero, background, boost2, boost1, concept, details: hook,
    classSkills: premade.skills, cantrips, spells,
    ...(classKey === 'wizard' ? { prepared: wizardPrepared } : {}),
  }, '5e-2024')

  // Equipment: wear the kit's armor and shield, then hold the chosen weapon.
  // equipItem (engine) recalculates Armor Class and frees hands as needed.
  if (premade.kit) sheet = { ...sheet, inventory: kitForClass(premade.kit) }
  for (const item of sheet.inventory.filter(({ slot }) => ['body', 'shield'].includes(slot))) {
    sheet = equipItem(sheet, item.id, true)
  }
  sheet = equipItem(sheet, premade.weapon, true)
  sheet.ac = armorClass(sheet)

  sheet.skills = sheet.skills.map((skill) => skill.includes('_') || skill === skill.toLowerCase() ? titleCase(skill) : skill)
  if (premade.expertise) sheet.expertise = [...premade.expertise]

  const magicSheet = sheet.spellcasting
  if (classKey === 'druid') magicSheet.cantrips.push('Produce Flame')
  if (classKey === 'warlock') {
    magicSheet.cantrips.push('Guidance', 'Light', 'Minor Illusion')
    magicSheet.rituals = ['Alarm', 'Detect Magic']
  }
  if (magicSheet) {
    magicSheet.note = klass.key === 'wizard'
      ? 'Spells lists what you have prepared today. Your spellbook holds everything you could prepare after a Long Rest.'
      : 'Casting a level-1 spell uses one slot. Cantrips are free.'
  }

  // Origin feat, written out so nobody needs to look it up at the table.
  const feat = sheet.features.find((feature) => feature.name === origin.feat)
  if (premade.initiate && magicSheet) {
    const { cantrips: extra, spell } = premade.initiate
    for (const cantrip of extra) if (!magicSheet.cantrips.includes(cantrip)) magicSheet.cantrips.push(cantrip)
    if (!magicSheet.spells.includes(spell)) magicSheet.spells.push(spell)
    feat.desc = `You know the cantrips ${extra.join(' and ')}. ${spell} is always prepared, and you can cast it once per Long Rest without a spell slot. These use your ${klass.name} spellcasting ability.`
  } else if (originFeatText[origin.feat]) {
    feat.desc = originFeatText[origin.feat]
  }

  const [featureName, featureText] = classFeature[classKey]
  sheet.features.push({ name: featureName, desc: featureText })
  if (premade.style) sheet.features.push({ name: premade.style[0], desc: premade.style[1] })
  if (premade.expertise) {
    sheet.features.push({ name: 'Expertise', desc: `Your Proficiency Bonus is doubled for ${premade.expertise.map(titleCase).join(' and ')}.` })
  }

  const [weaponName, weaponAbility, damage] = weaponProfiles[premade.weapon]
  const ability = classKey === 'monk' ? 'dexterity' : weaponAbility
  const modifier = modifierOf(sheet.abilities.scores[ability])
  const bonus = modifier + LEVEL_ONE_PROFICIENCY + (premade.archery ? 2 : 0)

  return { ...sheet, premadeId: premade.id, conditions: [], notes: '',
    quickTurn: turn, quickResources: classResources[classKey],
    quickAttack: { name: weaponName, ability, bonus, damage, modifier } }
}

// Checks a built premade against the rules data. Returns a list of problems;
// an empty list means the sheet is consistent. Used by the test suite.
export function checkPremade(premade, sheet = makePremade(premade)) {
  const problems = []
  const expect = (label, actual, wanted) => { if (actual !== wanted) problems.push(`${premade.id}: ${label} is ${actual}, expected ${wanted}`) }
  const klass = CLASSES_BY_KEY[premade.classKey]
  const origin = BACKGROUNDS_2024[premade.background]
  if (!klass || !origin) return [`${premade.id}: unknown class or background`]
  const scores = sheet.abilities.scores
  const mod = (key) => modifierOf(scores[key])

  expect('level', sheet.level, 1)
  expect('base scores', Object.values(sheet.abilities.base).sort((a, b) => a - b).join(','), '8,10,12,13,14,15')
  const boosts = Object.keys(scores).filter((key) => scores[key] !== sheet.abilities.base[key])
  expect('total background boost', Object.keys(scores).reduce((sum, key) => sum + scores[key] - sheet.abilities.base[key], 0), 3)
  if (boosts.some((key) => !origin.abilities.includes(key))) problems.push(`${premade.id}: boost outside background abilities`)
  expect('max HP', sheet.hp.max, klass.hitDie + mod('constitution'))
  expect('current HP', sheet.hp.current, sheet.hp.max)
  expect('AC', sheet.ac, armorClass(sheet))

  const classPicks = premade.skills
  expect('class skill count', classPicks.length, klass.skillChoices.count)
  expect('distinct skills', new Set(sheet.skills).size, klass.skillChoices.count + origin.skills.length)
  for (const skill of classPicks) if (!klass.skillChoices.from.includes(skill)) problems.push(`${premade.id}: ${skill} is not a ${klass.name} skill`)
  for (const skill of premade.expertise ?? []) {
    if (!sheet.skills.includes(titleCase(skill))) problems.push(`${premade.id}: expertise in unproficient skill ${skill}`)
  }

  const equipped = sheet.inventory.filter((item) => item.equipped)
  if (!equipped.some((item) => item.id === premade.weapon)) problems.push(`${premade.id}: weapon ${premade.weapon} is not equipped`)
  if (equipped.some((item) => item.slot === 'hands') && equipped.some((item) => item.slot === 'shield')) problems.push(`${premade.id}: two-handed weapon with a shield`)
  if (premade.classKey === 'monk' && equipped.some((item) => item.type === 'armor')) problems.push(`${premade.id}: monk in armor`)

  const attack = sheet.quickAttack
  expect('attack bonus', attack.bonus, mod(attack.ability) + LEVEL_ONE_PROFICIENCY + (premade.archery ? 2 : 0))
  expect('damage modifier', attack.modifier, mod(attack.ability))

  const casting = sheet.spellcasting
  const castingAbility = klass.spellcastingAbility
  expect('is a spellcaster', Boolean(casting), Boolean(castingAbility))
  if (casting && castingAbility) {
    expect('casting ability', casting.ability, castingAbility)
    expect('spell save DC', casting.dc, 8 + LEVEL_ONE_PROFICIENCY + mod(castingAbility))
    expect('spell attack', casting.attack, LEVEL_ONE_PROFICIENCY + mod(castingAbility))
    expect('level-1 slots', casting.slots[1].total, premade.classKey === 'warlock' ? 1 : 2)
    const [classCantrips, classSpells] = spellLists[premade.classKey]
    const [cantrips, spells] = magic[premade.classKey]
    for (const name of cantrips) if (!classCantrips.includes(name)) problems.push(`${premade.id}: ${name} is not a ${klass.name} cantrip`)
    for (const name of spells) if (!classSpells.includes(name)) problems.push(`${premade.id}: ${name} is not a ${klass.name} spell`)
    const listKey = premade.initiate ? initiateList(premade) : null
    if (premade.initiate) {
      if (!listKey) problems.push(`${premade.id}: Magic Initiate picks without the feat`)
      else {
        for (const name of premade.initiate.cantrips) if (!spellLists[listKey][0].includes(name)) problems.push(`${premade.id}: ${name} is not a ${listKey} cantrip`)
        if (!spellLists[listKey][1].includes(premade.initiate.spell)) problems.push(`${premade.id}: ${premade.initiate.spell} is not a ${listKey} spell`)
        if (new Set(premade.initiate.cantrips).size !== 2) problems.push(`${premade.id}: Magic Initiate needs two different cantrips`)
      }
    }
    if (new Set(casting.cantrips).size !== casting.cantrips.length) problems.push(`${premade.id}: duplicate cantrip`)
    if (new Set(casting.spells).size !== casting.spells.length) problems.push(`${premade.id}: duplicate spell`)
  }
  if (initiateList(premade) && !premade.initiate) problems.push(`${premade.id}: Magic Initiate has no picks`)
  return problems
}

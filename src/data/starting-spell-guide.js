import { spellLists, spellMetadata } from './starting-spell-lists.js'

const effects = {
  'Acid Splash': 'Splash a small area with acid. Creatures there make Dexterity saves.',
  Alarm: 'Ward a door, window, or small area and receive an alert if an intruder enters.',
  'Animal Friendship': 'Try to calm a Beast by magically convincing it you mean no harm.',
  Bane: 'Make several enemies less accurate and worse at saving throws.',
  Bless: 'Improve several allies’ attack rolls and saving throws.',
  'Burning Hands': 'Send fire through a short cone. Dexterity saves reduce the damage.',
  'Charm Person': 'A Humanoid that fails its save treats you as a friendly acquaintance for a time.',
  'Chill Touch': 'Make a melee spell attack that deals necrotic damage and briefly prevents healing.',
  'Chromatic Orb': 'Throw a sphere of elemental damage. Matching damage dice can make it jump to another target.',
  'Color Spray': 'Blind nearby creatures in a short cone if they fail their saves.',
  Command: 'Give a brief magical command that a target must obey on its next turn if it fails its save.',
  'Comprehend Languages': 'Understand the literal meaning of languages you hear and understand writing you touch.',
  'Create or Destroy Water': 'Create clean water or rain, or remove water or fog.',
  'Cure Wounds': 'Touch a creature to restore 2d8 plus your spellcasting modifier in Hit Points.',
  'Dancing Lights': 'Make and move floating lights. Useful for illuminating an area at a distance.',
  'Detect Evil and Good': 'Sense certain supernatural creatures and consecrated or desecrated places nearby.',
  'Detect Magic': 'Sense nearby magic and examine visible auras.',
  'Detect Poison and Disease': 'Locate poisons, poisonous creatures, and magical contagions nearby.',
  'Disguise Self': 'Change how you and your gear look. Physical contact can reveal the illusion.',
  'Dissonant Whispers': 'Deal psychic damage and force a target that fails its save to use its Reaction to move away if available.',
  'Divine Favor': 'Add a little radiant damage to your weapon hits for one minute.',
  'Divine Smite': 'After a melee weapon or Unarmed Strike hit, spend a Bonus Action to add radiant damage.',
  Druidcraft: 'Create a small natural effect, such as predicting the weather or opening a flower.',
  'Eldritch Blast': 'Make a ranged spell attack that deals force damage.',
  Elementalism: 'Create small effects with air, earth, fire, or water for utility and roleplay.',
  'Ensnaring Strike': 'After a weapon hit, conjure vines that can restrain the target and deal damage.',
  Entangle: 'Grow grasping plants that hinder movement and can restrain creatures in an area.',
  'Expeditious Retreat': 'Dash when you cast it and as a Bonus Action on later turns while it lasts.',
  'Faerie Fire': 'Outline creatures and objects. Attacks against affected creatures gain Advantage if the attacker can see them.',
  'False Life': 'Give yourself a buffer of temporary Hit Points.',
  'Feather Fall': 'Use a Reaction to slow the fall of yourself and other falling creatures.',
  'Find Familiar': 'Summon a spirit companion that can scout and deliver touch spells.',
  'Fire Bolt': 'Make a ranged fire attack. It can ignite unattended flammable objects.',
  'Floating Disk': 'Create a floating platform that follows you and carries cargo.',
  'Fog Cloud': 'Fill an area with thick fog that blocks vision.',
  Goodberry: 'Create berries that each heal 1 Hit Point and provide a day of nourishment.',
  Grease: 'Make a patch of slippery ground that can knock creatures Prone.',
  Guidance: 'Help a creature with a chosen skill by adding a d4 to checks using it while the spell lasts.',
  'Guiding Bolt': 'Deal radiant damage and set up Advantage for the next attack against the target.',
  'Healing Word': 'Restore 2d4 plus your spellcasting modifier in Hit Points at range as a Bonus Action.',
  'Hellish Rebuke': 'Use a Reaction after a creature damages you to retaliate with fire.',
  Heroism: 'Protect an ally from being Frightened and renew a small temporary HP buffer each turn.',
  Hex: 'Deal extra necrotic damage when you hit the marked creature and hinder checks using a chosen ability.',
  'Hideous Laughter': 'A target that fails its Wisdom save falls Prone and becomes Incapacitated while affected.',
  'Hunter’s Mark': 'Mark a quarry for extra force damage on attack hits and help tracking it.',
  'Ice Knife': 'Throw an icy projectile that bursts into cold damage around the target, even on a miss.',
  Identify: 'Learn an item’s magical properties or discover what spells are affecting a creature.',
  'Illusory Script': 'Hide a written message from readers you have not designated.',
  'Inflict Wounds': 'Touch a creature and deal necrotic damage, reduced by a successful Constitution save.',
  Jump: 'Let a creature make a long jump by spending a smaller portion of its movement.',
  Light: 'Make an object glow so the party can see in the dark.',
  Longstrider: 'Increase a creature’s Speed by 10 feet for one hour.',
  'Mage Armor': 'Set an unarmored target’s base AC to 13 plus its Dexterity modifier.',
  'Mage Hand': 'Move a small object or interact with simple objects at a distance.',
  'Magic Missile': 'Send three force darts that hit automatically unless stopped by Shield.',
  Mending: 'Repair a single small break or tear in an object.',
  Message: 'Whisper to a distant creature and let that creature reply privately.',
  'Minor Illusion': 'Make a brief sound or a small stationary image.',
  'Poison Spray': 'Make a ranged spell attack that deals poison damage.',
  Prestidigitation: 'Perform small tricks such as cleaning an item, flavoring food, or lighting a candle.',
  'Produce Flame': 'Hold a magical flame for light or throw it to make a ranged fire attack.',
  'Protection from Evil and Good': 'Protect a creature against attacks and some conditions from specified supernatural creature types.',
  'Purify Food and Drink': 'Remove poison and rot from nonmagical food and drink.',
  'Ray of Frost': 'Deal cold damage at range and reduce the target’s Speed briefly.',
  'Ray of Sickness': 'Make a ranged spell attack that deals poison damage and briefly Poisons the target on a hit.',
  Resistance: 'Touch a creature and help protect it against one chosen damage type.',
  'Sacred Flame': 'Deal radiant damage if the target fails a Dexterity save. Cover gives it no bonus to that save.',
  Sanctuary: 'Ward a creature. A foe that tries to attack it must pass a Wisdom save or redirect or lose the attack.',
  'Searing Smite': 'Add fire damage after a melee hit and ignite the target briefly.',
  Shield: 'Use a Reaction for +5 AC until your next turn and protection against Magic Missile.',
  'Shield of Faith': 'Give a creature +2 AC while you maintain Concentration.',
  Shillelagh: 'Empower a club or quarterstaff so you can attack with your spellcasting ability.',
  'Shocking Grasp': 'Make a melee lightning attack that prevents Opportunity Attacks briefly on a hit.',
  'Silent Image': 'Create a movable visual illusion with no sound or physical substance.',
  Sleep: 'Creatures in a small area make Wisdom saves. Those that keep failing can fall Unconscious.',
  'Sorcerous Burst': 'Make a ranged spell attack in a chosen damage type. Maximum damage dice can generate extra dice.',
  'Spare the Dying': 'Stabilize a creature at 0 Hit Points.',
  'Speak with Animals': 'Communicate with Beasts and ask about what they have perceived.',
  'Starry Wisp': 'Deal radiant damage at range and briefly illuminate the target so it cannot benefit from Invisibility.',
  Thaumaturgy: 'Create an attention-grabbing sign, such as a booming voice or rattling shutters.',
  Thunderwave: 'Damage and possibly push creatures in a nearby cube with a wave of thunder.',
  'True Strike': 'Make a weapon attack using your spellcasting ability instead of Strength or Dexterity.',
  'Unseen Servant': 'Summon an invisible force to perform simple chores.',
  'Vicious Mockery': 'Deal psychic damage and give the target Disadvantage on its next attack if it fails a Wisdom save.',
}

export const startingLimits = {
  bard: [2, 4], cleric: [3, 4], druid: [2, 4], paladin: [0, 2], ranger: [0, 2],
  sorcerer: [4, 2], warlock: [2, 2], wizard: [3, 6],
}

export function getStartingChoices(classKey, level) {
  return (spellLists[classKey]?.[level] ?? [])
    .filter((name) => classKey !== 'ranger' || name !== 'Hunter’s Mark')
    .map((name) => {
      const [, school, tags] = spellMetadata[name]
      return { name, school, concentration: tags.includes('C'), ritual: tags.includes('R'), material: tags.includes('M'), effect: effects[name] }
    })
}

const canon = (name) => name.trim().replaceAll("'", '’').toLowerCase()

export function normalizeStartingPicks(value, options) {
  const keys = new Set((Array.isArray(value) ? value : String(value ?? '').split(',')).map(canon))
  return options.filter(({ name }) => keys.has(canon(name))).map(({ name }) => name)
}

export function validStartingMagic(hero) {
  const limits = startingLimits[hero.classKey]
  if (!limits) return true
  const cantrips = normalizeStartingPicks(hero.cantrips, getStartingChoices(hero.classKey, 0))
  const spells = normalizeStartingPicks(hero.spells, getStartingChoices(hero.classKey, 1))
  const prepared = normalizeStartingPicks(hero.prepared, spells.map((name) => ({ name })))
  return cantrips.length === limits[0] && spells.length === limits[1] && (hero.classKey !== 'wizard' || prepared.length === 4)
}

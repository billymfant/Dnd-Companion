// Warlock, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const INVOCATIONS = [
  { key: 'chain', name: 'Pact of the Chain', desc: 'Gain a familiar with special form options. Pick this for scouting and a magical companion.' },
  { key: 'blade', name: 'Pact of the Blade', desc: 'Conjure or bond with a weapon and use Charisma for its attacks.' },
  { key: 'tome', name: 'Pact of the Tome', desc: 'Gain a Book of Shadows with three extra cantrips and two first-level rituals.' },
  { key: 'devils-sight', name: 'Devil’s Sight', desc: 'See normally through dim light and darkness, including magical darkness, out to 120 feet.' },
  { key: 'mask', name: 'Mask of Many Faces', desc: 'Cast Disguise Self without spending a spell slot.' },
  { key: 'agonizing', name: 'Agonizing Blast', desc: 'Add Charisma to the damage of a chosen Warlock cantrip. You must know a damaging Warlock cantrip.' },
]
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']
const arcanum = (tier) => ['Mystic Arcanum', `Choose one tier-${tier} spell you can cast once per long rest without a pact slot.`]
const spells = (name) => [`${name} Spells`, 'Certain spells are always prepared. The list grows at Warlock levels 5, 7, and 9.']

export default {
  key: 'warlock',
  name: 'Warlock',
  blurb: 'A spellcaster whose magic comes from a pact with an otherworldly being.',
  subclassWord: 'patron',
  subclassLevels: [3, 6, 10, 14],
  rulesUrl: 'https://www.dndbeyond.com/sources/dnd/br-2024/character-classes#Warlock',
  features: {
    1: [
      ['Pact Magic', 'Cast Warlock spells with pact slots, which all return after a short or long rest.'],
      ['Eldritch Invocations', 'Choose your first invocation, a fragment of forbidden knowledge that changes what you can do.'],
    ],
    2: [['Magical Cunning', 'Restore up to half your maximum pact slots, rounded up, after a one-minute rite once per long rest.']],
    4: [ASI],
    8: [ASI],
    9: [['Contact Patron', 'Contact Other Plane is always prepared, and you can cast it once per long rest to reach your patron without a slot.']],
    11: [arcanum(6)],
    12: [ASI],
    13: [arcanum(7)],
    15: [arcanum(8)],
    16: [ASI],
    17: [arcanum(9)],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Eldritch Master', 'Magical Cunning restores every expended pact slot.']],
  },
  tracks: [
    { label: 'Invocations', values: [1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10] },
    { label: 'Cantrips', values: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] },
    { label: 'Prepared spells', values: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15] },
    { label: 'Pact slots', values: [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4] },
    { label: 'Pact slot tier', values: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5] },
  ],
  picks: [
    { id: 'first', level: 1, title: 'First invocation', count: 1, intro: 'Choose your first invocation from these pact options.', options: INVOCATIONS.slice(0, 3) },
    { id: 'extra', level: 2, title: 'Two more invocations', count: 2, without: 'first',
      intro: 'Keep your first invocation and plan two more from these examples. You can combine more than one pact.', options: INVOCATIONS },
  ],
  subclasses: {
    archfey: {
      name: 'Archfey Patron',
      blurb: 'A lord or lady of the Feywild who grants teleporting, beguiling magic.',
      aliases: ['The Archfey'],
      features: {
        3: [['Steps of the Fey', 'Gain extra uses of Misty Step and choose an effect when you teleport.'], spells('Archfey')],
        6: [['Misty Escape', 'Teleport when damaged and gain additional effects for your Misty Step.']],
        10: [['Beguiling Defenses', 'Become immune to being charmed. React to an attack by reducing and potentially returning damage.']],
        14: [['Bewitching Magic', 'Combine certain enchantment and illusion spells with Misty Step.']],
      },
    },
    celestial: {
      name: 'Celestial Patron',
      blurb: 'A being of the Upper Planes who grants healing and radiant power.',
      aliases: ['The Celestial'],
      features: {
        3: [['Healing Light', 'Use a pool of dice to restore hit points with a bonus action.'], spells('Celestial')],
        6: [['Radiant Soul', 'Resist radiant damage and boost the fire or radiant damage of a spell once per turn.']],
        10: [['Celestial Resilience', 'Grant temporary hit points to yourself and allies after a rest or Magical Cunning.']],
        14: [['Searing Vengeance', 'Let yourself or an ally rise from the brink and release radiant power.']],
      },
    },
    fiend: {
      name: 'Fiend Patron',
      blurb: 'A power of the Lower Planes who rewards destruction with resilience.',
      aliases: ['The Fiend'],
      features: {
        3: [['Dark One’s Blessing', 'Gain temporary hit points when you defeat an enemy or when an enemy falls close to you.'], spells('Fiend')],
        6: [['Dark One’s Own Luck', 'Add a d10 to an ability check or saving throw.']],
        10: [['Fiendish Resilience', 'Choose a damage resistance when you finish a short or long rest.']],
        14: [['Hurl Through Hell', 'Force a creature you hit to save against a brief trip through the Lower Planes. A creature other than a fiend takes psychic damage.']],
      },
    },
    'great-old-one': {
      name: 'Great Old One Patron',
      blurb: 'An alien, unknowable mind that grants telepathy and psychic magic.',
      aliases: ['The Great Old One'],
      features: {
        3: [
          ['Awakened Mind', 'Establish a telepathic link with a creature you can see.'],
          ['Psychic Spells', 'Adapt certain spells for subtle casting or psychic damage.'],
          spells('Great Old One'),
        ],
        6: [['Clairvoyant Combatant', 'Use your telepathic link to gain an edge against a foe that fails its save.']],
        10: [['Eldritch Hex', 'Hex is always prepared and grows stronger.'], ['Thought Shield', 'Gain protections for your mind.']],
        14: [['Create Thrall', 'Improve Summon Aberration and let your summoned ally exploit your Hex.']],
      },
    },
  },
}

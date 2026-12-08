// Ranger, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']
const spells = (name) => [`${name} Spells`, 'Certain spells are always prepared. The list grows at Ranger levels 5, 9, 13, and 17.']
const STYLES = [
  { key: 'archery', name: 'Archery', desc: 'Add +2 to attack rolls you make with ranged weapons.' },
  { key: 'defense', name: 'Defense', desc: 'Add +1 to your Armor Class while you wear any armor.' },
  { key: 'great-weapon', name: 'Great Weapon Fighting', desc: 'Count any 1 or 2 on a damage die as a 3 when you swing a melee weapon held in two hands.' },
  { key: 'two-weapon', name: 'Two-Weapon Fighting', desc: 'Add your ability modifier to the damage of the extra attack you make with a light weapon.' },
]

export default {
  key: 'ranger',
  name: 'Ranger',
  blurb: 'A wilderness hunter and scout who blends weapon skill with nature magic.',
  subclassWord: 'subclass',
  subclassLevels: [3, 7, 11, 15],
  features: {
    1: [
      ['Spellcasting', 'Prepare and cast Ranger spells using Wisdom. Your slots return after a long rest.'],
      ['Favored Enemy', 'Hunter’s Mark is always prepared, and you can cast it a few times per long rest without spending a slot.'],
      ['Weapon Mastery', 'Use the mastery properties of two kinds of weapons you are proficient with. You can change them after a long rest.'],
    ],
    2: [
      ['Deft Explorer', 'Gain Expertise in one skill you are proficient in, and learn two more languages.'],
      ['Fighting Style', 'Choose a Fighting Style feat, or take Druidic Warrior to learn two Druid cantrips instead.'],
    ],
    4: [ASI],
    5: [['Extra Attack', 'Attack twice instead of once whenever you take the Attack action on your turn.']],
    6: [['Roving', 'Your speed rises by 10 feet when you are not in heavy armor, and you can climb and swim at your full speed.']],
    8: [ASI],
    9: [['Expertise', 'Gain Expertise in two more skills you are proficient in.']],
    10: [['Tireless', 'Give yourself temporary hit points with a Magic action a few times per long rest. A short rest also eases one level of exhaustion.']],
    12: [ASI],
    13: [['Relentless Hunter', 'Taking damage can no longer break your concentration on Hunter’s Mark.']],
    14: [['Nature’s Veil', 'Turn invisible with a bonus action until the end of your next turn, a few times per long rest.']],
    16: [ASI],
    17: [['Precise Hunter', 'You have advantage on attack rolls against the creature marked by your Hunter’s Mark.']],
    18: [['Feral Senses', 'Gain blindsight out to 30 feet, so you can sense what you cannot see.']],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Foe Slayer', 'Your Hunter’s Mark deals a d10 of extra damage instead of a d6.']],
  },
  tracks: [
    { label: 'Free Hunter’s Mark casts', values: [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6] },
    { label: 'Prepared spells', values: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15] },
    { label: 'Spell slots', values: ['2', '2', '3', '3', '4/2', '4/2', '4/3', '4/3', '4/3/2', '4/3/2', '4/3/3', '4/3/3', '4/3/3/1', '4/3/3/1', '4/3/3/2', '4/3/3/2', '4/3/3/3/1', '4/3/3/3/1', '4/3/3/3/2', '4/3/3/3/2'] },
  ],
  picks: [
    { id: 'style', level: 2, title: 'Fighting style', count: 1, intro: 'Choose the Fighting Style feat that suits how your ranger fights.', options: STYLES },
  ],
  subclasses: {
    'beast-master': {
      name: 'Beast Master',
      blurb: 'A ranger who fights side by side with a loyal primal beast.',
      features: {
        3: [['Primal Companion', 'Summon a beast of the land, sea, or sky that acts on your turn. Command it with a bonus action or by giving up one of your attacks.']],
        7: [['Exceptional Training', 'When you command your beast with a bonus action it can also Dash, Disengage, Dodge, or Help, and its attacks can deal force damage.']],
        11: [['Bestial Fury', 'Your beast can strike twice when you command it to attack, and it hits harder against the target of your Hunter’s Mark.']],
        15: [['Share Spells', 'When you cast a spell on yourself, it can also affect your beast if it is within 30 feet.']],
      },
    },
    'fey-wanderer': {
      name: 'Fey Wanderer',
      blurb: 'A ranger touched by the Feywild, as charming in talk as unsettling in a fight.',
      features: {
        3: [
          ['Dreadful Strikes', 'Once per turn, a weapon hit deals extra psychic damage. The extra damage grows at level 11.'],
          ['Otherworldly Glamour', 'Add your Wisdom modifier to Charisma checks, and gain proficiency in Deception, Performance, or Persuasion.'],
          spells('Fey Wanderer'),
        ],
        7: [['Beguiling Twist', 'You have advantage on saves against being charmed or frightened, and can use your reaction to turn such an effect onto another creature.']],
        11: [['Fey Reinforcements', 'Summon Fey is always prepared. Cast it once per long rest without a slot, or as a short version that needs no concentration.']],
        15: [['Misty Wanderer', 'Cast Misty Step a few times per long rest without a slot, and bring a willing creature next to you along.']],
      },
    },
    'gloom-stalker': {
      name: 'Gloom Stalker',
      blurb: 'An ambusher at home in the darkest places, striking first from the shadows.',
      features: {
        3: [
          ['Dread Ambusher', 'Add your Wisdom modifier to initiative, move faster on your first turn, and a few times per long rest add psychic damage to a weapon hit.'],
          ['Umbral Sight', 'Gain or extend darkvision, and stay unseen in darkness by creatures that rely on darkvision to see you.'],
          spells('Gloom Stalker'),
        ],
        7: [['Iron Mind', 'Gain proficiency in Wisdom saving throws, or in Intelligence or Charisma saves if you already have it.']],
        11: [['Stalker’s Flurry', 'Your Dread Ambusher psychic strike deals more damage, and it lets you also attack another nearby creature or frighten those around the target.']],
        15: [['Shadowy Dodge', 'Use your reaction to give an attack against you disadvantage, then teleport up to 30 feet whether it hits or misses.']],
      },
    },
    hunter: {
      name: 'Hunter',
      blurb: 'A stalker of dangerous prey who protects nature and people from what would destroy them.',
      features: {
        3: [
          ['Hunter’s Lore', 'While a creature is marked by your Hunter’s Mark, you know its immunities, resistances, and vulnerabilities.'],
          ['Hunter’s Prey', 'Choose Colossus Slayer for extra damage against wounded foes, or Horde Breaker for an extra attack on a second nearby creature. Swap after a rest.'],
        ],
        7: [['Defensive Tactics', 'Choose Escape the Horde to hamper opportunity attacks against you, or Multiattack Defense to hamper a foe’s later attacks after it hits you. Swap after a rest.']],
        11: [['Superior Hunter’s Prey', 'Once per turn when you damage your marked creature, deal the Hunter’s Mark extra damage to a second creature within 30 feet of it.']],
        15: [['Superior Hunter’s Defense', 'Use your reaction when you take damage to resist that damage type until the end of the turn.']],
      },
    },
  },
}

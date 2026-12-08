// Sorcerer, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const METAMAGIC = [
  { key: 'careful', name: 'Careful Spell', desc: 'Costs 1 point. Shield a few creatures from your own area spell: they pass its saving throw automatically.' },
  { key: 'distant', name: 'Distant Spell', desc: 'Costs 1 point. Double a spell’s range, or cast a touch spell from 30 feet away.' },
  { key: 'empowered', name: 'Empowered Spell', desc: 'Costs 1 point. Reroll some of a spell’s damage dice. Works alongside another Metamagic option.' },
  { key: 'extended', name: 'Extended Spell', desc: 'Costs 1 point. Double a spell’s duration, up to 24 hours, and hold concentration on it more easily.' },
  { key: 'heightened', name: 'Heightened Spell', desc: 'Costs 2 points. Give one target disadvantage on its saving throws against the spell.' },
  { key: 'quickened', name: 'Quickened Spell', desc: 'Costs 2 points. Cast an action spell as a bonus action. You can’t cast another spell with a slot that turn.' },
  { key: 'seeking', name: 'Seeking Spell', desc: 'Costs 1 point. Reroll a spell attack that missed. Works alongside another Metamagic option.' },
  { key: 'subtle', name: 'Subtle Spell', desc: 'Costs 1 point. Cast without words, gestures, or cheap materials, so the casting is very hard to notice.' },
  { key: 'transmuted', name: 'Transmuted Spell', desc: 'Costs 1 point. Swap a spell’s damage between acid, cold, fire, lightning, poison, and thunder.' },
  { key: 'twinned', name: 'Twinned Spell', desc: 'Costs 1 point. A spell that adds a target when cast with a higher slot counts as one tier higher, so it reaches one more creature.' },
]
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']
const moreMetamagic = ['Metamagic', 'Choose two more Metamagic options.']
const spells = (name) => [`${name} Spells`, 'Certain spells are always prepared. The list grows at Sorcerer levels 5, 7, and 9.']

export default {
  key: 'sorcerer',
  name: 'Sorcerer',
  blurb: 'A spellcaster born with magic inside them, who bends and reshapes spells as they cast.',
  subclassWord: 'subclass',
  subclassLevels: [3, 6, 14, 18],
  features: {
    1: [
      ['Spellcasting', 'Cast Sorcerer spells using Charisma. Your spell slots return after a long rest.'],
      ['Innate Sorcery', 'Twice per long rest, use a bonus action to surge with magic for a minute: your spells are harder to resist and your spell attacks have advantage.'],
    ],
    2: [
      ['Font of Magic', 'Gain Sorcery Points that return after a long rest. Turn spell slots into points, or points into new slots.'],
      ['Metamagic', 'Choose two Metamagic options. Spend Sorcery Points to alter a spell as you cast it.'],
    ],
    4: [ASI],
    5: [['Sorcerous Restoration', 'Once per long rest, finish a short rest and regain Sorcery Points up to half your Sorcerer level.']],
    7: [['Sorcery Incarnate', 'Spend 2 Sorcery Points to use Innate Sorcery when its uses are gone. While it is active, put two Metamagic options on one spell.']],
    8: [ASI],
    10: [moreMetamagic],
    12: [ASI],
    16: [ASI],
    17: [moreMetamagic],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Arcane Apotheosis', 'While Innate Sorcery is active, use one Metamagic option each turn without paying Sorcery Points.']],
  },
  tracks: [
    { label: 'Sorcery points', values: [null, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
    { label: 'Cantrips', values: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6] },
    { label: 'Prepared spells', values: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22] },
    { label: 'Spell slots', values: [
      '2', '3', '4/2', '4/3', '4/3/2', '4/3/3', '4/3/3/1', '4/3/3/2', '4/3/3/3/1', '4/3/3/3/2',
      '4/3/3/3/2/1', '4/3/3/3/2/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1/1', '4/3/3/3/2/1/1/1',
      '4/3/3/3/2/1/1/1/1', '4/3/3/3/3/1/1/1/1', '4/3/3/3/3/2/1/1/1', '4/3/3/3/3/2/2/1/1',
    ] },
  ],
  picks: [
    { id: 'metamagic', level: 2, title: 'Two Metamagic options', count: 2,
      intro: 'Choose two ways to alter your spells. Each use costs Sorcery Points, and you can swap one option whenever you gain a Sorcerer level.', options: METAMAGIC },
  ],
  subclasses: {
    aberrant: {
      name: 'Aberrant Sorcery',
      blurb: 'Magic from an alien influence on your mind, granting telepathy and psionic power.',
      aliases: ['Aberrant Mind'],
      features: {
        3: [
          spells('Psionic'),
          ['Telepathic Speech', 'Use a bonus action to link minds with a creature you can see, then speak telepathically with it over long distances.'],
        ],
        6: [
          ['Psionic Sorcery', 'Cast your Psionic Spells with Sorcery Points instead of slots. Cast that way, they need no words or gestures.'],
          ['Psychic Defenses', 'Resist psychic damage and have advantage on saving throws against being charmed or frightened.'],
        ],
        14: [['Revelation in Flesh', 'Spend Sorcery Points to reshape your body for 10 minutes: fly, swim and breathe water, see invisible things, or squeeze through tiny gaps.']],
        18: [['Warping Implosion', 'Teleport up to 120 feet. Creatures near the spot you left are dragged toward it and take force damage if they fail a save.']],
      },
    },
    clockwork: {
      name: 'Clockwork Sorcery',
      blurb: 'Magic drawn from a plane of perfect order, used to cancel luck and shield allies.',
      aliases: ['Clockwork Soul'],
      features: {
        3: [
          spells('Clockwork'),
          ['Restore Balance', 'Use your reaction to cancel advantage or disadvantage on a roll made by a creature within 60 feet.'],
        ],
        6: [['Bastion of Law', 'Spend 1 to 5 Sorcery Points to ward yourself or a creature nearby. The ward’s dice can be spent to reduce damage taken.']],
        14: [['Trance of Order', 'Use a bonus action to enter a minute of perfect order: attacks against you can’t have advantage, and your low d20 rolls count as 10.']],
        18: [['Clockwork Cavalcade', 'Call spirits of order into a 30-foot cube. They heal creatures, repair objects, and end spells of tier 6 or lower.']],
      },
    },
    draconic: {
      name: 'Draconic Sorcery',
      blurb: 'Magic from a dragon’s gift, bringing tough scales, elemental power and, later, wings.',
      aliases: ['Draconic Bloodline'],
      features: {
        3: [
          ['Draconic Resilience', 'Gain 3 extra hit points now and 1 more per Sorcerer level. Without armor, your Armor Class is 10 plus Dexterity and Charisma modifiers.'],
          spells('Draconic'),
        ],
        6: [['Elemental Affinity', 'Choose acid, cold, fire, lightning, or poison. You resist that damage and add your Charisma modifier to one damage roll of spells that deal it.']],
        14: [['Dragon Wings', 'Use a bonus action to grow wings for an hour and fly at 60 feet. Once per long rest, or spend 3 Sorcery Points to use it again.']],
        18: [['Dragon Companion', 'Cast Summon Dragon once per long rest without a slot and with no material component. You may drop its concentration for a one-minute duration.']],
      },
    },
    'wild-magic': {
      name: 'Wild Magic Sorcery',
      blurb: 'Magic from the forces of chaos, which now and then bursts out in random effects.',
      features: {
        3: [
          ['Wild Magic Surge', 'Once per turn after you cast a Sorcerer spell with a slot, roll a d20. On a 20, a random magical effect happens.'],
          ['Tides of Chaos', 'Give yourself advantage on one d20 roll. It returns after a long rest, or when your next slot-cast Sorcerer spell sets off a surge.'],
        ],
        6: [['Bend Luck', 'Use your reaction and 1 Sorcery Point to add or subtract a d4 from another creature’s d20 roll.']],
        14: [['Controlled Chaos', 'Roll twice on the Wild Magic Surge table and choose which result happens.']],
        18: [['Tamed Surge', 'Once per long rest, after casting a Sorcerer spell with a slot, choose a surge effect from the table instead of rolling. The last row is excluded.']],
      },
    },
  },
}

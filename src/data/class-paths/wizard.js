// Wizard, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']
const savant = (school) => [`${school} Savant`, `Add two ${school} spells of tier 2 or lower to your spellbook for free, and one more each time you gain a new tier of spell slots.`]

export default {
  key: 'wizard',
  name: 'Wizard',
  blurb: 'A scholar of magic who learns spells by study and keeps them in a spellbook.',
  subclassWord: 'subclass',
  subclassLevels: [3, 6, 10, 14],
  features: {
    1: [
      ['Spellcasting', 'Cast Wizard spells using Intelligence. Your spellbook gains two spells per level, and you choose which to prepare after each long rest.'],
      ['Ritual Adept', 'Cast any ritual spell in your spellbook as a ritual, reading from the book, even if you have not prepared it.'],
      ['Arcane Recovery', 'Once per long rest, finish a short rest and recover spell slots with combined tiers up to half your Wizard level, rounded up.'],
    ],
    2: [['Scholar', 'Gain Expertise in one skill you are proficient in: Arcana, History, Investigation, Medicine, Nature, or Religion.']],
    4: [ASI],
    5: [['Memorize Spell', 'After a short rest, swap one prepared spell for another from your spellbook.']],
    8: [ASI],
    12: [ASI],
    16: [ASI],
    18: [['Spell Mastery', 'Choose a tier-1 and a tier-2 spell from your spellbook with a casting time of an action. They are always prepared and cast at their lowest tier without a slot.']],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Signature Spells', 'Choose two tier-3 spells from your spellbook. They are always prepared, and you can cast each once per short or long rest without a slot.']],
  },
  tracks: [
    { label: 'Cantrips', values: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5] },
    { label: 'Prepared spells', values: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25] },
    { label: 'Spell slots', values: [
      '2', '3', '4/2', '4/3', '4/3/2', '4/3/3', '4/3/3/1', '4/3/3/2', '4/3/3/3/1', '4/3/3/3/2',
      '4/3/3/3/2/1', '4/3/3/3/2/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1/1', '4/3/3/3/2/1/1/1',
      '4/3/3/3/2/1/1/1/1', '4/3/3/3/3/1/1/1/1', '4/3/3/3/3/2/1/1/1', '4/3/3/3/3/2/2/1/1',
    ] },
  ],
  subclasses: {
    abjurer: {
      name: 'Abjurer',
      blurb: 'A specialist in protective magic who wards allies and shuts down enemy spells.',
      aliases: ['School of Abjuration', 'abjuration'],
      features: {
        3: [
          savant('Abjuration'),
          ['Arcane Ward', 'When you cast an Abjuration spell with a slot, raise a magical ward that takes damage in your place. Later Abjuration spells or a spent slot refill it.'],
        ],
        6: [['Projected Ward', 'Use your reaction to have your Arcane Ward take the damage aimed at a creature within 30 feet.']],
        10: [['Spell Breaker', 'Counterspell and Dispel Magic are always prepared. Cast Dispel Magic as a bonus action, and keep the slot if either spell fails to stop a spell.']],
        14: [['Spell Resistance', 'Have advantage on saving throws against spells and resist the damage spells deal.']],
      },
    },
    diviner: {
      name: 'Diviner',
      blurb: 'A specialist in foresight who glimpses the future and swaps dice rolls for ones already seen.',
      aliases: ['School of Divination', 'divination'],
      features: {
        3: [
          savant('Divination'),
          ['Portent', 'After each long rest, roll two d20s and keep the numbers. Once per turn, replace a d20 roll by you or a creature you can see with one of them.'],
        ],
        6: [['Expert Divination', 'When you cast a Divination spell with a slot of tier 2 or higher, regain a spent slot of a lower tier, up to tier 5.']],
        10: [['The Third Eye', 'Use a bonus action to gain one benefit until your next rest: 120-foot darkvision, reading any language, or casting See Invisibility without a slot.']],
        14: [['Greater Portent', 'Roll three d20s for Portent instead of two.']],
      },
    },
    evoker: {
      name: 'Evoker',
      blurb: 'A specialist in destructive elemental magic who blasts foes while keeping allies safe.',
      aliases: ['School of Evocation', 'evocation'],
      features: {
        3: [
          savant('Evocation'),
          ['Potent Cantrip', 'Your damaging cantrips still deal half damage when the attack misses or the target passes its saving throw.'],
        ],
        6: [['Sculpt Spells', 'When you cast an Evocation spell, pick a few creatures you can see. They pass its saving throw automatically and take no damage on a pass.']],
        10: [['Empowered Evocation', 'Add your Intelligence modifier to one damage roll of any Wizard Evocation spell you cast.']],
        14: [['Overchannel', 'Deal maximum damage with a Wizard spell cast with a slot of tier 1 to 5. The first use is free; each further use before a long rest hurts you.']],
      },
    },
    illusionist: {
      name: 'Illusionist',
      blurb: 'A specialist in trickery whose illusions fool the senses and can even turn briefly real.',
      aliases: ['School of Illusion', 'illusion'],
      features: {
        3: [
          savant('Illusion'),
          ['Improved Illusions', 'Cast Illusion spells without words and from 60 feet farther. You know Minor Illusion, cast it as a bonus action, and make its sound and image together.'],
        ],
        6: [['Phantasmal Creatures', 'Summon Beast and Summon Fey are always prepared. Cast each as an illusion once per long rest without a slot; that creature has half its hit points.']],
        10: [['Illusory Self', 'When an attack hits you, use your reaction to make it miss with an illusory double. It returns after a rest or by spending a slot of tier 2 or higher.']],
        14: [['Illusory Reality', 'Use a bonus action to make one lifeless, nonmagical object in your illusion real for a minute. It can’t deal damage or impose conditions.']],
      },
    },
  },
}

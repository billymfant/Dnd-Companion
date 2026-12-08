// Bard, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']

export default {
  key: 'bard',
  name: 'Bard',
  blurb: 'A performer whose words, music and magic inspire allies and unsettle foes.',
  subclassWord: 'college',
  subclassLevels: [3, 6, 14],
  features: {
    1: [
      ['Bardic Inspiration', 'Use a bonus action to give a creature within 60 feet a die it can add to one failed d20 roll in the next hour. Uses equal your Charisma modifier per long rest.'],
      ['Spellcasting', 'Cast Bard spells using Charisma, with a musical instrument as your focus. You can swap one prepared spell each time you gain a Bard level.'],
    ],
    2: [
      ['Expertise', 'Choose two skills you are proficient in. Your proficiency bonus is doubled for them.'],
      ['Jack of All Trades', 'Add half your proficiency bonus, rounded down, to ability checks with skills you are not proficient in.'],
    ],
    4: [ASI],
    5: [['Font of Inspiration', 'Bardic Inspiration now returns after a short rest as well as a long one. You can also spend a spell slot to get one use back.']],
    7: [['Countercharm', 'When you or a creature within 30 feet fails a save against being charmed or frightened, use your reaction to let it reroll with advantage.']],
    8: [ASI],
    9: [['Expertise', 'Choose two more skills you are proficient in to gain Expertise.']],
    10: [['Magical Secrets', 'Whenever your prepared spells increase, or you swap one, you can now choose from the Cleric, Druid and Wizard spell lists as well as the Bard list.']],
    12: [ASI],
    16: [ASI],
    18: [['Superior Inspiration', 'When you roll initiative with fewer than two uses of Bardic Inspiration left, you regain uses until you have two.']],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Words of Creation', 'Power Word Heal and Power Word Kill are always prepared, and each can affect a second creature within 10 feet of the first.']],
  },
  tracks: [
    { label: 'Bardic die', values: ['d6', 'd6', 'd6', 'd6', 'd8', 'd8', 'd8', 'd8', 'd8', 'd10', 'd10', 'd10', 'd10', 'd10', 'd12', 'd12', 'd12', 'd12', 'd12', 'd12'] },
    { label: 'Cantrips', values: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] },
    { label: 'Prepared spells', values: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22] },
    { label: 'Spell slots', values: [
      '2', '3', '4/2', '4/3', '4/3/2', '4/3/3', '4/3/3/1', '4/3/3/2', '4/3/3/3/1', '4/3/3/3/2',
      '4/3/3/3/2/1', '4/3/3/3/2/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1/1', '4/3/3/3/2/1/1/1',
      '4/3/3/3/2/1/1/1/1', '4/3/3/3/3/1/1/1/1', '4/3/3/3/3/2/1/1/1', '4/3/3/3/3/2/2/1/1',
    ] },
  ],
  subclasses: {
    dance: {
      name: 'College of Dance',
      blurb: 'A bard who fights and inspires through movement, unarmored and quick on their feet.',
      features: {
        3: [['Dazzling Footwork', 'Without armor or a shield: Armor Class is 10 plus Dexterity and Charisma, dancing checks have advantage, and unarmed strikes use Dexterity and your Bardic die. Spending Inspiration adds a free strike.']],
        6: [
          ['Inspiring Movement', 'When an enemy ends its turn within 5 feet, spend your reaction and a Bardic Inspiration so you and an ally within 30 feet can each move half speed safely.'],
          ['Tandem Footwork', 'When you roll initiative, spend a Bardic Inspiration to add the die roll to your initiative and that of allies within 30 feet.'],
        ],
        14: [['Leading Evasion', 'When a Dexterity save would halve damage, you take none on a success and half on a failure. Creatures within 5 feet making the same save share this.']],
      },
    },
    glamour: {
      name: 'College of Glamour',
      blurb: 'A bard touched by the Feywild, who charms, awes and commands with otherworldly beauty.',
      features: {
        3: [
          ['Beguiling Magic', 'Charm Person and Mirror Image are always prepared. After you cast an enchantment or illusion spell with a slot, you can try to charm or frighten a creature within 60 feet.'],
          ['Mantle of Inspiration', 'Use a bonus action and a Bardic Inspiration to give several creatures within 60 feet temporary hit points and a chance to move at once without provoking attacks.'],
        ],
        6: [['Mantle of Majesty', 'Command is always prepared. Use a bonus action to take on a fey look for a minute and cast Command each turn as a bonus action without a slot.']],
        14: [['Unbreakable Majesty', 'Use a bonus action to become majestic for a minute. The first time each turn a creature attacks you, it must pass a Charisma save or miss.']],
      },
    },
    lore: {
      name: 'College of Lore',
      blurb: 'A bard who collects knowledge and spells from everywhere and uses sharp wit as a weapon.',
      features: {
        3: [
          ['Bonus Proficiencies', 'Gain proficiency in three skills of your choice.'],
          ['Cutting Words', 'Use your reaction and a Bardic Inspiration to subtract the die from a damage roll, or a successful ability check or attack roll, by a creature within 60 feet.'],
        ],
        6: [['Magical Discoveries', 'Learn two spells from the Cleric, Druid or Wizard lists. They are always prepared, and you can swap one when you gain a Bard level.']],
        14: [['Peerless Skill', 'When you fail an ability check or attack roll, spend a Bardic Inspiration to add the die. If you still fail, the use is not spent.']],
      },
    },
    valor: {
      name: 'College of Valor',
      blurb: 'A bard trained for the front line, mixing weapons, armor and spells.',
      features: {
        3: [
          ['Combat Inspiration', 'A creature holding your Bardic Inspiration die can instead add it to a weapon damage roll, or use its reaction to add it to its Armor Class against one attack.'],
          ['Martial Training', 'Gain proficiency with martial weapons and training with medium armor and shields. A simple or martial weapon can be your spellcasting focus.'],
        ],
        6: [['Extra Attack', 'Attack twice whenever you take the Attack action. You can replace one of those attacks with a cantrip that takes an action to cast.']],
        14: [['Battle Magic', 'After you cast a spell that takes an action, you can make one weapon attack as a bonus action.']],
      },
    },
  },
}

// Paladin, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']
const spells = (name) => [`${name} Spells`, 'Certain spells are always prepared. The list grows at Paladin levels 5, 9, 13, and 17.']
const STYLES = [
  { key: 'archery', name: 'Archery', desc: 'Add +2 to attack rolls you make with ranged weapons.' },
  { key: 'defense', name: 'Defense', desc: 'Add +1 to your Armor Class while you wear any armor.' },
  { key: 'great-weapon', name: 'Great Weapon Fighting', desc: 'Count any 1 or 2 on a damage die as a 3 when you swing a melee weapon held in two hands.' },
  { key: 'two-weapon', name: 'Two-Weapon Fighting', desc: 'Add your ability modifier to the damage of the extra attack you make with a light weapon.' },
]

export default {
  key: 'paladin',
  name: 'Paladin',
  blurb: 'An armored champion bound by a sacred oath, mixing weapon skill with healing and divine magic.',
  subclassWord: 'oath',
  subclassLevels: [3, 7, 15, 20],
  features: {
    1: [
      ['Lay On Hands', 'Heal by touch as a bonus action from a pool of five hit points per Paladin level, refilled on a long rest. Spend 5 points to cure poisoning instead.'],
      ['Spellcasting', 'Prepare and cast Paladin spells using Charisma. Your slots return after a long rest.'],
      ['Weapon Mastery', 'Use the mastery properties of two kinds of weapons you are proficient with. You can change them after a long rest.'],
    ],
    2: [
      ['Fighting Style', 'Choose a Fighting Style feat, or take Blessed Warrior to learn two Cleric cantrips instead.'],
      ['Paladin’s Smite', 'Divine Smite is always prepared, and you can cast it once per long rest without spending a slot.'],
    ],
    3: [['Channel Divinity', 'Spend a use to create a divine effect. You start with Divine Sense, which reveals nearby celestials, fiends, and undead. One use returns on a short rest.']],
    4: [ASI],
    5: [
      ['Extra Attack', 'Attack twice instead of once whenever you take the Attack action on your turn.'],
      ['Faithful Steed', 'Find Steed is always prepared, and you can cast it once per long rest without spending a slot.'],
    ],
    6: [['Aura of Protection', 'You and allies within 10 feet add your Charisma modifier to saving throws while you are not incapacitated.']],
    8: [ASI],
    9: [['Abjure Foes', 'Spend a Channel Divinity use to frighten several foes within 60 feet that fail a Wisdom save, limiting what they can do on their turns.']],
    10: [['Aura of Courage', 'You and allies inside your Aura of Protection cannot be frightened.']],
    11: [['Radiant Strikes', 'Your hits with melee weapons and unarmed strikes deal an extra 1d8 radiant damage.']],
    12: [ASI],
    14: [['Restoring Touch', 'Lay On Hands can also end conditions such as blinded, charmed, frightened, paralyzed, or stunned, for 5 points from the pool each.']],
    16: [ASI],
    18: [['Aura Expansion', 'Your Aura of Protection now reaches 30 feet.']],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
  },
  tracks: [
    { label: 'Channel Divinity uses', values: [null, null, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] },
    { label: 'Prepared spells', values: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15] },
    { label: 'Spell slots', values: ['2', '2', '3', '3', '4/2', '4/2', '4/3', '4/3', '4/3/2', '4/3/2', '4/3/3', '4/3/3', '4/3/3/1', '4/3/3/1', '4/3/3/2', '4/3/3/2', '4/3/3/3/1', '4/3/3/3/1', '4/3/3/3/2', '4/3/3/3/2'] },
  ],
  picks: [
    { id: 'style', level: 2, title: 'Fighting style', count: 1, intro: 'Choose the Fighting Style feat that suits how your paladin fights.', options: STYLES },
  ],
  subclasses: {
    devotion: {
      name: 'Oath of Devotion',
      blurb: 'The knight in shining armor, sworn to honesty, justice, and the protection of the weak.',
      features: {
        3: [
          ['Sacred Weapon', 'Spend a Channel Divinity use when you attack to make a melee weapon glow for 10 minutes, adding your Charisma modifier to its attack rolls.'],
          spells('Oath of Devotion'),
        ],
        7: [['Aura of Devotion', 'You and allies inside your Aura of Protection cannot be charmed.']],
        15: [['Smite of Protection', 'When you cast Divine Smite, you and allies in your aura gain half cover until your next turn starts.']],
        20: [['Holy Nimbus', 'Fill your aura with sunlight for 10 minutes. Enemies that start their turn in it take radiant damage, and you save better against fiends and undead.']],
      },
    },
    glory: {
      name: 'Oath of Glory',
      blurb: 'A hero destined for legend, who drives the whole party toward great athletic deeds.',
      features: {
        3: [
          ['Inspiring Smite', 'After you cast Divine Smite, spend a Channel Divinity use to share out temporary hit points among creatures near you.'],
          ['Peerless Athlete', 'Spend a Channel Divinity use to gain advantage on Athletics and Acrobatics checks and to jump farther for 1 hour.'],
          spells('Oath of Glory'),
        ],
        7: [['Aura of Alacrity', 'Your speed rises by 10 feet, and allies who start their turn in or enter your Aura of Protection also gain 10 feet of speed for a short time.']],
        15: [['Glorious Defense', 'Use your reaction to add your Charisma modifier to the Armor Class of someone near you who is hit. If the attack then misses, you can strike back.']],
        20: [['Living Legend', 'For 10 minutes you gain advantage on Charisma checks, can turn one miss per turn into a hit, and can reroll failed saves with your reaction.']],
      },
    },
    ancients: {
      name: 'Oath of the Ancients',
      blurb: 'A guardian of light, life, and the natural world who stands against the darkness.',
      features: {
        3: [
          ['Nature’s Wrath', 'Spend a Channel Divinity use to call up spectral vines that restrain nearby foes of your choice that fail a Strength save.'],
          spells('Oath of the Ancients'),
        ],
        7: [['Aura of Warding', 'You and allies inside your Aura of Protection resist necrotic, psychic, and radiant damage.']],
        15: [['Undying Sentinel', 'Once per long rest, when you would drop to 0 hit points you stay at 1 and regain some hit points. Magic can no longer age you.']],
        20: [['Elder Champion', 'For 1 minute you regain hit points every turn, cast Paladin spells as a bonus action, and make nearby foes worse at resisting your magic.']],
      },
    },
    vengeance: {
      name: 'Oath of Vengeance',
      blurb: 'A relentless avenger who hunts down those who have done grievous wrong.',
      features: {
        3: [
          ['Vow of Enmity', 'Spend a Channel Divinity use when you attack to mark a foe within 30 feet. You have advantage on attack rolls against it for 1 minute.'],
          spells('Oath of Vengeance'),
        ],
        7: [['Relentless Avenger', 'When you hit with an opportunity attack, the target stops moving and you can then move up to half your speed without provoking attacks.']],
        15: [['Soul of Vengeance', 'When the target of your Vow of Enmity makes an attack, use your reaction to make a melee attack against it.']],
        20: [['Avenging Angel', 'Sprout wings to fly for 10 minutes, and frighten enemies in your aura that fail a Wisdom save. Attacks against frightened foes have advantage.']],
      },
    },
  },
}

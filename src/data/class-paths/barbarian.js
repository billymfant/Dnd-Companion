// Barbarian, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']

export default {
  key: 'barbarian',
  name: 'Barbarian',
  blurb: 'A fierce warrior who enters a Rage to hit harder and shrug off wounds.',
  subclassWord: 'path',
  subclassLevels: [3, 6, 10, 14],
  features: {
    1: [
      ['Rage', 'Use a bonus action to rage: you resist bludgeoning, piercing and slashing damage and hit harder with Strength, but cannot cast spells. Not in heavy armor.'],
      ['Unarmored Defense', 'Without armor, your Armor Class is 10 plus your Dexterity and Constitution modifiers. A shield still works.'],
      ['Weapon Mastery', 'Use the mastery properties of two kinds of simple or martial melee weapons. You can swap one choice after a long rest.'],
    ],
    2: [
      ['Danger Sense', 'Roll Dexterity saving throws with advantage unless you are incapacitated.'],
      ['Reckless Attack', 'On your first attack of a turn, choose advantage on your Strength attacks until your next turn. Attacks against you get advantage too.'],
    ],
    3: [['Primal Knowledge', 'Learn one more Barbarian skill. While raging, you can use Strength for Acrobatics, Intimidation, Perception, Stealth and Survival checks.']],
    4: [ASI],
    5: [
      ['Extra Attack', 'Attack twice, instead of once, whenever you take the Attack action on your turn.'],
      ['Fast Movement', 'Your speed goes up by 10 feet while you are not wearing heavy armor.'],
    ],
    7: [
      ['Feral Instinct', 'Roll initiative with advantage.'],
      ['Instinctive Pounce', 'Move up to half your speed as part of the bonus action that starts your Rage.'],
    ],
    8: [ASI],
    9: [['Brutal Strike', 'When you attack recklessly, give up advantage on one attack. If it hits, it deals an extra 1d10 damage and either pushes the target or slows it.']],
    11: [['Relentless Rage', 'If you drop to 0 hit points while raging, a Constitution save keeps you up with hit points equal to twice your level. It gets harder each time until you rest.']],
    12: [ASI],
    13: [['Improved Brutal Strike', 'Two new Brutal Strike effects: one hampers the target’s next saving throw, the other helps an ally’s next attack against it.']],
    15: [['Persistent Rage', 'Once per long rest, regain all Rages when you roll initiative. Your Rage now lasts 10 minutes without needing to be kept going.']],
    16: [ASI],
    17: [['Improved Brutal Strike', 'Brutal Strike’s extra damage rises to 2d10, and you can apply two different effects with it.']],
    18: [['Indomitable Might', 'If a Strength check or Strength saving throw totals less than your Strength score, use the score instead.']],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Primal Champion', 'Your Strength and Constitution scores each rise by 4, up to a maximum of 25.']],
  },
  tracks: [
    { label: 'Rages', values: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6] },
    { label: 'Rage damage', values: ['+2', '+2', '+2', '+2', '+2', '+2', '+2', '+2', '+3', '+3', '+3', '+3', '+3', '+3', '+3', '+4', '+4', '+4', '+4', '+4'] },
    { label: 'Weapon masteries', values: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] },
  ],
  subclasses: {
    berserker: {
      name: 'Path of the Berserker',
      blurb: 'A barbarian who pours Rage into pure, unstoppable violence.',
      features: {
        3: [['Frenzy', 'When you attack recklessly while raging, the first target you hit each turn takes extra damage: one d6 per point of your Rage damage bonus.']],
        6: [['Mindless Rage', 'While raging you cannot be charmed or frightened, and starting a Rage ends those conditions on you.']],
        10: [['Retaliation', 'When a creature within 5 feet damages you, use your reaction to make one melee attack against it.']],
        14: [['Intimidating Presence', 'Use a bonus action to frighten chosen creatures within 30 feet for up to a minute if they fail a Wisdom save. Once per long rest, or spend a Rage to use it again.']],
      },
    },
    'wild-heart': {
      name: 'Path of the Wild Heart',
      blurb: 'A barbarian kin to the beasts, who borrows animal gifts when raging.',
      features: {
        3: [
          ['Animal Speaker', 'Cast Beast Sense and Speak with Animals as rituals, using Wisdom.'],
          ['Rage of the Wilds', 'Each time you rage, choose Bear for more damage resistances, Eagle for quick dashes and disengages, or Wolf to help allies hit foes near you.'],
        ],
        6: [['Aspect of the Wilds', 'Choose Owl for darkvision, Panther for a climbing speed, or Salmon for a swimming speed. You can change the choice after a long rest.']],
        10: [['Nature Speaker', 'Cast Commune with Nature as a ritual, using Wisdom.']],
        14: [['Power of the Wilds', 'Each time you rage, choose Falcon to fly without armor, Lion to make foes near you worse at attacking others, or Ram to knock down targets you hit.']],
      },
    },
    'world-tree': {
      name: 'Path of the World Tree',
      blurb: 'A barbarian whose Rage taps the great tree that links the planes, to protect allies and move the fight.',
      features: {
        3: [['Vitality of the Tree', 'Gain temporary hit points equal to your level when you rage. Each turn while raging, give temporary hit points to another creature within 10 feet.']],
        6: [['Branches of the Tree', 'While raging, use your reaction when a creature within 30 feet starts its turn: on a failed Strength save it is pulled next to you, and you can stop it moving.']],
        10: [['Battering Roots', 'On your turn, heavy and versatile melee weapons reach 10 feet farther. A hit with one can also push or topple, on top of its usual mastery.']],
        14: [['Travel along the Tree', 'Teleport up to 60 feet when you rage and as a bonus action while raging. Once per Rage, go up to 150 feet and bring up to six willing creatures.']],
      },
    },
    zealot: {
      name: 'Path of the Zealot',
      blurb: 'A barbarian whose Rage is fuelled by a god, striking with divine power and refusing to fall.',
      features: {
        3: [
          ['Divine Fury', 'While raging, the first creature you hit each turn takes extra necrotic or radiant damage: 1d6 plus half your Barbarian level.'],
          ['Warrior of the Gods', 'Gain a pool of four d12s to heal yourself with a bonus action. The pool refills after a long rest and grows at levels 6, 12 and 17.'],
        ],
        6: [['Fanatical Focus', 'Once per Rage, reroll a saving throw you failed and add your Rage damage bonus. You must keep the new roll.']],
        10: [['Zealous Presence', 'Use a bonus action to give up to ten creatures within 60 feet advantage on attacks and saves until your next turn. Once per long rest, or spend a Rage.']],
        14: [['Rage of the Gods', 'Once per long rest when you rage, become a divine warrior for a minute: you fly, resist necrotic, psychic and radiant damage, and can spend a Rage to stop a nearby creature falling to 0.']],
      },
    },
  },
}

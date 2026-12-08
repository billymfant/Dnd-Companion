// Fighter, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']
const STYLES = [
  { key: 'archery', name: 'Archery', desc: 'Add +2 to attack rolls you make with ranged weapons.' },
  { key: 'defense', name: 'Defense', desc: 'Add +1 to your Armor Class while you wear any armor. A safe pick for a first Fighter.' },
  { key: 'great-weapon', name: 'Great Weapon Fighting', desc: 'When you swing a melee weapon held in two hands, treat any 1 or 2 on a damage die as a 3.' },
  { key: 'two-weapon', name: 'Two-Weapon Fighting', desc: 'Add your ability modifier to the damage of the extra attack you make with a light weapon.' },
]

export default {
  key: 'fighter',
  name: 'Fighter',
  blurb: 'A master of weapons and armor who out-fights and outlasts every foe.',
  subclassWord: 'subclass',
  subclassLevels: [3, 7, 10, 15, 18],
  features: {
    1: [
      ['Fighting Style', 'Gain a Fighting Style feat of your choice. You can swap it for another whenever you gain a Fighter level.'],
      ['Second Wind', 'Use a bonus action to regain hit points equal to 1d10 plus your Fighter level. One use returns on a short rest, all on a long rest.'],
      ['Weapon Mastery', 'Use the mastery properties of three kinds of weapons you choose. You can change one choice after a long rest.'],
    ],
    2: [
      ['Action Surge', 'Take one extra action on your turn, though not the Magic action, once per short or long rest.'],
      ['Tactical Mind', 'When you fail an ability check, spend a Second Wind use to add 1d10 to it. You keep the use if the check still fails.'],
    ],
    4: [ASI],
    5: [
      ['Extra Attack', 'Attack twice whenever you take the Attack action on your turn.'],
      ['Tactical Shift', 'When you use Second Wind as a bonus action, also move up to half your speed without provoking opportunity attacks.'],
    ],
    6: [ASI],
    8: [ASI],
    9: [
      ['Indomitable', 'Reroll a saving throw you fail, adding your Fighter level to the new roll, once per long rest.'],
      ['Tactical Master', 'When you attack with a weapon whose mastery you can use, you can swap in the Push, Sap, or Slow property for that attack.'],
    ],
    11: [['Two Extra Attacks', 'Attack three times whenever you take the Attack action on your turn.']],
    12: [ASI],
    13: [
      ['Indomitable', 'You can now use Indomitable twice per long rest.'],
      ['Studied Attacks', 'A miss teaches you something: your next attack against that creature, by the end of your next turn, has advantage.'],
    ],
    14: [ASI],
    16: [ASI],
    17: [
      ['Action Surge', 'You can now use Action Surge twice between rests, but only once on a turn.'],
      ['Indomitable', 'You can now use Indomitable three times per long rest.'],
    ],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Three Extra Attacks', 'Attack four times whenever you take the Attack action on your turn.']],
  },
  tracks: [
    { label: 'Second Wind uses', values: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] },
    { label: 'Weapon masteries', values: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6] },
  ],
  picks: [
    { id: 'style', level: 1, title: 'Fighting style', count: 1, intro: 'Choose the Fighting Style feat that fits how you want to fight.', options: STYLES },
  ],
  subclasses: {
    'battle-master': {
      name: 'Battle Master',
      blurb: 'A tactician who spends Superiority Dice on clever maneuvers that control the fight.',
      features: {
        3: [
          ['Combat Superiority', 'Learn three maneuvers and gain four d8 Superiority Dice to fuel them, regained on a short or long rest. You gain more of both at later levels.'],
          ['Student of War', 'Gain proficiency with one kind of artisan’s tools and one more skill from the Fighter list.'],
        ],
        7: [['Know Your Enemy', 'Use a bonus action to learn a nearby creature’s damage immunities, resistances, and vulnerabilities. Once per long rest, or spend a Superiority Die.']],
        10: [['Improved Combat Superiority', 'Your Superiority Dice become d10s.']],
        15: [['Relentless', 'Once per turn, roll a d8 for a maneuver instead of spending a Superiority Die.']],
        18: [['Ultimate Combat Superiority', 'Your Superiority Dice become d12s.']],
      },
    },
    champion: {
      name: 'Champion',
      blurb: 'A straightforward warrior who wins through raw athleticism and deadly critical hits.',
      features: {
        3: [
          ['Improved Critical', 'Your weapon attacks and unarmed strikes score a critical hit on a roll of 19 or 20.'],
          ['Remarkable Athlete', 'Gain advantage on initiative rolls and Athletics checks, and move half your speed safely right after a critical hit.'],
        ],
        7: [['Additional Fighting Style', 'Gain a second Fighting Style feat of your choice.']],
        10: [['Heroic Warrior', 'In combat, give yourself Heroic Inspiration whenever you start your turn without it.']],
        15: [['Superior Critical', 'Your weapon attacks and unarmed strikes now score a critical hit on a roll of 18, 19, or 20.']],
        18: [['Survivor', 'Gain advantage on death saving throws, and regain some hit points at the start of each turn while you are bloodied but still standing.']],
      },
    },
    'eldritch-knight': {
      name: 'Eldritch Knight',
      blurb: 'A warrior who studies wizardry and weaves spells into weapon attacks.',
      features: {
        3: [
          ['Spellcasting', 'Cast Wizard spells with Intelligence. You start with two cantrips, three prepared spells, and two tier-1 slots, and gain more as you level.'],
          ['War Bond', 'Bond with up to two weapons. A bonded weapon cannot be disarmed from you, and a bonus action calls it to your hand.'],
        ],
        7: [['War Magic', 'When you take the Attack action, replace one of the attacks with a casting of a Wizard cantrip.']],
        10: [['Eldritch Strike', 'A creature you hit with a weapon has disadvantage on its next saving throw against one of your spells before the end of your next turn.']],
        15: [['Arcane Charge', 'When you use Action Surge, you can teleport up to 30 feet to an empty space you can see.']],
        18: [['Improved War Magic', 'When you take the Attack action, replace two of the attacks with a casting of a tier-1 or tier-2 Wizard spell.']],
      },
    },
    'psi-warrior': {
      name: 'Psi Warrior',
      blurb: 'A fighter who channels psionic power to shield allies, hit harder, and move things with the mind.',
      features: {
        3: [['Psionic Power', 'Gain a pool of Psionic Energy Dice to shield a creature from damage, add force damage to a hit, or move things with your mind. The pool grows as you level.']],
        7: [['Telekinetic Adept', 'Fly a short distance with a psionic leap, and let your Psionic Strike knock a target prone or shove it away.']],
        10: [['Guarded Mind', 'Resist psychic damage, and spend a Psionic Energy Die at the start of your turn to stop being charmed or frightened.']],
        15: [['Bulwark of Force', 'Use a bonus action to give yourself and chosen allies half cover for 1 minute. Once per long rest, or spend a Psionic Energy Die.']],
        18: [['Telekinetic Master', 'Cast Telekinesis without a slot and make a bonus-action weapon attack each turn while you hold it. Once per long rest, or spend a Psionic Energy Die.']],
      },
    },
  },
}

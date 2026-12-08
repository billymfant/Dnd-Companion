// Monk, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']

export default {
  key: 'monk',
  name: 'Monk',
  blurb: 'A martial artist who turns inner focus into lightning-fast strikes and uncanny defenses.',
  subclassWord: 'subclass',
  subclassLevels: [3, 6, 11, 17],
  features: {
    1: [
      ['Martial Arts', 'Fight unarmed or with Monk weapons using Dexterity, roll your Martial Arts die for their damage, and make an unarmed strike as a bonus action.'],
      ['Unarmored Defense', 'With no armor or shield, your Armor Class is 10 + your Dexterity modifier + your Wisdom modifier.'],
    ],
    2: [
      ['Monk’s Focus', 'Gain Focus Points that all return on a short or long rest. Spend them on Flurry of Blows, Patient Defense, and Step of the Wind.'],
      ['Unarmored Movement', 'You move faster while you wear no armor and carry no shield. The bonus grows as you level.'],
      ['Uncanny Metabolism', 'Once per long rest when you roll initiative, regain all Focus Points and heal your Monk level plus a roll of your Martial Arts die.'],
    ],
    3: [['Deflect Attacks', 'Use your reaction to reduce a hit’s bludgeoning, piercing, or slashing damage. If it drops to 0, spend a Focus Point to turn the force on another creature.']],
    4: [ASI, ['Slow Fall', 'Use your reaction to cut the damage of a fall by five times your Monk level.']],
    5: [
      ['Extra Attack', 'Attack twice whenever you take the Attack action on your turn.'],
      ['Stunning Strike', 'Once per turn when you hit, spend a Focus Point to try to stun the target until your next turn. If it resists, it is still slowed and easier to hit.'],
    ],
    6: [['Empowered Strikes', 'Your unarmed strikes can deal force damage instead of their normal type.']],
    7: [['Evasion', 'When a Dexterity save would halve damage, take none on a success and half on a failure, unless you are incapacitated.']],
    8: [ASI],
    9: [['Acrobatic Movement', 'With no armor or shield, run up walls and across liquids on your turn without falling while you move.']],
    10: [
      ['Heightened Focus', 'Flurry of Blows makes three strikes, Patient Defense grants temporary hit points, and Step of the Wind can carry a willing ally along.'],
      ['Self-Restoration', 'At the end of each turn, stop being charmed, frightened, or poisoned. Going without food and drink no longer exhausts you.'],
    ],
    12: [ASI],
    13: [['Deflect Energy', 'Deflect Attacks now works against attacks of every damage type.']],
    14: [['Disciplined Survivor', 'Gain proficiency in all saving throws, and spend a Focus Point to reroll a save you fail.']],
    15: [['Perfect Focus', 'When you roll initiative with 3 or fewer Focus Points and do not use Uncanny Metabolism, you go back up to 4.']],
    16: [ASI],
    18: [['Superior Defense', 'At the start of your turn, spend 3 Focus Points to resist all damage except force for 1 minute.']],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Body and Mind', 'Your Dexterity and Wisdom scores each rise by 4, to a maximum of 25.']],
  },
  tracks: [
    { label: 'Martial Arts die', values: ['d6', 'd6', 'd6', 'd6', 'd8', 'd8', 'd8', 'd8', 'd8', 'd8', 'd10', 'd10', 'd10', 'd10', 'd10', 'd10', 'd12', 'd12', 'd12', 'd12'] },
    { label: 'Focus points', values: [null, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
    { label: 'Speed bonus', values: [
      null, '+10 ft', '+10 ft', '+10 ft', '+10 ft', '+15 ft', '+15 ft', '+15 ft', '+15 ft', '+20 ft',
      '+20 ft', '+20 ft', '+20 ft', '+25 ft', '+25 ft', '+25 ft', '+25 ft', '+30 ft', '+30 ft', '+30 ft',
    ] },
  ],
  subclasses: {
    mercy: {
      name: 'Warrior of Mercy',
      blurb: 'A wandering healer whose touch can mend the hurt or bring a swift end.',
      aliases: ['Way of Mercy'],
      features: {
        3: [
          ['Hand of Harm', 'Once per turn when you hit with an unarmed strike, spend a Focus Point to deal extra necrotic damage.'],
          ['Hand of Healing', 'Spend a Focus Point to heal a creature you touch. You can also swap one Flurry of Blows strike for this healing at no extra cost.'],
          ['Implements of Mercy', 'Gain proficiency in Insight, Medicine, and the Herbalism Kit.'],
        ],
        6: [['Physician’s Touch', 'Hand of Harm can also poison its target, and Hand of Healing can also end a condition such as blinded, paralyzed, poisoned, or stunned.']],
        11: [['Flurry of Healing and Harm', 'During Flurry of Blows, heal with any of the strikes and use Hand of Harm on one of them without spending Focus Points, a few times per long rest.']],
        17: [['Hand of Ultimate Mercy', 'Once per long rest, spend 5 Focus Points to touch a creature that died in the last 24 hours and bring it back to life.']],
      },
    },
    shadow: {
      name: 'Warrior of Shadow',
      blurb: 'A stealthy monk who conjures darkness and steps from shadow to shadow.',
      aliases: ['Way of Shadow'],
      features: {
        3: [['Shadow Arts', 'Spend a Focus Point to cast Darkness that you can see through. You also gain darkvision and the Minor Illusion cantrip.']],
        6: [['Shadow Step', 'Use a bonus action to teleport up to 60 feet from one patch of dim light or darkness to another, then gain advantage on your next melee attack.']],
        11: [['Improved Shadow Step', 'Spend a Focus Point so Shadow Step works in any light, and make an unarmed strike right after you teleport.']],
        17: [['Cloak of Shadows', 'In dim light or darkness, spend 3 Focus Points to become invisible for 1 minute, slip through creatures and objects, and use Flurry of Blows for free.']],
      },
    },
    elements: {
      name: 'Warrior of the Elements',
      blurb: 'A monk who wraps their strikes in fire, frost, lightning, and other elemental power.',
      aliases: ['Way of the Four Elements'],
      features: {
        3: [
          ['Elemental Attunement', 'Spend a Focus Point to fill yourself with elemental energy for 10 minutes: your unarmed strikes reach farther, deal elemental damage, and can push or pull.'],
          ['Manipulate Elements', 'You know the Elementalism cantrip.'],
        ],
        6: [['Elemental Burst', 'Spend 2 Focus Points to set off an explosion of elemental energy in a wide area up to 120 feet away.']],
        11: [['Stride of the Elements', 'While Elemental Attunement is active, you gain a fly speed and a swim speed equal to your speed.']],
        17: [['Elemental Epitome', 'While attuned, resist one elemental damage type, hit harder once per turn, and damage creatures you rush past with Step of the Wind.']],
      },
    },
    'open-hand': {
      name: 'Warrior of the Open Hand',
      blurb: 'A master of unarmed combat who pushes, trips, and unbalances every opponent.',
      aliases: ['Way of the Open Hand'],
      features: {
        3: [['Open Hand Technique', 'When a Flurry of Blows strike hits, also stop the target’s opportunity attacks, push it up to 15 feet, or knock it prone.']],
        6: [['Wholeness of Body', 'Use a bonus action to heal yourself by a roll of your Martial Arts die plus your Wisdom modifier, a few times per long rest.']],
        11: [['Fleet Step', 'After you take any other bonus action, you can use Step of the Wind straight away as well.']],
        17: [['Quivering Palm', 'Spend 4 Focus Points on an unarmed hit to plant deadly vibrations in a creature. End them later to deal massive force damage.']],
      },
    },
  },
}

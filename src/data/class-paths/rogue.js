// Rogue, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']

export default {
  key: 'rogue',
  name: 'Rogue',
  blurb: 'A skilled, stealthy expert who wins fights with one precise strike rather than brute force.',
  subclassWord: 'subclass',
  subclassLevels: [3, 9, 13, 17],
  features: {
    1: [
      ['Expertise', 'Gain Expertise in two skills you are proficient in, doubling your proficiency bonus for them.'],
      ['Sneak Attack', 'Once per turn, deal extra damage with a finesse or ranged weapon when you have advantage or an ally stands next to your target.'],
      ['Thieves’ Cant', 'You know the secret code of thieves and one extra language of your choice.'],
      ['Weapon Mastery', 'Use the mastery properties of two kinds of weapons you are proficient with. You can change them after a long rest.'],
    ],
    2: [['Cunning Action', 'Dash, Disengage, or Hide as a bonus action on your turn.']],
    3: [['Steady Aim', 'If you have not moved this turn, use a bonus action to gain advantage on your next attack. Your speed is 0 for the rest of the turn.']],
    4: [ASI],
    5: [
      ['Cunning Strike', 'Give up one Sneak Attack die to poison or trip your target, or to slip away after the attack without provoking opportunity attacks.'],
      ['Uncanny Dodge', 'Use your reaction to halve the damage of an attack that hits you, if you can see the attacker.'],
    ],
    6: [['Expertise', 'Gain Expertise in two more skills you are proficient in.']],
    7: [
      ['Evasion', 'When an effect lets you make a Dexterity save for half damage, take none on a success and half on a failure.'],
      ['Reliable Talent', 'On checks that use a skill or tool you are proficient in, treat any d20 roll of 9 or lower as a 10.'],
    ],
    8: [ASI],
    10: [ASI],
    11: [['Improved Cunning Strike', 'Use up to two Cunning Strike effects on one Sneak Attack, paying the dice for each.']],
    12: [ASI],
    14: [['Devious Strikes', 'Cunning Strike gains three costlier options: daze your target, knock it out, or blind it.']],
    15: [['Slippery Mind', 'Gain proficiency in Wisdom and Charisma saving throws.']],
    16: [ASI],
    18: [['Elusive', 'No attack roll has advantage against you unless you are incapacitated.']],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Stroke of Luck', 'Turn a failed d20 roll into a 20, once per short or long rest.']],
  },
  tracks: [
    { label: 'Sneak Attack', values: ['1d6', '1d6', '2d6', '2d6', '3d6', '3d6', '4d6', '4d6', '5d6', '5d6', '6d6', '6d6', '7d6', '7d6', '8d6', '8d6', '9d6', '9d6', '10d6', '10d6'] },
  ],
  subclasses: {
    'arcane-trickster': {
      name: 'Arcane Trickster',
      blurb: 'A rogue who backs up stealth and guile with wizard spells.',
      features: {
        3: [
          ['Spellcasting', 'Learn cantrips, including Mage Hand, and prepare a few Wizard spells that you cast using Intelligence.'],
          ['Mage Hand Legerdemain', 'Cast Mage Hand as a bonus action, make the hand invisible, and use it to pick locks and pockets from a distance.'],
        ],
        9: [['Magical Ambush', 'If you are invisible when you cast a spell on a creature, such as after hiding, it has disadvantage on saves against that spell this turn.']],
        13: [['Versatile Trickster', 'When you trip a target with Cunning Strike, you can also trip another creature standing next to your Mage Hand.']],
        17: [['Spell Thief', 'Once per long rest, use your reaction to try to cancel a spell cast at you and steal it to cast yourself for a time.']],
      },
    },
    assassin: {
      name: 'Assassin',
      blurb: 'A killer who strikes first and hardest, using disguise and poison to reach the target.',
      features: {
        3: [
          ['Assassinate', 'Gain advantage on initiative and on attacks against creatures that have not yet acted in the first round. Sneak Attack hits in that round deal extra damage.'],
          ['Assassin’s Tools', 'Gain a Disguise Kit and a Poisoner’s Kit, and proficiency with both.'],
        ],
        9: [['Infiltration Expertise', 'Mimic a person’s speech and handwriting after an hour of study, and keep your movement when you use Steady Aim.']],
        13: [['Envenom Weapons', 'The Poison option of Cunning Strike also deals poison damage on a failed save, and that damage ignores resistance.']],
        17: [['Death Strike', 'When you hit with Sneak Attack in the first round of a fight, the target must pass a Constitution save or take double damage.']],
      },
    },
    soulknife: {
      name: 'Soulknife',
      blurb: 'A rogue who strikes with blades of psychic energy formed by the mind.',
      features: {
        3: [
          ['Psionic Power', 'Gain a pool of Psionic Energy dice to rescue failed skill checks and to speak mind to mind with allies.'],
          ['Psychic Blades', 'Form a blade of psychic energy whenever you attack. It can be thrown, leaves no mark, and allows a bonus-action second strike.'],
        ],
        9: [['Soul Blades', 'Spend a Psionic Energy die to add to a blade attack roll that missed, or to throw a blade and teleport to where it lands.']],
        13: [['Psychic Veil', 'Become invisible for up to an hour, once per long rest or by spending a Psionic Energy die.']],
        17: [['Rend Mind', 'When you Sneak Attack with your Psychic Blades, force a Wisdom save or stun the target for up to 1 minute.']],
      },
    },
    thief: {
      name: 'Thief',
      blurb: 'The classic burglar and treasure hunter: quick hands, quick feet, and a knack for magic items.',
      features: {
        3: [
          ['Fast Hands', 'As a bonus action, pick a lock, disarm a trap, pick a pocket, use an object, or activate a magic item.'],
          ['Second-Story Work', 'Climb at your full speed, and use Dexterity instead of Strength to work out how far you jump.'],
        ],
        9: [['Supreme Sneak', 'Gain a Cunning Strike option that lets you attack from hiding without giving yourself away, if you end the turn behind enough cover.']],
        13: [['Use Magic Device', 'Attune to four magic items, sometimes use an item without spending its charges, and cast from any spell scroll.']],
        17: [['Thief’s Reflexes', 'Take two turns in the first round of any combat, the second at your initiative minus 10.']],
      },
    },
  },
}

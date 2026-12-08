// Cleric, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']
const spells = (name) => [`${name} Domain Spells`, 'Certain spells are always prepared. The list grows at Cleric levels 5, 7, and 9.']

export default {
  key: 'cleric',
  name: 'Cleric',
  blurb: 'A priest who channels the power of the gods to heal, protect and smite.',
  subclassWord: 'domain',
  subclassLevels: [3, 6, 17],
  features: {
    1: [
      ['Spellcasting', 'Cast Cleric spells using Wisdom, with a holy symbol as your focus. You can change your prepared spells after every long rest.'],
      ['Divine Order', 'Choose a sacred role: Protector for heavier armor and martial weapons, or Thaumaturge for an extra cantrip and better lore checks.'],
    ],
    2: [['Channel Divinity', 'Spend a use for Divine Spark, which heals or harms a creature within 30 feet, or Turn Undead, which makes undead flee. One use returns on a short rest, all on a long rest.']],
    4: [ASI],
    5: [['Sear Undead', 'Undead that fail their save against your Turn Undead also take radiant damage: one d8 per point of your Wisdom modifier.']],
    7: [['Blessed Strikes', 'Choose Divine Strike, for an extra 1d8 necrotic or radiant damage on one weapon hit each turn, or Potent Spellcasting, which adds Wisdom to Cleric cantrip damage.']],
    8: [ASI],
    10: [['Divine Intervention', 'Once per long rest, use a Magic action to cast any Cleric spell of tier 5 or lower without a slot or material components.']],
    12: [ASI],
    14: [['Improved Blessed Strikes', 'Divine Strike’s extra damage rises to 2d8. Potent Spellcasting instead lets a damaging cantrip grant temporary hit points to you or an ally within 60 feet.']],
    16: [ASI],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Greater Divine Intervention', 'Divine Intervention can now cast Wish. If you choose it, you cannot use Divine Intervention again until you finish 2d4 long rests.']],
  },
  tracks: [
    { label: 'Channel Divinity uses', values: [null, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4] },
    { label: 'Cantrips', values: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5] },
    { label: 'Prepared spells', values: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22] },
    { label: 'Spell slots', values: [
      '2', '3', '4/2', '4/3', '4/3/2', '4/3/3', '4/3/3/1', '4/3/3/2', '4/3/3/3/1', '4/3/3/3/2',
      '4/3/3/3/2/1', '4/3/3/3/2/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1/1', '4/3/3/3/2/1/1/1',
      '4/3/3/3/2/1/1/1/1', '4/3/3/3/3/1/1/1/1', '4/3/3/3/3/2/1/1/1', '4/3/3/3/3/2/2/1/1',
    ] },
  ],
  picks: [
    { id: 'order', level: 1, title: 'Divine Order', count: 1, intro: 'Choose the sacred role your cleric trained for.', options: [
      { key: 'protector', name: 'Protector', desc: 'Gain proficiency with martial weapons and training with heavy armor. Pick this to fight on the front line.' },
      { key: 'thaumaturge', name: 'Thaumaturge', desc: 'Learn one extra Cleric cantrip and add your Wisdom modifier (at least +1) to Arcana and Religion checks.' },
    ] },
  ],
  subclasses: {
    life: {
      name: 'Life Domain',
      blurb: 'A cleric of healing who mends wounds better than anyone else.',
      features: {
        3: [
          ['Disciple of Life', 'When you heal a creature with a spell cast from a slot, it regains extra hit points equal to 2 plus the slot’s tier.'],
          spells('Life'),
          ['Preserve Life', 'Spend a Channel Divinity to share out healing equal to five times your Cleric level among bloodied creatures within 30 feet, up to half their maximum each.'],
        ],
        6: [['Blessed Healer', 'When a spell you cast from a slot heals someone else, you also regain hit points equal to 2 plus the slot’s tier.']],
        17: [['Supreme Healing', 'When a spell or Channel Divinity would have you roll dice to restore hit points, each die counts as its highest number instead.']],
      },
    },
    light: {
      name: 'Light Domain',
      blurb: 'A cleric of sun and flame who burns away darkness and dazzles attackers.',
      features: {
        3: [
          spells('Light'),
          ['Radiance of the Dawn', 'Spend a Channel Divinity to dispel magical darkness within 30 feet and deal radiant damage to creatures you choose there. A Constitution save halves it.'],
          ['Warding Flare', 'Use your reaction to give a creature within 30 feet disadvantage on an attack roll. Uses equal your Wisdom modifier per long rest.'],
        ],
        6: [['Improved Warding Flare', 'Warding Flare’s uses now return on a short rest too, and it can give temporary hit points to the creature being attacked.']],
        17: [['Corona of Light', 'Shine with sunlight for a minute. Enemies in the bright light have disadvantage on saves against Radiance of the Dawn and spells that deal fire or radiant damage.']],
      },
    },
    trickery: {
      name: 'Trickery Domain',
      blurb: 'A cleric of mischief and deception who works through stealth and illusions.',
      features: {
        3: [
          ['Blessing of the Trickster', 'Use a Magic action to give yourself or a willing creature within 30 feet advantage on Stealth checks until your next long rest or until you use this again.'],
          ['Invoke Duplicity', 'Spend a Channel Divinity to make an illusory double for a minute. You can cast spells from its space, and attack with advantage when you both stand next to a foe.'],
          spells('Trickery'),
        ],
        6: [['Trickster’s Transposition', 'Whenever you create or move your illusory double, you can teleport to swap places with it.']],
        17: [['Improved Duplicity', 'Allies also attack with advantage against creatures next to your double. When it ends, you or a creature beside it regains hit points equal to your Cleric level.']],
      },
    },
    war: {
      name: 'War Domain',
      blurb: 'A cleric of battle who fights alongside the warriors and guides their blows.',
      features: {
        3: [
          ['Guided Strike', 'When you or a creature within 30 feet misses an attack, spend a Channel Divinity to add 10 to the roll. Helping someone else takes your reaction.'],
          spells('War'),
          ['War Priest', 'Use a bonus action to make one attack with a weapon or unarmed strike. Uses equal your Wisdom modifier and return on a short or long rest.'],
        ],
        6: [['War God’s Blessing', 'Spend a Channel Divinity to cast Shield of Faith or Spiritual Weapon without a slot. It lasts a minute and needs no concentration.']],
        17: [['Avatar of Battle', 'Gain resistance to bludgeoning, piercing and slashing damage.']],
      },
    },
  },
}

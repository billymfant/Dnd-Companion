// Druid, 2024 rules. Shape: see shape.js. Summaries are our own short wording.
const ASI = ['Ability Score Improvement', 'Raise your ability scores or choose another feat you qualify for.']
const spells = (name) => [`${name} Spells`, 'Certain spells are always prepared. The list grows at Druid levels 5, 7, and 9.']

export default {
  key: 'druid',
  name: 'Druid',
  blurb: 'A priest of nature who casts primal spells and takes the shapes of animals.',
  subclassWord: 'circle',
  subclassLevels: [3, 6, 10, 14],
  features: {
    1: [
      ['Spellcasting', 'Cast Druid spells with Wisdom. Prepare them from the whole Druid list and change them after a long rest.'],
      ['Druidic', 'Know the secret language of Druids for leaving hidden messages, and always have Speak with Animals prepared.'],
      ['Primal Order', 'Choose a sacred role: Magician for extra magic and lore, or Warden for martial weapons and medium armor.'],
    ],
    2: [
      ['Wild Shape', 'Use a bonus action to become a beast form you know and gain temporary hit points. You learn more and stronger forms at levels 4 and 8.'],
      ['Wild Companion', 'Spend a spell slot or a Wild Shape use to cast Find Familiar. The fey familiar stays until you finish a long rest.'],
    ],
    4: [ASI],
    5: [['Wild Resurgence', 'With no Wild Shape uses left, trade a spell slot for one. Once per long rest, trade a Wild Shape use for a tier-1 slot.']],
    7: [['Elemental Fury', 'Choose Potent Spellcasting to add Wisdom to Druid cantrip damage, or Primal Strike to add 1d8 elemental damage to one hit each turn.']],
    8: [ASI],
    12: [ASI],
    15: [['Improved Elemental Fury', 'Your Elemental Fury choice grows: Potent Spellcasting adds 300 feet to the range of most cantrips, or Primal Strike rises to 2d8.']],
    16: [ASI],
    18: [['Beast Spells', 'Cast spells while in a Wild Shape form, except spells with a costly or consumed material component.']],
    19: [['Epic Boon', 'Choose an Epic Boon feat or another feat you qualify for.']],
    20: [['Archdruid', 'Regain a Wild Shape use when you roll initiative with none left, turn uses into one spell slot once per long rest, and age far more slowly.']],
  },
  tracks: [
    { label: 'Wild Shape uses', values: [null, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4] },
    { label: 'Cantrips', values: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] },
    { label: 'Prepared spells', values: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22] },
    { label: 'Spell slots', values: [
      '2', '3', '4/2', '4/3', '4/3/2', '4/3/3', '4/3/3/1', '4/3/3/2', '4/3/3/3/1', '4/3/3/3/2',
      '4/3/3/3/2/1', '4/3/3/3/2/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1', '4/3/3/3/2/1/1/1', '4/3/3/3/2/1/1/1',
      '4/3/3/3/2/1/1/1/1', '4/3/3/3/3/1/1/1/1', '4/3/3/3/3/2/1/1/1', '4/3/3/3/3/2/2/1/1',
    ] },
  ],
  picks: [
    { id: 'order', level: 1, title: 'Primal Order', count: 1, intro: 'Choose the sacred role your Druid has taken up.', options: [
      { key: 'magician', name: 'Magician', desc: 'Learn one extra Druid cantrip and add your Wisdom modifier (at least +1) to Arcana and Nature checks.' },
      { key: 'warden', name: 'Warden', desc: 'Gain proficiency with martial weapons and training with medium armor. Pick this to fight up close.' },
    ] },
  ],
  subclasses: {
    land: {
      name: 'Circle of the Land',
      blurb: 'A keeper of old rites who draws extra spells and healing from the land itself.',
      features: {
        3: [
          ['Circle of the Land Spells', 'After each long rest, choose arid, polar, temperate, or tropical land; its spells are always prepared. The list grows at Druid levels 5, 7, and 9.'],
          ['Land’s Aid', 'Spend a Wild Shape use to burst thorns and flowers in an area, harming the creatures you choose and healing one. It grows at levels 10 and 14.'],
        ],
        6: [['Natural Recovery', 'Once per long rest, cast one of your circle spells without a slot. Once per long rest, a short rest also restores a few low-tier slots.']],
        10: [['Nature’s Ward', 'Become immune to being poisoned and resist the damage type tied to your current land.']],
        14: [['Nature’s Sanctuary', 'Spend a Wild Shape use to raise a movable grove of spectral trees for 1 minute that gives you and allies half cover and your ward’s resistance.']],
      },
    },
    moon: {
      name: 'Circle of the Moon',
      blurb: 'A shape-shifter who fights in tougher, stronger beast forms lit by moon magic.',
      features: {
        3: [
          ['Circle Forms', 'Your Wild Shape forms can be stronger beasts, and they gain more temporary hit points and a better Armor Class.'],
          ['Circle of the Moon Spells', 'Certain spells are always prepared, and you can cast them while in a Wild Shape form. The list grows at Druid levels 5, 7, and 9.'],
        ],
        6: [['Improved Circle Forms', 'In a Wild Shape form, your attacks can deal radiant damage and you add your Wisdom modifier to Constitution saving throws.']],
        10: [['Moonlight Step', 'Teleport up to 30 feet as a bonus action and gain advantage on your next attack this turn. Uses return on a long rest, or spend a spell slot.']],
        14: [['Lunar Form', 'Once per turn a Wild Shape attack deals extra radiant damage, and Moonlight Step can bring a willing creature along.']],
      },
    },
    sea: {
      name: 'Circle of the Sea',
      blurb: 'A druid of tides and storms who surrounds themselves with crashing ocean spray.',
      features: {
        3: [
          spells('Circle of the Sea'),
          ['Wrath of the Sea', 'Spend a Wild Shape use to surround yourself with sea spray for 10 minutes. Each turn it can batter a nearby creature with cold and push it away.'],
        ],
        6: [['Aquatic Affinity', 'Your Wrath of the Sea reaches farther, and you gain a swim speed equal to your speed.']],
        10: [['Stormborn', 'While Wrath of the Sea is active, you can fly and you resist cold, lightning, and thunder damage.']],
        14: [['Oceanic Gift', 'Place Wrath of the Sea around a willing creature near you instead of yourself, or spend two Wild Shape uses to cover you both.']],
      },
    },
    stars: {
      name: 'Circle of the Stars',
      blurb: 'A stargazer who reads omens in the sky and takes on a glowing constellation form.',
      features: {
        3: [
          ['Star Map', 'Your star chart is a spellcasting focus. Guidance and Guiding Bolt are always prepared, and you get free castings of Guiding Bolt each long rest.'],
          ['Starry Form', 'Spend a Wild Shape use to glow as a constellation: the Archer attacks with light, the Chalice adds healing, the Dragon steadies your mind.'],
        ],
        6: [['Cosmic Omen', 'After a long rest, read an omen of weal or woe. Use your reaction to add or subtract a d6 from a nearby creature’s roll, a few times per long rest.']],
        10: [['Twinkling Constellations', 'The Archer and Chalice grow stronger, the Dragon lets you fly, and you can switch constellation at the start of each turn.']],
        14: [['Full of Stars', 'While in your Starry Form, you resist bludgeoning, piercing, and slashing damage.']],
      },
    },
  },
}

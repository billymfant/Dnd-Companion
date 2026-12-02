import { adventure, route, decision, roll, npc, enemy, fight } from './adventure-package.js'

const crab = (count) => enemy('Crab', count, 10, 15, 2, 'Claw +1 to hit, 1d8 piercing.', 'Keep your footing on the rocks and take the inland route if you want to avoid them.')
const frog = () => enemy('Frog', 1, 20, 15, 2, 'Bite +2 to hit, 1d8 + 2 piercing.', 'Draw it away from the reeds or go around.')
const melee = (name, count, hp, attacks, loot) => enemy(name, count, hp, 13, 2, attacks, 'Break line of sight on ranged allies, or ask whether the defenders will surrender.', loot)
const ranged = (name, count, hp, attacks) => enemy(name, count, hp, 13, 2, attacks, 'Advance in cover and close to melee.')
const bossAttacks = 'Melee +6 to hit, 3d8 + 6 slashing. Generic CR 3 humanoid, PDF page 43.'
const shore = [
  fight('Crabs on the rocks', 'Two crabs on the beach.', crab(2)),
  fight('Frog in the reeds', 'A single frog at the water’s edge.', frog()),
  fight('Second crab encounter', 'Two crabs on the next stretch of rocks.', crab(2)),
]

function questline(prefix, patron, pirate) {
  const faction = pirate ? 'Pirate' : 'Goblin'
  const name = pirate ? 'Bonecrusher' : 'Cursed Club'
  const type = pirate ? 'Warehouse' : 'Cave'
  const pages = pirate ? [15, 16, 17] : [18, 19, 20]
  const step = (number, title, kind, page, read, notes, extra = {}) => [
    `${prefix}-${number}`, title, kind, page, read, notes, {
      npcIds: [patron],
      leads_to: number < 10 ? [route(`${prefix}-${number + 1}`, 'Continue the contract.')]: [],
      ...extra,
    },
  ]
  const payment = (gp) => pirate ? [] : [`${gp} gp total from the House of Mercenaries.`]
  const skirmish = [
    fight('Hidden lizards', 'Check passive Perception before the first attack.', enemy('Lizard', 2, 20, 15, 2, 'Bite +2, 1d8 + 2 piercing.', 'Watch the brush and give the bank a wide berth.')),
    fight(`${faction} camp`, 'Two melee enemies hold the campfire.', melee(`${faction} melee (CR 1/4)`, 2, 20, 'See PDF 42.')),
    fight('Ranged defender', 'Resolve on the camp map after the melee group.', ranged(`${faction} ranged (CR 1/2)`, 1, 30, 'See PDF 42.')),
    fight('Dinosaur', 'Run this away from the campfire, among the trees.', enemy('Dinosaur', 1, 30, 15, 2, 'Bite +3, 2d8 piercing.', 'Use trees as cover and withdraw rather than pursue it.')),
  ]
  const street = (title, meleeCount, meleeHp, rangedCount, rangedHp) => fight(title, 'Use the street, market stalls, or wall as cover.',
    ...[meleeCount && melee(`${faction} melee`, meleeCount, meleeHp, 'Use the matching CR block on PDF 42.'), rangedCount && ranged(`${faction} ranged`, rangedCount, rangedHp, 'Use the matching CR block on PDF 42.')].filter(Boolean))
  return [
    step(1, '1 · Trip to Whitestrand', 'travel', pages[0], 'The road follows the surf. Between stretches of sand the shore narrows against the rocks.', `Give each character one potion of healing from their patron. Run the three beach encounters in order, or let a plan that genuinely avoids them stand. Identify the ${type.toLowerCase()} location before the party leaves town.`, { encounters: shore, rewards: ['One potion of healing per character.'] }),
    step(2, `2 · ${type} near Whitestrand`, 'combat', pirate ? 27 : 28, 'Tracks disappear as the ground hardens near the entrance. From inside comes the sound of movement.', `The target is three miles north of Whitestrand. Work from the entrance through the keyed ${type.toLowerCase()}. Ask whether the group scouts or goes straight in. Use the PDF key for each room’s defenders and items.`),
    step(3, '3 · Back to Silverpearl', 'travel', pages[0], 'Reeds sway between you and the sea. Far ahead, a boat moves gently on its anchor line.', 'Run frog, two crabs, then frog. The anchored rowboat is a separate find. Report to the patron on arrival.', { encounters: [fight('Frog on the way back', 'Use for either frog encounter.', frog()), fight('Crabs on the way back', 'Resolve the pair in the reeds.', crab(2))], rewards: payment(150) }),
    step(4, `4 · ${type} near Silverpearl`, 'combat', pirate ? 29 : 30, 'The familiar streets are behind you now. The trail leads east to another occupied site.', `The site is four miles east of Silverpearl. Use the keyed ${type.toLowerCase()} and check room items before ending the raid.`, { rewards: payment(50) }),
    step(5, `5 · ${faction} Camp`, 'combat', pages[1], 'A lake shows through the foliage. Something low moves in the brush before you reach the campfire.', 'The camp is five miles northwest of Silverpearl. Run the ambush, camp melee, ranged defender, and dinosaur as distinct encounters.', { encounters: skirmish, checks: [roll('Notice the concealed lizards', 'Passive Perception', '10', 'Notice them before the ambush.', 'Use your table’s surprise rules.')], rewards: payment(50) }),
    step(6, `6 · Invaded Castle (${faction}s)`, 'combat', pirate ? 30 : 31, 'The old castle stands by the road. Its walls still offer good cover to whoever has moved inside.', 'The castle is six miles east of Whitestrand. Use the faction-specific room key. Let the characters scout guard positions and choose an approach.', { rewards: payment(50) }),
    step(7, `7 · Defense of Silverpearl (${faction}s)`, 'combat', pages[1], 'Shouts come from the street, then someone runs past your door toward the market. Silverpearl is under attack.', `Open with an ambush, then stage the seven fights across the street, marketplace, and breached walls. The ${name} attackers can withdraw if their assault fails.`, { encounters: [
      street('Street ambush', 1, 20, 2, 20), street('Street champion', 1, 40, 0, 0),
      street('Marketplace attack', 1, 30, 1, 30), street('Marketplace reinforcements', 2, 20, 1, 20),
      street('Street marksman', 0, 0, 1, 40), street('Broken gate', 1, 30, 1, 30),
      street('Last attack at the wall', pirate ? 2 : 1, 20, pirate ? 1 : 2, 20),
    ] }),
    step(8, `8 · ${type} near Blackhollow`, 'combat', pirate ? 33 : 34, 'Beyond Blackhollow the road falls away. The route north leads into quieter country.', 'The site is seven miles north of Blackhollow. Open the faction-specific keyed dungeon and check any discovered stores or valuables before the party departs.', { rewards: payment(50) }),
    step(9, `9 · Invaded Mine (${faction}s)`, 'combat', pirate ? 35 : 36, 'The mine entrance swallows the daylight. Beyond it, narrow tunnels split around heaps of stone.', pirate ? 'The pirate mine lies five miles northeast of Whitestrand. Follow the keyed chambers and use the bends as cover.' : 'The goblin mine lies seven miles northwest of Blackhollow. Follow the keyed chambers and let scout reports affect the approach.', { rewards: payment(50) }),
    pirate ? step(10, '10 · Pirate Cove in the North', 'combat', 39, 'A hidden pier crosses the cave water. Beyond the last tunnel you can see a ship shifting on the swell.', 'The cove is 23 miles north of Blackhollow. Run the keyed rooms, with rope ladders at the entrance and powder and arrow hazards inside. The captain bargains at the ship. Establish what happens to the ship and the crew before returning to town.', {
      npcIds: ['bharad', 'one-eye'], ending: true,
      checks: [roll('Notice the arrow trap in room 7', 'Passive Perception', '12', 'Spot it. Investigation DC 10 can disable it.', 'Opening the door triggers 4d6 piercing damage.')],
      encounters: [fight('One Eye', 'Present the offer before committing to the fight.', melee('Captain One Eye (CR 3)', 1, 60, bossAttacks, '800 gp bounty on delivery, or the captain’s rival offer.'))],
      rewards: ['800 gp bounty if delivered dead or alive.', 'The captain offers 1,000 gp to defect. Record which deal the party chose.'],
    }) : step(10, '10 · Cave in the North', 'combat', 40, 'Loose stones roll down the cliff path. Up ahead, the trail turns toward the cave mouth.', 'The site is 23 miles north of Blackhollow. Run the eight approach rooms and the five cave rooms in order. Throwing rocks is a trap at area 4, and the CR 3 goblin waits at the dead end.', {
      checks: [roll('Avoid rocks rolled down the slope', 'Acrobatics', '15', 'Avoid the rocks.', 'Take 4d6 bludgeoning.')],
      encounters: [fight('Last goblin defender', 'Use at area 13 after the uphill fights.', melee('Goblin boss (CR 3)', 1, 60, bossAttacks))],
      rewards: payment(100),
    }),
  ]
}

export const clamIsland = adventure({
  id: 'clam-island', title: 'Clam Island', credit: 'DM adaptation of Terhonator’s Clam Island',
  ruleset: 'Original 5e encounter stats', level_min: 1, level_max: 4, party_size: '2 by default',
  overview: 'Arrive in Silverpearl and choose a contract. The Defenders of Justice want a pirate captain brought in. The House of Mercenaries pays steadily for raids against the Cursed Club Clan.',
  how_it_flows: 'Choose one of the ten-step questlines, move between encounters on the island, and report to the appropriate patron. The optional training battle and travel events can be inserted as needed.',
  hooks: ['Arrive by cargo ship from Baldur’s Gate and meet either patron.'],
  prep_checklist: ['Start at level 1. The source encounter and reward math assumes two characters.', 'Keep the island hex map open. Road, sand and town travel at 3 mph, jungle at 1.5 mph on foot.', 'Use the room keys on PDF pages 27–40 and generic stat blocks on 42–49.'],
  watch_outs: ['The two contracts are alternatives. Choose based on what the party wants to play.', 'Procedural quests use XP. Check the original thresholds before skipping or moving ahead.'],
  npcs: [
    npc('bharad', 'Bharad', 'Defenders of Justice officer', 'Capture or confirm the death of Captain One Eye.', 'Direct, formal, with a pipe in hand.', 'Pays 800 gp for delivering the captain dead or alive.', [decision('clam-bonecrushers', 'Sign on with the Defenders', 'Work through the Bonecrusher route. Payment is due when Captain One Eye is delivered.', 'pirate-1')]),
    npc('trebirok', 'Trebirok', 'House of Mercenaries officer', 'Clear the Cursed Club Clan’s occupied sites.', 'Businesslike. Explain the daily rate before sending the party out.', '25 gp per mercenary per day on contracted jobs.', [decision('clam-cursed-club', 'Sign on with the House of Mercenaries', 'Work through the Cursed Club route, recording pay after each job.', 'goblin-1')]),
    npc('one-eye', 'Captain One Eye', 'Bonecrusher captain', 'Keep the party from bringing him back to Silverpearl.', 'Makes an offer before the confrontation is decided.', 'Offers 1,000 gp total if the party joins the pirates.', [
      decision('clam-defect', 'Accept the captain’s offer', 'Take the offer in exchange for siding with the Bonecrushers. The Defenders’ bounty remains unfulfilled.'),
      decision('clam-deliver', 'Deliver him dead or alive', 'Bharad pays the 800 gp bounty if the party returns with the captain or his body.'),
    ]),
  ],
}, [
  ['start', 'Silverpearl', [
    ['harbor', 'Arrive in Silverpearl', 'social', [2, 6], 'Cargo nets creak above the wharf. The harbor smells of salt, rum, and fruit. Beyond the dock stand two offices promising very different kinds of work.', 'Ask each character why they signed on. Introduce the patrons, decide which contract the party takes, and offer the training fight if they are new.', { npcIds: ['bharad', 'trebirok'], leads_to: [route('training', 'Run the optional tutorial.'), route('pirate-1', 'Take the pirate bounty via Bharad.'), route('goblin-1', 'Take the mercenary contract via Trebirok.')] }],
    ['training', 'Optional Training Battle', 'combat', 24, 'The ship’s guards clear some space beside the mast and invite you to spar.', 'Walk the players through turns, attack rolls, and damage. Run the two guard bouts, then use willing rival premades from the source for the third. Characters cannot die in the tutorial and carry earned XP forward.', {
      encounters: [fight('Melee sparring', 'Two guards train on the main deck.', melee('Training Guard (melee)', 2, 10, 'Melee +1 to hit, 1d8 slashing.')),
        fight('Ranged sparring', 'Use the masts as cover.', ranged('Training Guard (ranged)', 1, 20, 'Ranged +2 to hit, 40/80 ft., 1d8 + 2 piercing.'))],
      leads_to: [route('harbor', 'Choose the contract once the tutorial is over.')],
    }],
  ]],
  ['pirates', 'Defeat the Bonecrushers', questline('pirate', 'bharad', true)],
  ['goblins', 'Defeat the Cursed Club Clan', questline('goblin', 'trebirok', false)],
])

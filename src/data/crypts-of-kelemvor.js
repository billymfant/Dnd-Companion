import { adventure, route, decision, roll, npc, enemy, fight } from './adventure-package.js'

const BRAZIER = 'Lighting a brazier: stand next to it, use an action, and pass a DC 12 Dexterity check with the striking rod and stone. For the first 3 rounds, any undead that starts its turn within 25 feet of the lit brazier takes 16 (3d10) radiant damage.'

const zombie = (count, tactics, approaches) => enemy('Zombie', count, 22, 8, -2, tactics, approaches)

export const cryptsOfKelemvor = adventure({
  id: 'crypts-of-kelemvor',
  title: 'The Crypts of Kelemvor',
  credit: 'DM adaptation of The Crypts of Kelemvor by Thomas Foss and Scott Fitzgerald Gray',
  ruleset: 'Original 5e encounter stats (stat blocks on PDF pages 13–15)',
  level_min: 3, level_max: 5, estimated_sessions: '1',
  overview: 'A one-shot dungeon delve under a ruined temple of Kelemvor in the Ebon Downs. Grave robbers have broken the seals that keep the dead at rest. The party must collect the broken seals and relight the sacred braziers, whose light burns undead.',
  how_it_flows: 'Doomguide Soulhearth gives the job at the temple. The party explores the first level in any order, picking up seals and lighting braziers, until they turn the brass key in the chapel (area 8). That opens the stone door back at the central intersection (area 2) and the way down. Below are a trapped hall, a meeting with the Grave Robbers, and a flameskull in the final crypt. They return the seals to Soulhearth.',
  hooks: [
    'An acolyte of Kelemvor asks the party for help at the temple. The offer is 20 gp, free travel and food, and a promise of burial if things go badly.',
    'The acolyte also promises that any gems, magic or other wealth found in the crypts is theirs to keep.',
  ],
  prep_checklist: [
    'Keep the "Features of the Crypts" rules on PDF page 3 open: doors and levers, spiking a door open (DC 12 Strength), forcing a closed door (DC 25 Strength), light, and sarcophagi (DC 20 Strength, only bones inside).',
    'Bookmark the stat blocks: monsters on PDF pages 13–14, the three Grave Robbers on PDF page 15.',
    'Decide the party level (3, 4 or 5) before play. Almost every fight changes its numbers by level, and the scene notes list each version.',
    'Write the brazier rule on a card: action plus DC 12 Dexterity check to light, then 16 (3d10) radiant damage to undead in 25 feet for 3 rounds (PDF page 1).',
    'Pick one uncommon consumable magic item in advance for the Grave Robbers’ treasure (PDF pages 11–12).',
  ],
  watch_outs: [
    'The zombie horde in area 3 (8, 11 or 15 zombies) is meant to look overwhelming. The answer is lighting the brazier, so remind players it exists if they forget.',
    'The north stone door in area 2 cannot be opened by any means until the brass key in the chapel (area 8) is turned. The key turns back after one hour and the door closes again.',
    'The wight’s tomb door slams shut when the fight starts unless it was spiked open. That can split the party.',
    'The Grave Robbers are a hard fight even for level 5 characters. Let the players talk first, and apply the level 3 and level 4 reductions on PDF page 11.',
  ],
  npcs: [
    npc('soulhearth', 'Doomguide Soulhearth', 'Armored cleric of Kelemvor who gives the quest', 'The broken seals brought back so he can repair them, and the braziers relit so no more undead enter the crypt.', 'Not talkative and straight to the point. Looks worn down until he sees help arrive, then brightens.', 'The promised 20 gp and his thanks. The party keeps what they find in the crypts.', [
      decision('kel-accept', 'Accept the quest', 'Soulhearth sends the party down the stairs east of the temple, where a priest hands over a lantern and the striking rod and stone.', 'entry'),
      decision('kel-return-seals', 'Hand over the broken seals', 'He has two younger priests take the seals, shakes everyone’s hand and pays the 20 gp.', 'epilogue'),
      decision('kel-hand-over-robbers', 'Deliver captured Grave Robbers', 'The party can hand over tied-up Grave Robbers along with the seals. The PDF does not say what the priests do with them.', 'epilogue'),
    ]),
    npc('samulkin', 'Samulkin Farcaster', 'Tiefling mage and leader of the Grave Robbers', 'To get through the warded door and take the treasure beyond it.', 'Covers nerves with bravado when he feels out of his depth. Opportunistic but honest.', 'As an ally, a fair split of the treasure in the final crypt.', [
      decision('kel-deal', 'Offer to work together', 'Use roleplay and DC 14 Charisma (Persuasion) checks. On success the Grave Robbers help the party reach the next chamber for a fair split of treasure found there.', 'final-crypt'),
      decision('kel-threaten', 'Threaten or insult him', 'Intimidation or a badly failed persuasion attempt starts a fight with all three.'),
    ]),
    npc('gromlik', 'Gromlik Three-Teeth', 'Heavily armored warrior of the Grave Robbers', 'To stop waiting and smash the sealed door open.', 'Impatient and blunt. Most people assume he is a dwarf and nobody wants to ask.', 'None of his own.', [
      decision('kel-gromlik-talk', 'Talk to Gromlik', 'He grunts and leaves the talking to Samulkin, but he is as willing as the others to make a deal.'),
    ]),
    npc('cailyassa', 'Cailyassa Forgedawn', 'Half-elf rogue and archer of the Grave Robbers', 'To get paid and get out without trouble.', 'Short-tempered and alert. She is the one who notices the party.', 'None of her own.', [
      decision('kel-cailyassa-talk', 'Call out to the archer', 'She keeps her bow drawn and warns her companions, but does not shoot first if the party talks.'),
    ]),
  ],
}, [
  ['temple', 'The Temple of Kelemvor', [
    ['briefing', 'Doomguide Soulhearth’s Request', 'social', [1, 2],
      'The temple is small and half ruined, open to the sky on one side. As you step inside, a wave of warmth passes through you. An armored cleric by a campfire looks up, smiles with relief, and waves you over.',
      'The warmth is a protective ward. Any cleric or paladin in the party recognises it. Soulhearth explains that grave robbers broke into the crypts and broke several seals that keep the dead at rest. The job is to relight the sacred braziers and bring back every broken seal. Background on the Ebon Downs and the lich Idris is on PDF pages 1–2.',
      {
        npcIds: ['soulhearth'],
        clues: ['Grave robbers broke into the crypts under the temple.', 'The lich Idris is behind the rising of the dead.'],
        rewards: ['Token payment of 20 gp, paid on return.'],
        dm_tip: 'Keep this short. Make sure the players can repeat the two goals back to you: collect seals, light braziers.',
        leads_to: [route('entry', 'The party accepts and goes down to the crypt door.')],
      }],
    ['entry', 'Area 1 · Entry Chamber', 'exploration', 4,
      'Steep stairs drop sixty feet to a wooden door, where a priest hands you a candle lantern, a heavy striking stone and a steel rod. The door locks behind you. A rusted portcullis blocks the way south, and to the north the hallway opens into a small room with a cold campfire.',
      'The priest explains that only this rod and stone can light the braziers. The south portcullis is rusted shut. The room to the north was a guard post, and a knapsack by the dead fire holds treasure. A brass lever beside the north stone door raises it with a loud scrape.',
      {
        rewards: ['Potion of healing in the knapsack (it smells of brandy).', 'Striking rod and stone for lighting braziers.'],
        clues: [BRAZIER],
        leads_to: [route('intersection', 'Pull the lever and go through the north door.')],
      }],
  ]],
  ['upper-crypts', 'The First Level', [
    ['intersection', 'Area 2 · Central Intersection', 'exploration', 4,
      'A portcullis bars a corridor to the west, and a blank stone door stands to the north. To the east the passage widens past a statue of Kelemvor with empty, open hands. A piece of carved marble lies at its feet, across from an alcove heaped with bones.',
      'The marble at the statue’s feet is the first broken seal. The lever on the west wall raises the portcullis. The north stone door has no mechanism and cannot be opened by any action, magic or check until the key in the chapel (area 8) is turned. The bones are skeletons the Grave Robbers destroyed on their way through.',
      {
        rewards: ['Broken seal (1 of 7 by count of the text: areas 2, 6, 7, 8 twice, 11 and 13).'],
        clues: ['Someone destroyed these skeletons recently.'],
        if_players: [
          { situation: 'They spend a long time trying to open the north door.', response: 'Tell them plainly that nothing they have works on it and it must open from somewhere else. Every check fails by design.' },
        ],
        dm_tip: 'This is the hub of the first level. Check the map for exactly which corridor leads where before play.',
        leads_to: [
          route('main-crypt', 'Go east past the statue.'),
          route('double-doors', 'Raise the west portcullis and follow the corridor to the double doors.'),
          route('chapel', 'Raise the west portcullis and follow the corridor to the chapel.'),
          route('dark-stairs', 'Go through the north door once it has opened.', 'kel-turn-key'),
        ],
      }],
    ['main-crypt', 'Area 3 · Main Crypt', 'combat', [4, 5],
      'Arched pillars hold up a wide, torchlit chamber. Three ornate sarcophagi line the far wall, one with its lid off. In the middle stands a waist-high marble brazier stacked with wood, and a torn body lies in front of it beside a fallen scroll.',
      'Zombies wait in the shadows between the sarcophagi. When any character passes the pillars nearest the doorway, they rise and attack: 8 zombies for level 3, 11 for level 4, 15 for level 5. The zombies are too mindless to avoid the brazier’s light. Open doors north and south lead to areas 4 and 5, each with a lever. Check the map for which is which.',
      {
        checks: [
          roll('Looking into the room before entering', 'Wisdom (Perception)', '13', 'They spot crouched figures hiding between the sarcophagi.', 'The zombies are not noticed until they rise.'),
          roll('Lighting the brazier (one action, adjacent, with rod and stone)', 'Dexterity', '12', 'The brazier lights. Undead starting their turn within 25 feet take 16 (3d10) radiant damage for the first 3 rounds.', 'No spark. The action is used up and they can try again next turn.'),
        ],
        encounters: [fight('Zombie horde', 'Starts when a character passes the pillars nearest the door. Use 8 zombies at level 3, 11 at level 4, 15 at level 5.',
          zombie(8, 'Slam for +3 to hit, 4 (1d6+1) damage. Undead Fortitude can keep one standing at 1 HP (PDF page 14). They walk into the brazier’s light without understanding it.', 'Light the brazier in the middle of the room. Hold the doorway so only a few can attack at once, or fall back to the intersection.'))],
        rewards: ['Spell scroll of prayer of healing dropped by the acolyte.', 'A second striking stone and steel rod on the acolyte’s body, so two characters can try to light a brazier at the same time.'],
        if_players: [
          { situation: 'They stand and trade blows without touching the brazier.', response: 'Describe the stacked wood and the dead acolyte who was clearly trying to light it. The adventure expects players to work this out.' },
        ],
        dm_tip: 'Count rounds once the brazier is lit. The damage only applies for the first 3 rounds.',
        leads_to: [
          route('trapped-tomb', 'Look into the small side tomb with the spear trap.'),
          route('wight-tomb', 'Enter the carved side tomb with the gem-set sarcophagus.'),
          route('intersection', 'Go back west to the intersection.'),
        ],
      }],
    ['trapped-tomb', 'Area 4 · Trapped Tomb', 'exploration', 5,
      'A small chamber holds one sarcophagus, finer than those outside. A zombie lies at its foot with its skull caved in by a spear that juts from one of two holes in the wall.',
      'Nothing here is dangerous. The pressure plates (triangles on the map) and the trap no longer work, and there is nothing of value. The room exists to make the players nervous.',
      {
        dm_tip: 'Let them be careful for a minute, then move on. Do not invent a trap here.',
        leads_to: [route('main-crypt', 'Return to the main crypt.')],
      }],
    ['wight-tomb', 'Area 5 · Wight Tomb', 'combat', [5, 6],
      'Carvings of Kelemvor’s symbol and lines of strange script cover the walls. The same script wraps a sarcophagus against the far wall, far grander than the others, with large red gems set just under its lid.',
      'Detect magic shows warding and binding spells. If anyone touches the sarcophagus the lid bursts off and a wight in knight’s armor attacks. Red light pulses and the room’s door slams shut unless it was spiked open. The wards give the wight disadvantage on attack rolls and cut its hit points: 25 at level 3, 35 at level 4, the full 45 at level 5. Door rules are on PDF page 6.',
      {
        checks: [
          roll('Within 5 feet of the sarcophagus when the lid bursts off', 'Dexterity saving throw', '14', 'No effect.', 'Take 3 (1d6) bludgeoning damage and fall prone.'),
          roll('Standing in the doorway when the door falls (choose a side first)', 'Dexterity saving throw', '12', 'They get clear.', 'Take 5 (1d10) bludgeoning damage and fall prone.'),
          roll('Each creature starting its turn in the room during the fight', 'Intelligence saving throw', '10', 'No effect.', 'Disadvantage on attack rolls until the start of its next turn.'),
          roll('Examining the door mechanism after the fight (not during combat)', 'Intelligence (Investigation)', '13', 'They find a hidden latch that opens the door from inside.', 'They must force it (DC 25 Strength), use knock, or have someone outside pull the lever.'),
        ],
        encounters: [fight('Wight in the tomb', 'Starts when the sarcophagus is touched. The wight has disadvantage on all attack rolls here.',
          enemy('Wight', 1, 25, 14, 2, 'HP shown is for a level 3 party; use 35 at level 4 and 45 at level 5. Two longsword attacks, or Life Drain in place of one, which lowers maximum HP (PDF page 14). Resists nonmagical weapon damage unless silvered.', 'Leave the sarcophagus alone and there is no fight. Spike the door open first (DC 12 Strength) so nobody is trapped. Characters outside can pull the lever to reopen it.', 'Four sardonyx gems worth 10 gp each, pried from the sarcophagus.'))],
        rewards: ['Four sardonyx gemstones, 10 gp each.'],
        if_players: [
          { situation: 'Everyone is inside when the door slams.', response: 'They can fight on. Afterwards the hidden latch (DC 13 Investigation) or a DC 25 Strength check gets them out.' },
        ],
        leads_to: [route('main-crypt', 'Return to the main crypt.')],
      }],
    ['double-doors', 'Area 6 · Double Doors', 'combat', 6,
      'Corridors meet at two stone doors with a single lever between them. A sarcophagus sits in an alcove, and a statue of Kelemvor holds a broken piece of marble in its hands.',
      'The seal can be taken freely. Pulling the lever opens both doors at once: one leads to the side crypt (area 7), the other to a web-filled nest of three giant wolf spiders that attack together. A spider reduced to 5 or fewer hit points flees up narrow tunnels at the back of the nest.',
      {
        encounters: [fight('Spider hunt', 'Starts when the lever is pulled. All three attack at once.',
          enemy('Giant Wolf Spider', 3, 11, 13, 3, 'HP shown is for level 3; use 18 each at level 4 and 23 each at level 5. Bite +3 to hit, 4 (1d6+1) piercing plus a DC 11 Constitution save against 7 (2d6) poison (PDF page 13). Flees at 5 HP or less.', 'Take the seal before touching the lever. Fight in the corridor so the spiders cannot surround anyone. Let fleeing spiders go.', 'In the webs: a purse of 15 gp and a fine silver-handled shortsword with a tooled silver scabbard, worth 20 gp.'))],
        rewards: ['Broken seal from the statue’s hands.', 'Purse with 15 gp.', 'Silver-handled shortsword and scabbard, probably drow-made, worth 20 gp.'],
        leads_to: [
          route('side-crypt', 'Go through the other opened door.'),
          route('chapel', 'Follow the corridor on to the chapel.'),
          route('intersection', 'Return to the central intersection.'),
        ],
      }],
    ['side-crypt', 'Area 7 · Side Crypt', 'combat', [6, 7],
      'A statue of Kelemvor stands at the east wall with a broken seal at its feet, facing a brazier under a tattered banner on the west wall. Stone sarcophagi fill the corners and an alcove by the entrance. The one in the far corner is split in half.',
      'When a character moves more than halfway into the room, an enraged zombie leaps from the broken sarcophagus and charges. Use the ogre zombie stat block on PDF page 13, but it is Medium size. Its Armor Class is 8 at level 3, 9 at level 4 and 10 at level 5. There is a brazier here to light.',
      {
        checks: [
          roll('Looking over the room from the entrance', 'Wisdom (Perception)', '15', 'They see something moving inside the broken sarcophagus.', 'The zombie’s leap comes as a surprise.'),
          roll('Lighting the brazier (one action, adjacent)', 'Dexterity', '12', 'The brazier lights and burns undead in its light for 3 rounds.', 'No spark this turn.'),
        ],
        encounters: [fight('Raging zombie', 'Starts when a character goes more than halfway into the room.',
          enemy('Raging Zombie (ogre zombie stats)', 1, 85, 8, -2, 'AC shown is for level 3; use 9 at level 4 and 10 at level 5. Morningstar +6 to hit for 13 (2d8+4) bludgeoning. Undead Fortitude can keep it up at 1 HP (PDF page 13).', 'Light the brazier on the west wall for 16 (3d10) radiant damage a round. Keep fragile characters back, because it hits hard.', 'In the broken sarcophagus: three devotional scrolls worth 10 gp total to a temple, and a silver necklace with a symbol of Torm worth 50 gp.'))],
        rewards: ['Broken seal at the statue’s feet.', 'Three tattered devotional scrolls (10 gp total to a temple).', 'Silver necklace with a symbol of Torm (50 gp).'],
        leads_to: [route('double-doors', 'Go back out to the double doors.')],
      }],
    ['chapel', 'Area 8 · Chapel', 'mixed', [7, 8],
      'The corridor opens into a chapel with a ceiling arching thirty feet overhead and light shining from the north. Plain sarcophagi and rotting coffins crowd one corner, and a statue of Kelemvor stands by a great pillar with a broken seal at its feet. Bones litter the floor, and then some of them step out from behind the pillar.',
      'Skeletons attack at once: 6 at level 3, 8 at level 4, 14 at level 5. Further north are a second statue holding a cracked seal, alcoves, and a raised dais with a brazier and a brass key under a carving of tilted scales. Zombies feeding in the western alcove (2, 4 or 6 by level) ignore the fight until someone comes within 10 feet of the northern statue or attacks them. A spike trap sits at the top of the dais stairs. Turning the key opens the north door back in area 2. Read PDF pages 7–8 before running this room.',
      {
        checks: [
          roll('Searching the stairs and dais for traps', 'Wisdom (Perception)', '13', 'They find the pressure plate and can step around it. Someone climbing normally without searching only notices it with passive Perception 18 or higher; someone running up cannot notice it.', 'The trap is not found.'),
          roll('Stepping on the plate at the top of the stairs', 'Dexterity saving throw', '14', 'Take half of 9 (2d8) piercing damage.', 'Take 9 (2d8) piercing damage.'),
          roll('Lighting the brazier on the dais (one action, adjacent)', 'Dexterity', '12', 'The brazier lights and burns undead in its light for 3 rounds.', 'No spark this turn.'),
        ],
        encounters: [
          fight('Wandering skeletons', 'They attack anything they see and get in the way of the seal and the route north. Use 6 at level 3, 8 at level 4, 14 at level 5.',
            enemy('Skeleton', 6, 13, 13, 2, 'Shortsword or shortbow, +4 to hit for 5 (1d6+2) piercing. Vulnerable to bludgeoning damage (PDF page 14).', 'Use bludgeoning weapons. Race for the dais and light the brazier as they close in, watching for the stair trap.')),
          fight('Zombie diners', 'They join only when a character comes within 10 feet of the northernmost statue or attacks them. Use 2 at level 3, 4 at level 4, 6 at level 5.',
            zombie(2, 'Slam +3 to hit for 4 (1d6+1). Slow, speed 20 feet.', 'Keep away from the northern statue until the skeletons are dealt with, or light the brazier first.')),
        ],
        clues: [
          'The body the zombies were eating wears a cleric’s armor and regalia. It is the Grave Robbers’ fourth member, though the party only learns that later.',
          'At the north end: broken tile, thirty feet of rope with a frayed end, and a hole in the ceiling leading to a tunnel to the surface.',
          'The carved scales tip to the left instead of hanging level.',
        ],
        rewards: ['Two broken seals: one at the pillar statue’s feet, one in the northern statue’s hands.', 'A breastplate in good condition on the dead cleric (it needs cleaning). His pouch holds only a broken potion vial.'],
        decisions: [
          decision('kel-turn-key', 'Turn the brass key', 'The scales level out and a stone door grinds open in the distance: the north door in area 2. The key cannot be removed. Turning it back, or waiting one hour, tips the scales and closes that door again.', 'intersection'),
        ],
        if_players: [
          { situation: 'They try to pull the key out and take it.', response: 'It is magically fixed in the keyhole and cannot be removed. It only turns.' },
          { situation: 'They want to climb out through the hole in the ceiling.', response: 'It leads to the surface by a rough tunnel. The PDF gives no climbing rules, so set a simple check yourself and remind them the seals below are still missing.' },
        ],
        dm_tip: 'Note the time when the key is turned. After one hour the door closes by itself, though it can be reopened from inside (see the next scene).',
        leads_to: [
          route('intersection', 'Go back to the central intersection.'),
          route('double-doors', 'Go back to the double doors if they were skipped.'),
        ],
      }],
  ]],
  ['lower-crypts', 'The Lower Levels', [
    ['dark-stairs', 'Area 9 · Dark Stairs', 'exploration', 8,
      'The stone door that would not move now stands open. Beyond is a small room with a lever beside a second open door, and past that, steep stairs going down into the dark.',
      'There is no light from here on except what the party carries. The Grave Robbers came this way and wedged the doors open. If the key in the chapel turns back after an hour, the door to area 2 closes, but a hidden latch here opens it from inside.',
      {
        checks: [
          roll('Looking at the second door', 'Wisdom (Perception)', '12', 'It has been wedged open with a spike. The door from area 2 was spiked too, but that spike shattered when the door closed by magic.'),
          roll('Searching for a way to open the area 2 door from this side', 'Wisdom (Perception)', '13', 'They find a hidden latch that opens it from inside.', 'If the door closes, they need a DC 25 Strength check or knock.'),
        ],
        clues: ['Someone spiked these doors open recently.'],
        leads_to: [route('warded-hall', 'Go down the stairs.'), route('intersection', 'Go back up to the first level.')],
      }],
    ['warded-hall', 'Area 10 · Warded Hall', 'exploration', 9,
      'The stairs end in a bare chamber with two stone columns. A dark hallway runs north to a junction where another corridor crosses it.',
      'The north hallway hides iron pressure plates under dust, between the triangles on the map. Stepping on them fires four crossbow bolts from holes in the north wall. The four attacks are split at random among characters in the hallway or the eastern part of the first chamber: +4 to hit, 5 (1d10) piercing each. At the junction, east is a collapse that cannot be dug out. West is an open portcullis, spiked so it cannot close, with stairs beyond.',
      {
        checks: [
          roll('Looking around the first chamber', 'Wisdom (Perception)', '11', 'They notice broken crossbow bolts around the southwest column and the south wall, a hint that something shoots down the hallway.'),
          roll('Watching the hallway floor', 'Wisdom (Perception)', '15', 'They spot the pressure plates and can avoid them.', 'They step on the plates and the trap fires.'),
        ],
        if_players: [
          { situation: 'They find the bolts and ask what that means.', response: 'Tell them the bolts are broken as if they hit the stone at speed, and let them draw the conclusion.' },
        ],
        leads_to: [route('faint-stairs', 'Go west through the open portcullis and down the stairs.'), route('dark-stairs', 'Go back up.')],
      }],
    ['faint-stairs', 'Area 11 · Faintly Lit Stairs', 'exploration', [9, 10],
      'Stone steps go down to a landing and turn north. A faint, flickering light comes and goes on the walls beyond the bend.',
      'At the bottom is an entry room with a statue holding a broken seal beside a stone door that is plainly spiked open. Through the door the party can see part of the next room. Someone is down here with a light, and it is the Grave Robbers.',
      {
        checks: [roll('Reaching the bottom of the stairs', 'Wisdom (Perception)', '11', 'They hear distant voices raised in an argument, too far off to make out words.')],
        rewards: ['Broken seal from the statue’s hands.'],
        dm_tip: 'Ask whether the party is carrying light and how quietly they move. It sets up how the meeting starts.',
        leads_to: [route('warded-chamber', 'Go through the open door.'), route('warded-hall', 'Go back up.')],
      }],
    ['warded-chamber', 'Area 12 · Warded Chamber and the Grave Robbers', 'mixed', [10, 11],
      'Just inside the door the floor has fallen away into a pit of spikes, with a narrow ledge on either side. Past it an unlit brazier stands near the middle of a tall chamber. On the far side, two figures pace and argue in front of a huge closed door, one of them carrying an enormous sword.',
      'The pit is 15 feet across and nearly 25 feet side to side. If anyone falls in, the Grave Robbers hear it and come over. Otherwise their archer notices the party as it gets close. The three are opportunistic but honest and will make a deal. Two wards hold the far door, and lighting the brazier disables them, after which the lever opens it. Their stat blocks and the level 3 and 4 reductions are on PDF pages 11 and 15.',
      {
        npcIds: ['samulkin', 'gromlik', 'cailyassa'],
        checks: [
          roll('Walking around the pit on a ledge', 'Dexterity', '10', 'They cross safely.', 'They fall in and make a DC 12 Dexterity saving throw: success means 3 (1d6) slashing damage, failure means 10 (3d6) piercing damage.'),
          roll('Listening to the argument from across the room', 'Wisdom (Perception)', '12', 'They hear it: the warrior wants to smash the door, the mage says heavy wards seal it, and a third voice says magic seals are not her thing.', 'They only see the gestures of an argument.'),
          roll('Brokering a deal with the Grave Robbers', 'Charisma (Persuasion)', '14', 'They agree to work together for a fair split of what lies beyond the door.', 'They stay wary. A bad failure or a threat starts a fight.'),
          roll('Studying what holds the door (or cast detect magic)', 'Intelligence (Arcana)', '15', 'Two separate magical wards seal it.'),
          roll('Studying how the door’s magic works', 'Intelligence (Investigation)', '13', 'Its magic feeds into the room somehow, a hint that the brazier is connected to it.'),
          roll('Forcing the warded door', 'Strength', '30', 'The door is forced open. Two knock spells also undo the wards.', 'It does not move.'),
          roll('Lighting the brazier (one action, adjacent)', 'Dexterity', '12', 'The brazier lights, a pulse of light flashes at the door, and the lever now opens it.', 'No spark this turn.'),
        ],
        encounters: [fight('The Grave Robbers', 'Only if talks fail or the party attacks. A tough fight even at level 5. Defeated NPCs can be left unconscious and tied up.',
          enemy('Samulkin Farcaster (illusionist)', 1, 38, 12, 2, 'AC 15 with mage armor. Illusionist spells and Displacement; full list on PDF page 15. Level 3 party: 19 HP and no 3rd- or 4th-level slots. Level 4 party: 28 HP and no 4th-level slot.', 'Talk first. In a fight, hit him early, since damage ends his Displacement.'),
          enemy('Gromlik Three-Teeth (knight)', 1, 52, 18, 0, 'Two greatsword attacks, +5 to hit for 10 (2d6+3). Parry adds 2 to AC against one melee hit. Level 3 party: 26 HP and no Leadership. Level 4 party: 35 HP.', 'His AC is high, so use spells that force saving throws, or deal with the others first.'),
          enemy('Cailyassa Forgedawn (scout)', 1, 16, 13, 2, 'Two longbow shots a turn, +4 to hit for 6 (1d8+2). Stays at range behind the pillars.', 'Close the distance. She has few hit points.', 'Group treasure if all three are beaten: mundane weapons and armor, three potions of healing, coins and gems worth 45 gp, and one uncommon consumable magic item of the DM’s choice.'))],
        rewards: ['If the Grave Robbers are defeated: their mundane gear, three potions of healing, 45 gp in coins and gems, and one uncommon consumable magic item of your choice.'],
        decisions: [
          decision('kel-ally', 'Work with the Grave Robbers', 'They go on with the party for a fair split of the treasure. In the final crypt, hand their stat blocks to three players to run.', 'final-crypt'),
          decision('kel-capture', 'Defeat and tie them up', 'Beaten NPCs can be knocked unconscious, tied up and taken to Soulhearth when the adventure is done.', 'final-crypt'),
          decision('kel-fight', 'Fight them to the death', 'The party can take their gear and treasure, then deal with the door alone.', 'final-crypt'),
        ],
        if_players: [
          { situation: 'They ask what happened to the group’s fourth member.', response: 'Their cleric was the last one down the rope into the chapel. It broke, and he is the body the zombies were eating in area 8.' },
          { situation: 'Nobody thinks of lighting the brazier to open the door.', response: 'Offer the DC 13 Investigation check, or have Samulkin grumble that the wards seem tied to something in the room.' },
        ],
        dm_tip: 'Decide before play whether your Grave Robbers are greedy and spoiling for a fight or practical. The PDF allows both, and practical is kinder to a low-level party.',
        leads_to: [
          route('final-crypt', 'The wards are down and the lever opens the far door.'),
          route('faint-stairs', 'Back away up the stairs.'),
        ],
      }],
    ['final-crypt', 'Area 13 · Final Crypt', 'combat', [11, 12],
      'The ceiling is low here. A statue of Kelemvor stands in one corner with a large chest in front of it and a broken seal at its feet. To the west a single sarcophagus carved with skulls sits among four small plinths, one holding a dusty open book. A body lies before it, and something inside the coffin has started to pound on the lid.',
      'A flameskull inside the sarcophagus woke when the door opened. If the lid is lifted it attacks at once. If not, it casts lightning bolt (prepared in place of fireball) to blast its way out, and characters within 10 feet must save against flying stone. If the Grave Robbers are allies, it has 80 hit points and makes four Fire Ray attacks, rolling randomly between characters and NPCs. A door here with no lever leads up sixty feet of stairs to a hidden exit in a mausoleum near the temple.',
      {
        npcIds: ['samulkin', 'gromlik', 'cailyassa'],
        checks: [
          roll('Reading the sarcophagus inscriptions', 'Intelligence (Arcana or History)', '13', 'The inscriptions are Thayan. A character with a background tied to Thay knows this automatically.'),
          roll('Within 10 feet of the sarcophagus when it is blasted open', 'Dexterity saving throw', '12', 'No damage.', 'Take 10 (3d6) damage from shattered stone.'),
        ],
        encounters: [fight('Vengeful flameskull', 'Starts when the lid is lifted or when the flameskull blasts free. With Grave Robber allies, use 80 HP and four Fire Rays per Multiattack.',
          enemy('Flameskull', 1, 40, 13, 3, 'Two Fire Rays a turn, +5 to hit for 10 (3d6) fire, plus spells such as magic missile, shield, blur and flaming sphere (PDF page 13). It has lightning bolt in place of fireball. It flies and has Magic Resistance. HP is 80 if the Grave Robbers fight alongside the party.', 'Lure it into the light of the lit brazier in area 12. It takes that damage only once, then retreats and attacks from range. It reforms in 1 hour unless holy water is sprinkled on the remains or dispel magic or remove curse is cast on them.'))],
        clues: ['The body is an acolyte who died here in an earlier rising of the undead.', 'The Thayan inscriptions mark the dead mage as a foreigner to this crypt.'],
        rewards: [
          'Broken seal at the statue’s feet (the last one).',
          'Chest: gems and coins worth a total of 200 gp among worthless offerings.',
          'Dusty prayer book on the plinth, worth 10 gp to a temple.',
          'If the Grave Robbers are allies: increase the treasure so the party’s equal share still comes to that total, and add one uncommon consumable magic item of your choice. They prefer the cash and will haggle over the item.',
        ],
        if_players: [
          { situation: 'They ignore the pounding and go for the chest.', response: 'The flameskull blasts the lid apart with lightning bolt. Call for the DC 12 Dexterity save from anyone within 10 feet, and you may catch others in the bolt’s line.' },
          { situation: 'They destroy the flameskull and leave the remains.', response: 'It reforms after 1 hour. The adventure does not make an issue of this, so mention it only if a character would know.' },
        ],
        dm_tip: 'Running an 80 HP flameskull against seven combatants is a lot to track. Let the players roll for the Grave Robbers, as the PDF suggests.',
        leads_to: [
          route('epilogue', 'Leave by the back door (forced open or by magic) or retrace the route to the temple.'),
          route('warded-chamber', 'Fall back to the brazier in area 12.'),
        ],
      }],
  ]],
  ['return', 'Return to the Temple', [
    ['epilogue', 'Epilogue · Seals Returned', 'social', 12,
      'Daylight and swamp air again. Doomguide Soulhearth sees you coming with the marble seals and hurries to meet you, already calling two younger priests over.',
      'Soulhearth thanks the party, promises the seals will be repaired and replaced, and pays the 20 gp. Allied Grave Robbers slip away once above ground, because they do not want to explain themselves to the priests. Captured ones can be handed over with the seals. If the party used the back door, the priests did not know about it and are grateful to learn of it so they can close it off.',
      {
        npcIds: ['soulhearth'],
        rewards: ['20 gp from Soulhearth.', 'The PDF lists no XP award or level milestone for finishing.'],
        if_players: [
          { situation: 'They come back with seals missing or braziers unlit.', response: 'The PDF does not cover this. Have Soulhearth ask them to go back for the rest, or accept what they brought and say more work remains.' },
        ],
        ending: true,
      }],
  ]],
])

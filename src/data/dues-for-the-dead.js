import { adventure, route, decision, roll, npc, enemy, fight } from './adventure-package.js'

const zombie = (count) => enemy('Zombie', count, 22, 8, -2, 'Slam +3, 1d6 + 1 bludgeoning. Undead Fortitude can leave it on 1 HP.', 'Turn it, block its approach, or use radiant damage.')
const ghoul = (count) => enemy('Ghoul', count, 22, 12, 2, 'Claws can paralyze. See the appendix for the full attack.', 'Protect anyone paralyzed and keep the ghouls from surrounding them.')
const kobold = (count) => enemy('Kobold', count, 5, 12, 2, 'Use ranged attacks and Pack Tactics. In the finale each has one stinkpot.', 'Contain the sentinel before it can warn the wizard.', 'The finale lists 5 gp shared among the kobolds.')
const alarm = decision('dues-alarm', 'The sentinel got a warning through', 'Start tracking the wizard’s packing rounds. If fighting the zombies already started that clock, keep the count you have.')
const disturbed = decision('dues-trap', 'Area 12 trap draws the zombies', 'If the party deals with these zombies here, omit those same creatures at the sentinel room.')
const cassyt = npc('cassyt', 'Cassyt', 'Kelemvorite guide', 'Protect the dead and prove she can serve the order.', 'Earnest, talkative, increasingly angry at signs of desecration.', 'Guidance, light, and one Turn Undead in the finale.', [
  decision('dues-trust', 'Ask how to respect the tombs', 'She explains burial customs. She reports grave robbery unless persuaded to keep it private.'),
  { ...decision('dues-turn', 'Ask her to intervene in the final fight', 'She can present her holy symbol once. Use her special Turn Undead on PDF page 18.'), sceneIds: ['wizard'] },
])

export const duesForTheDead = adventure({
  id: 'dues-for-the-dead', title: 'Dues for the Dead', credit: 'DM adaptation of DDEX1-4',
  ruleset: 'Original 5e encounter stats', level_min: 1, level_max: 4, party_size: '3–7 (tuned for five level-2 characters)', estimated_sessions: '1–2',
  overview: 'The clergy of Kelemvor hire the party to investigate undead beneath Valhingen Cemetery in Phlan. Follow the disturbances to a hidden Thayan excavation.',
  how_it_flows: 'Take the commission, work through the opened catacomb route, decide what to do about the Welcomers, then trace the excavation. Recover evidence and return to Glandon.',
  hooks: ['The cemetery needs outside help containing undead. Have each player say why they accept the job.'],
  prep_checklist: ['Keep the two catacomb maps on PDF pages 24–25 handy.', 'Use the source’s party-strength adjustments before starting combat.', 'Use Session notes to count the wizard’s packing rounds when the alarm or zombie fight starts.'],
  watch_outs: ['Rorreth can escape. Reports and recovered evidence still matter.', 'Cassyt judges how the party treats graves and the Welcomers.'],
  npcs: [
    npc('glandon', 'Yovir Glandon', 'Doomguide', 'Stop the disturbance and preserve the cemetery.', 'Formal and grave. Wants evidence.', '100 gp payment for the task.', [
      { ...decision('dues-brief', 'Ask for a guide', 'Cassyt accompanies the party as guide.', 'entry'), sceneIds: ['briefing'] },
    ]),
    cassyt,
    npc('welcomers', 'The Welcomers', 'Intruders', 'Get out without being handed to the clergy.', 'Start wary and see whether the party will help.', 'See PDF 14 for the consequences and found valuables.', [
      decision('dues-smuggle', 'Help them slip out', 'Cassyt objects. Resolve whether she reports their escape.'),
      decision('dues-report', 'Tell the Doomguide', 'The clergy handle the intruders. Use the source’s consequences when wrapping up.'),
    ]),
    npc('rorreth', 'Rorreth', 'Red Wizard', 'Secure his papers and escape via the circle.', 'Busy, terse, and reliant on his guards.', 'Orders, a journal, and excavation plans are the important evidence.', [
      decision('dues-stop', 'Interrupt his escape', 'His circle needs a spoken word. Restraining his movement alone gives him an opportunity to use Misty Step.'),
      decision('dues-evidence', 'Search after he escapes', 'Look for papers left on the desk and examine the tunnel. Report what you can establish.', 'report'),
    ]),
  ],
}, [
  ['commission', 'Valhingen Cemetery', [
    ['briefing', 'The Doomguide’s Offer', 'social', [6, 8], 'A keeper of the cemetery waits beside the stairs down. His robes are immaculate, but his guide has dust on her knees. She lifts a lantern. A draft from below bends the flame toward the gate.', 'Introduce Yovir and Cassyt. Establish the commission, her authority as guide, and the expectation that graves remain undisturbed.', {
      npcIds: ['glandon', 'cassyt'], dm_tip: 'Ask which character speaks for the group and what each hopes to get out of the job. Give them room for questions before Cassyt leads the way.',
      leads_to: [route('entry', 'Accept the investigation.')],
    }],
  ]],
  ['catacombs', 'The Catacombs', [
    ['entry', 'Entrance and Banquet Hall', 'exploration', [9, 10], 'Lamplight falls across dusty stonework and the remains of a place prepared for a funeral feast.', 'Use areas 1–2 to give the party its bearings. Let Cassyt interpret the funerary spaces. Ask for marching order before continuing.', { npcIds: ['cassyt'], leads_to: [route('families', 'Follow the catacomb route.')] }],
    ['families', 'First Families and Bone Pit', 'mixed', [10, 11], 'The names of Phlan’s families mark the walls. Beyond them, pale bones fill a dark recess.', 'At area 3 note the locked, warded grate and Cassyt’s response to theft. In area 4 a one-foot walkway hugs the pit. A fall alerts the ghouls in the next area.', { npcIds: ['cassyt'], checks: [roll('Cross the narrow walkway', 'Acrobatics', '5', 'Cross safely.', 'Fall into the bones and take 1d6 piercing damage.')], leads_to: [route('stairs', 'Continue past the early burial rooms.')] }],
    ['stairs', 'Funerary Cults and Rickety Stairs', 'mixed', [11, 12], 'The air sours as the stairs drop away beneath you. Dust hangs above uneven stone.', 'Two ghouls hide among the preserved corpses. If bypassed, they stalk the party into the next fight. The stairs collapse after 10 damage, dropping anyone on them for 2d6 bludgeoning and leaving them Prone. A secured rope offers another way down.', { npcIds: ['cassyt'], encounters: [fight('Hidden ghouls', 'Roll their joint Stealth at +4 and compare with passive Perception. Adjust the roster for party strength.', ghoul(2))], checks: [roll('Cross the stairs in either direction', 'Acrobatics', '10', 'Reach the other end.', 'The stairs take 5 damage.')], leads_to: [route('welcomers', 'Reach area 7.')] }],
    ['welcomers', 'The Welcomers', 'social', [12, 14], 'You hear hushed voices ahead. Whoever is speaking sounds more worried about getting out than getting in.', 'Use the party’s behavior in area 7 to set the mood. The Welcomers offer a practical moral choice with consequences above ground.', {
      npcIds: ['cassyt', 'welcomers'],
      if_players: [
        { situation: 'They start by talking', response: 'Let the Welcomers ask for a way out. Give Cassyt space to object, then ask the players what they promise each side.' },
        { situation: 'They leave without resolving it', response: 'Make a note of whether the intruders were still there when the party left. Ask about it during the report.' },
      ], leads_to: [route('obelisk', 'After deciding how to handle the intruders.')],
    }],
    ['obelisk', 'Obelisk and Skeletal Ceiling', 'mixed', [14, 15], 'An obelisk interrupts the corridor. A little farther on, empty sockets look down from overhead.', 'When characters pass beneath the plaster, five skeletons tear free. You can have them drop over several rounds. The source has fewer skeletons for weak parties and a falling-plaster hazard for strong ones.', { npcIds: ['cassyt'], encounters: [fight('Skeletal ceiling', 'Stagger arrivals by holding some skeletons back for later rounds.', enemy('Skeleton', 5, 13, 13, 2, 'Shortsword or shortbow, +4, 1d6 + 2 piercing. Vulnerable to bludgeoning.', 'Back out from under the ceiling and use bludgeoning.'))], leads_to: [route('tomb', 'Continue to the old tomb.')] }],
    ['tomb', 'Tomb of Sedrair II', 'mixed', 15, 'The passage opens onto a tomb built to be remembered. Cassyt pauses before crossing the threshold.', 'The crown appears to float but hangs by wires tied to a glyph. Changing their load sets off the glyph. The balance on the throne is a distraction. Cassyt reports grave theft.', { npcIds: ['cassyt'], checks: [roll('Spot the wires or hidden weights', 'Perception', '15', 'Find the inspected detail.'), roll('Replace the crown with weights', 'Sleight of Hand', '20', 'Avoid triggering the glyph. Investigation DC 15 grants advantage first.', 'The glyph deals 2d8 lightning to everyone in the room. Dexterity save DC 13 for half.')], rewards: ['Crown worth 250 gp intact or 50 gp after the glyph.', 'Complete balance and weights worth 120 gp. Display dagger worth 12 gp. Stones and filigree worth 8 gp.'], leads_to: [route('crime', 'Follow the signs of recent activity.')] }],
    ['crime', 'Talking Dead and Crime Scenes', 'exploration', 16, 'Fresh disturbances interrupt the steady procession of old graves. Something has been busy here.', 'Use areas 11–13 to contrast old funerary activity with the recent disturbance. Track any zombies drawn out by area 12’s traps so they do not appear again at 14a.', {
      npcIds: ['cassyt'], decisions: [disturbed],
      clues: ['The recent disturbance differs from the old damage elsewhere in the tombs.', 'Disturbed stone and loose excavation spoil point deeper into the catacombs.'],
      dm_tip: 'Show the direction of the fresh disturbance to any party that searches the rooms. Give them something to act on before asking for a roll about the details.',
      leads_to: [route('sentinel', 'Follow the excavation.')],
    }],
  ]],
  ['excavation', 'The Thayan Excavation', [
    ['sentinel', 'The Sleeping Sentinel', 'combat', [16, 17], 'Beyond the loose earth and piled rubble, a kobold sleeps in a chair by a barrel.', 'The kobold runs to warn 14b. Start the packing sequence at its alarm or when zombie combat starts, whichever happens first. Remove any zombies already dealt with.', {
      npcIds: ['cassyt'], encounters: [fight('Sentinel and zombies', 'Keep the barrel cover in mind. The sentinel’s job is to raise the alarm.', kobold(1), zombie(4))],
      decisions: [disturbed, alarm],
      if_players: [
        { situation: 'They get past the sentinel quietly', response: 'Leave the alarm unmarked unless something else alerts him. Count packing rounds if the party starts fighting the zombies.' },
        { situation: 'They stop the sentinel from getting away', response: 'Leave the alarm unmarked and omit that sentinel from the next room. The other defenders can still fight.' },
      ],
      leads_to: [route('wizard', 'Push through before the wizard can finish packing.')],
    }],
    ['wizard', 'The Red Wizard’s Flight', 'combat', [17, 19], 'A man in red stuffs papers into a bag. Behind him a circle of silver lines shines on the floor.', 'Before the party arrives, Rorreth puts up Mage Armor on round 1, packs his journal on 2 and orders on 3, makes an ally invisible on 4, then checks the desk. On his turn once the party enters he heads to the circle and teleports as a Bonus Action. Use the party-strength variants in the PDF and remove the sentinel if it did not arrive.', {
      npcIds: ['cassyt', 'rorreth'],
      decisions: [alarm, decision('dues-got-away', 'Rorreth escapes', 'Finish dealing with any defenders and recover the evidence left behind. The party can still complete the commission.')],
      encounters: [fight('Rorreth’s defenders', 'The wizard wants to leave. Knight and fanatic tie up melee while kobolds fire from range.',
        enemy('Rorreth', 1, 22, 15, 2, 'AC 15 with Mage Armor or 12 without. Misty Step if held. Teleport via the prepared circle.', 'Prevent the spoken activation or incapacitate him before his turn.', 'The papers in his haversack depend on his packing progress.'),
        enemy('Thayan Knight', 1, 52, 18, 1, 'Front-line defender. See page 22. Uses poison on herself at 5 HP or less at the start of her turn.', 'Separate her from the wizard and pressure the circle.', '45 gp.'),
        enemy('Cult Fanatic', 1, 27, 12, 2, 'Use the fanatic’s spells and dagger against approaching characters.', 'Pressure Concentration or go around the fanatic.', '25 gp.'), zombie(1), kobold(2))],
      clues: ['Orders mention Rath Modar and the Pool of Radiance.', 'Maps point toward Valjevo Keep.'],
      if_players: [{ situation: 'They rush to the circle instead of engaging the guards', response: 'Show how far Rorreth is from the circle. Ask whether they block his route, stop the spoken activation, or try to incapacitate him. If he gets away, tell them what he left at the desk.' }],
      rewards: ['Lockbox with 100 gp in the back room.', 'Writing set worth 75 gp.'], leads_to: [route('report', 'Return with the evidence you recovered.')],
    }],
    ['report', 'Report to the Doomguide', 'social', [19, 20], 'Back above ground, the cemetery feels ordinary again. Glandon waits to hear what was found.', 'Report the evidence, whether Rorreth escaped, and what happened to Cassyt and the Welcomers. Glandon recognizes the direction of Valjevo Keep. If Cassyt survived, run her induction.', {
      npcIds: ['glandon', 'cassyt'], rewards: ['100 gp commission.'], ending: true,
      dm_tip: 'Ask a player to give the report in character. Divide the commission at the table, then write down any lead the group wants to follow next.',
    }],
  ]],
])

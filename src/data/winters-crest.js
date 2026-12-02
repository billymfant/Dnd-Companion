// Private-table adaptation of The Winters Crest v1.3 by Tib Winterfield.
// Page references are PDF pages, including the cover.
const noLoot = 'The adventure specifies no treasure drop. Any salvage or usable equipment is a DM decision.'
const elfTraits = 'Fey ancestry protects against magical sleep and gives Advantage against being Charmed. The module imposes Disadvantage on rolls in sunlight and 1d4 fire damage per round there.'

export const winterCreatures = {
  brute: { name: 'Winter Elf Brute', hp: 32, ac: 11, initiativeModifier: 0, page: 8,
    tactics: 'Two blade strikes, +4 to hit, 1d8 + 2 slashing each. Pack Tactics grants Advantage when a qualifying ally is adjacent to the target. A creature the brute drops to 0 HP also receives one failed death save.',
    traits: elfTraits, loot: noLoot,
    approaches: 'Separate it from its allies, hold a narrow opening, or cut off its advance. A captured brute’s willingness to talk is up to the DM.' },
  archer: { name: 'Winter Elf Archer', hp: 16, ac: 13, initiativeModifier: 0, page: 8,
    tactics: 'Bow +4, 100/240 ft., 1d8 + 2 piercing. DC 13 Constitution save or Poisoned for one hour. Fail by 5+ and also fall Unconscious while poisoned this way. Damage or an ally’s action to shake the target wakes them. Shortsword +4, 1d6 + 2 piercing.',
    traits: elfTraits, loot: noLoot,
    approaches: 'Break line of sight, approach through cover, or force the archer out of a side room. An ally can wake a downed target as described above.' },
  arcanist: { name: 'Winter Elf Arcanist', hp: 9, ac: 10, initiativeModifier: 0, page: 9,
    tactics: 'Spell save DC 12, spell attack +4. Dancing Lights and Mending at will. Darkness and Ice Knife once each per day. Club +2, 1d4 bludgeoning.',
    traits: elfTraits, loot: noLoot,
    approaches: 'Spread out against Ice Knife, avoid a narrow approach shrouded in Darkness, or pressure the caster to break Concentration.' },
  king: { name: 'The Winter King', hp: 161, ac: 13, initiativeModifier: 1, page: 9,
    tactics: 'Staff +9, 3d6 + 5 bludgeoning. Winter’s Judgement recharges on 5–6: 60-foot cone, DC 16 Wisdom save or 4d8 + 4 psychic and Stunned for up to 1 minute. Repeat the save at the end of each affected turn. Two legendary actions per round: First Frost deals 10 cold within 15 feet, or Elven Commander lets two nearby elves use their Reactions to attack.',
    traits: 'Resists cold and is immune to nonmagical weapon damage of the three physical types. Immune to Charmed, Frightened, and Poisoned. Magic Resistance, Immutable Form, and Shielded Mind. Innate magic uses DC 16 and +8 spell attack. See the PDF for his complete spell list.',
    loot: 'The module lists no reward or loot for defeating him. His staff is part of the encounter and has no recoverable magic-item entry.',
    approaches: 'Survive to dawn, break through with a distraction, or hurt him enough that he reconsiders. If the party tries a bargain or hands over Luka, adjudicate his response and the price. The book does not promise their safety.' },
  dollis: { name: 'Dollis (Commoner)', hp: 4, ac: 10, initiativeModifier: 0, page: 5,
    tactics: 'Optional fight only if the standoff turns violent. Use a standard Commoner as the module suggests. His first goal is to take Luka outside.',
    loot: 'The adventure names no loot for Dollis. There is no listed reward for killing him.',
    approaches: 'Talk him down, intimidate him into releasing Luka, or give him a credible defensive role. The module supports all three.' },
}

const roster = (...groups) => groups.map(([id, count]) => ({ ...winterCreatures[id], count }))
const encounter = (name, tactics, ...groups) => ({ name, tactics, roster: roster(...groups) })
const check = (when, name, dc, on_success, on_failure = '') => ({ when, check: name, dc, on_success, on_failure })
const move = (sceneId, when, requires) => ({ sceneId, when, requires })
const choice = (id, label, result, destination, suggested = false, sceneIds) => ({ id, label, result, destination, suggested, sceneIds })

const npcs = [
  { id: 'guildar', name: 'Guildar', role: 'Innkeeper', wants: 'Get the guests and his inn through the night.', personality: 'Practical, honest, and badly disposed toward threats.', voice_tip: 'Keep his sentences short. Give him something to fix while he talks.',
    reward: 'A heavy crossbow is under the bar, and a +1 Longsword is under his bed. These are his possessions. Ask to borrow them or decide whether taking them makes sense.',
    interactions: [
      choice('poachers', 'Ask about the poachers', 'Guildar drove them out. The rumors explain the party’s arrival but don’t explain the siege.'),
      choice('guildar-arms', 'Ask about his weapons', 'A successful DC 15 or DC 20 inquiry reveals the crossbow or sword, respectively. If the party asks to borrow one, decide based on their relationship.', null),
    ] },
  { id: 'furell', name: 'Furell', role: 'Royal guard', wants: 'Keep Luka alive and out of the attackers’ hands.', personality: 'Polite and guarded at first. His priority in combat is protecting Luka.',
    secret: 'He is Luka’s protector, rather than his father.',
    reward: 'There is no listed personal reward. His assistance protecting Luka is the concrete benefit.',
    interactions: [
      choice('prince-known', 'Learn Luka’s identity', 'DC 15 Investigation spots the lack of resemblance; DC 18 History identifies the prince and his guard. Furell also explains during the siege.'),
      choice('furell-guard', 'Ask him to protect the boy', 'Furell stays with Luka. Ask the players where the pair should shelter and who guards the route.', null, true),
    ] },
  { id: 'luka', name: 'Luka', role: 'Quiet traveler', wants: 'Stay close to Furell and get through the attack.', personality: 'Quiet and initially keeps to himself.',
    secret: 'Luka is a crown prince. The King accuses him, but the module supplies no proof of a specific wrong.',
    reward: 'The module gives no payment or magic item for rescuing Luka.',
    interactions: [
      choice('luka-hidden', 'Move Luka somewhere sheltered', 'Have the players choose the room and escort. Note his location before running a breach or hostage scene.', null, true),
      choice('luka-surrender', 'Consider surrendering Luka', 'Furell is likely to resist. If the party carries it out, decide what the King does with Luka and whether he honors his words. The module leaves this outcome to you.', null, true),
    ] },
  { id: 'dollis', name: 'Dollis', role: 'Traveling bard', wants: 'Save his own life and make money when he can.', personality: 'Talkative, sarcastic, and quick to bargain.',
    secret: 'He may try to surrender Luka to save himself.',
    reward: 'His stories are useful information. No item or payment is listed.',
    interactions: [
      choice('dollis-songs', 'Buy him a drink and ask about the hills', 'He can tell the group about a missing family, the poachers, and the legend of the Winter King. When relevant, he can explain the King’s weakness to dawn.'),
      choice('dollis-stand', 'Talk him into releasing Luka', 'If the party offers a credible way to survive or intimidates him into backing down, he releases Luka. Return to the defenses.', 'siege', false, ['betrayal']),
      choice('dollis-allied', 'Convince him to help fight', 'The module allows the party to recruit him. Ask what gives him the confidence to stay and what position the party gives him.', 'siege', false, ['betrayal']),
    ] },
  { id: 'soft', name: 'Soft Hands', role: 'Elderly tabaxi traveler', wants: 'Reach her sons and keep Luka safe.', personality: 'Kind, fond of stories, and frightened once the siege begins.',
    reward: 'No item reward is listed for rescuing her.',
    interactions: [
      choice('soft-protect', 'Ask her to sit with Luka', 'She can comfort him. Keep her away from physical defense and ask where the players will shelter her.', null, true),
      choice('soft-safe', 'Get her out of the hostage circle', 'If the party frees her, record the rescue. Decide whether the group falls back to the inn, escapes through the tunnel, or stays outside.', null, false, ['well']),
    ] },
  { id: 'king', name: 'The Winter King', role: 'Siege commander', wants: 'Take Luka before dawn and punish those who interfere.', personality: 'Starts with a demand. Becomes more willing to sacrifice his own elves as the night goes on.',
    reward: winterCreatures.king.loot,
    interactions: [
      choice('king-rebuffed', 'Refuse his demand', 'The siege continues. Give the party time to choose a defense before introducing optional pressure scenes.', 'siege', false, ['siege', 'hostage']),
      choice('king-withdrawal', 'Try to make him retreat', 'The module suggests inflicting enough harm that he reconsiders. It gives no HP threshold. Decide from the state of the fight and his remaining time.', 'dawn', false, ['last-stand']),
    ] },
]

function scene(id, title, chapterId, kind, page, floor, read, notes, options = {}) {
  return { id, title, chapterId, kind, page_start: page, page_end: page, floor, summary: '', read_aloud: read,
    dm_notes: notes, npcIds: [], encounters: [], checks: [], clues: [], rewards: [], if_players: [], leads_to: [], ...options }
}

export const wintersCrest = {
  id: 'winters-crest', title: 'The Winter’s Crest', credit: 'Adapted from Tib Winterfield’s The Winters Crest v1.3',
  ruleset: 'D&D 5.5e table rules · original adventure stat blocks', level_min: 5, level_max: 5,
  party_size: '3–5 characters', estimated_sessions: '1', manualPaths: true, npcs,
  overview: 'The party investigates poaching rumors at the High Inn as a snowstorm closes in. An attack reveals the real danger: the Winter King wants Luka, and sunrise will drive him away.',
  how_it_flows: 'Begin in the taproom, run the first assault, and deliver the Winter King’s ultimatum. Use the upstairs breach, betrayal, cellar incursion, fire, and hostage rescue as optional pressure scenes. Advance the clock only when time passes in play. End with the last stand or the result of the party’s escape plan.',
  hooks: ['Ask who sent the party to investigate the poachers and what they expect to find.'],
  prep_checklist: ['Read the source’s enemy blocks on PDF pages 8–9.', 'Ask each character’s Passive Perception and establish a marching order.', 'Decide who is carrying any borrowed gear and where Luka is sheltered.'],
  watch_outs: ['The King is far stronger than an ordinary level-5 foe. Remind the players that dawn, escape, and negotiation are possible.', 'The middle events can be reordered, combined, or skipped.'],
  chapters: [
    { id: 'arrival', title: 'Arrival', sceneIds: ['taproom', 'first-attack', 'siege'] },
    { id: 'pressure', title: 'Pressure on the inn', sceneIds: ['upstairs', 'betrayal', 'cellar', 'fire', 'hostage', 'well'] },
    { id: 'ending', title: 'Last stand', sceneIds: ['last-stand', 'dawn'] },
  ],
  scenes: [
    scene('taproom', 'The Quiet Before', 'arrival', 'social', 2, 'ground',
      'Snow brushes the shutters of the High Inn. Guildar sets a hot plate on your table while an elf tunes a lyre by the fire. Two travelers keep to themselves as the storm thickens outside.',
      'Let the characters compare what they know about the poaching reports. Use the NPC cards to get the party talking. Let the room feel safe before the entrance is breached.', {
        page_end: 3, npcIds: ['guildar', 'furell', 'luka', 'dollis', 'soft'],
        checks: [check('Investigate Guildar or ask him about his past', 'Persuasion or Investigation', '5 / 10 / 15 / 20',
          '5: bought and restored the inn. 10: travelers disappear in winter. 15: crossbow under the bar. 20: +1 Longsword under his bed.'),
        check('Look more closely at the two travelers', 'Investigation or History', '15 / 18', 'Investigation 15 notices they look unrelated. History 18 recognizes Luka and Furell.')],
        leads_to: [move('first-attack', 'When the table has met the guests.')],
      }),
    scene('first-attack', 'The First Attack', 'arrival', 'combat', 4, 'ground',
      'The door slams inward. Snow spills across the threshold behind three figures. An arrow is already on the string before anyone in the room has stood up.',
      'Use one of each winter elf type. Let the attackers withdraw once the fight turns against them. Guildar rushes for his crossbow, while Furell guards Luka.', {
        npcIds: ['guildar', 'furell', 'luka'],
        encounters: [encounter('Front-door raiders', 'Brute pressures the front line while the archer and arcanist use the entrance. Let survivors pull back.', ['brute', 1], ['archer', 1], ['arcanist', 1])],
        leads_to: [move('siege', 'When the first attackers pull back or are defeated.')],
      }),
    scene('siege', 'The Siege Begins', 'arrival', 'social', 4, 'ground',
      'More figures wait among the trees. A white giant steps far enough forward for you to see the staff in his hand. He calls for the boy and gives you one hour to surrender him.',
      'Set the one-hour ultimatum in the Siege tool when the demand is delivered. Use History or Dollis to tell the party dawn can save them. Ask what they barricade, where they shelter Luka, and how they plan to stay alive.', {
        npcIds: ['king', 'guildar', 'furell', 'luka', 'dollis', 'soft'],
        checks: [check('Identify the Winter King’s legend', 'History', '15', 'He hunts on the longest winter night and is banished at dawn.', 'Dollis can supply the information if needed.')],
        leads_to: [move('upstairs', 'If you want an upstairs breach.'), move('betrayal', 'If Dollis decides the defense won’t hold.'), move('cellar', 'If you want pressure from below.'), move('fire', 'If the attackers try to smoke them out.'), move('hostage', 'If Soft Hands is exposed.'), move('last-stand', 'When the King commits to the attack.')],
      }),
    scene('upstairs', 'A Noise Above', 'pressure', 'combat', 4, 'upper',
      'Glass ticks against the ceiling boards. A moment later, the floor above you creaks under the weight of someone moving carefully.',
      'Two archers and an arcanist enter through the upstairs windows. They use doors and rooms for cover. If the party notices late, adjudicate surprise using the table’s 5.5e initiative rule.', {
        checks: [check('Hear the windows break', 'Perception or Passive Perception', '13', 'The party can react to the upstairs breach.', 'The attackers gain a chance to set up unseen.')],
        encounters: [encounter('Upstairs breach', 'The archers step out from rooms to shoot. Keep the arcanist protected.', ['archer', 2], ['arcanist', 1])],
        leads_to: [move('siege', 'Return to the defenses when the breach is handled.')],
      }),
    scene('betrayal', 'Betrayal from Within', 'pressure', 'social', 5, 'ground',
      'Dollis pulls Luka against him. Steel flashes at the boy’s throat. Across the room, Furell draws his sword and tells everyone to hold still.',
      'If the party already secured Luka or won Dollis over, adapt the setup or skip this event. Dollis wants a way to live. Give the party room to bargain, threaten, disarm, or recruit him.', {
        npcIds: ['dollis', 'luka', 'furell'],
        encounters: [encounter('Dollis turns violent', 'Optional. Run only if the standoff actually becomes combat.', ['dollis', 1])],
        leads_to: [move('siege', 'After the players resolve the standoff.')],
      }),
    scene('cellar', 'In and Under', 'pressure', 'combat', 5, 'basement',
      'Something cracks outside. Then the sound comes from below: feet on stone, and metal scraping against the underside of the hatch.',
      'Decide whether the raiders wait with attacks ready at the interior hatch or burst up toward the bar. If the party tries to force the hatch shut again, the brute contests from below while ranged attackers use the gap.', {
        page_end: 6, checks: [check('Hear the outside hatch forced open', 'Perception', '15 (optional)', 'The party can prepare at the interior hatch.')],
        encounters: [encounter('Cellar raiders', 'Two archers and an arcanist support the brute at the hatch.', ['archer', 2], ['brute', 1], ['arcanist', 1])],
        leads_to: [move('siege', 'After the hatch is secured or the raiders driven back.'), move('well', 'If the party knows the tunnel route.', 'tunnel-known')],
      }),
    scene('fire', 'Smoke Them Out', 'pressure', 'exploration', 6, 'ground',
      'A thread of smoke slides from beneath a bedroom door. Then comes a pop from inside the room, and heat begins to seep into the hall.',
      'Choose a ground-floor bedroom and compare passive Perception. Ask who deals with fire, who moves the guests, and who watches for elven archers outside.', {
        checks: [check('How early they notice the fire', 'Passive Perception', '18 / 14 / 12 / 10',
          '18: reach it before it takes hold. 14: furniture burns but the room may be saved. 12: the room is lost but others may be saved. 10: fire has already spread upward and outward.')],
        leads_to: [move('siege', 'Once they contain it or abandon the room.'), move('last-stand', 'If this forces the final confrontation.')],
      }),
    scene('hostage', 'One for One', 'pressure', 'mixed', 7, 'ground',
      'The elves drag Soft Hands into the snow. From the darkness the King calls out: bring him the boy, or she dies in ten minutes.',
      'Use only if the elves can reach Soft Hands. Start her ten-minute deadline in the Siege tool. If Guildar lives, he can reveal a route from the basement to the well.', {
        npcIds: ['soft', 'guildar', 'king'],
        decisions: [choice('tunnel-known', 'Ask Guildar for another way out', 'Guildar reveals the secret cellar passage to the bottom of the well and its ladder.', 'well')],
        leads_to: [move('well', 'Rescue via the exposed approach.'), move('well', 'Use Guildar’s concealed passage.', 'tunnel-known'), move('siege', 'If the party stays inside.')],
      }),
    scene('well', 'The Well and Hidden Passage', 'pressure', 'combat', 7, 'basement',
      'Boots crunch near the well. Three elves stand around their prisoner. The wind offers enough cover for a whisper, but not for a prolonged fight.',
      'Place Soft Hands only if she was actually taken. If the party uses the tunnel, they can approach the ladder from below. Keep the elves in the treeline in mind if the party crosses open snow.', {
        npcIds: ['soft'],
        encounters: [encounter('Well guards', 'Three brutes guard the hostage. Other elves may respond if the party is seen. Add those reinforcements yourself only if they actually arrive.', ['brute', 3])],
        leads_to: [move('siege', 'If they return to defend the inn.'), move('dawn', 'If their escape plan buys enough time to survive until sunrise.')],
      }),
    scene('last-stand', 'Time’s Up', 'ending', 'combat', 7, 'ground',
      'The elves rush the openings all at once. A heavy crash shakes the wall. Through the dust and snow you hear the Winter King stepping into the inn himself.',
      'The objective is survival. Let the players use their preparations. Load the King, then add only surviving elves the DM chooses to commit. There is no fixed final wave count.', {
        npcIds: ['king', 'furell', 'luka'],
        encounters: [encounter('The Winter King', 'He can break through a wall. Spread out against his cone and adjudicate his two legendary actions manually.', ['king', 1])],
        leads_to: [move('dawn', 'When sunrise, escape, or the King’s retreat resolves the siege.')],
      }),
    scene('dawn', 'After the Longest Night', 'ending', 'social', 7, 'ground',
      'Pale light reaches the snow at the forest’s edge. For the first time since the door broke, no one outside is calling your names.',
      'Adapt the narration to the outcome. At dawn the King must go. Ask who survived, where Luka ended up, what happened to Soft Hands, and what the party does with anything it borrowed. The adventure leaves the outcome open and lists no automatic reward.', {
        npcIds: ['guildar', 'furell', 'luka', 'soft'],
      }),
  ],
}

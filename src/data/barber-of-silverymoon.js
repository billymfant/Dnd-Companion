import { adventure, route, decision, roll, npc, enemy, ambush, fight } from './adventure-package.js'

// The PDF prints NO stat blocks. It names monsters from Volo’s Guide to Monsters and the Monster Manual.
// hp / ac / initiative below are the standard book values quoted from memory — confirm them in your own books.
const BOOK = 'Stats are not printed in this PDF; numbers are the standard book values, so check your copy before play.'

const xvarts = (count, tactics, approaches) => enemy('Xvart', count, 7, 13, 2, `${tactics} ${BOOK} (Volo’s Guide)`, approaches)
const xvartWarlock = (count, tactics, approaches, loot) => enemy('Xvart Warlock of Raxivort', count, 22, 12, 2, `${tactics} ${BOOK} (Volo’s Guide; AC 15 with mage armor)`, approaches, loot)
const evilJooge = enemy('Evil Jooge (warlock of the archfey)', 1, 49, 11, 1, `Neutral evil hair clone of the barber. He would rather capture a client than kill one: chair manacles, the Mask of Laughing (Tasha’s hideous laughter, save DC 14), then the blow-dryer. ${BOOK} (Volo’s Guide; AC 14 with mage armor)`, 'He secretly plots against the hag, so he can be bargained with or turned on her. Keeping the strongest character out of the chair removes his best trick.', 'His own small evil comb (PDF page 6).')
const redcap = enemy('Redcap', 1, 45, 13, 0, `Evil Jooge’s gleeful assistant. Charges in with its iron boots and sickle and does not hold back. ${BOOK} (Volo’s Guide)`, 'It is fond of evil Jooge and technically serves the hag; it knows nothing of his plan to betray her, which players can use to split them.')

export const barberOfSilverymoon = adventure({
  id: 'barber-of-silverymoon',
  title: 'The Barber of Silverymoon',
  credit: 'DM adaptation of The Barber of Silverymoon by Jason Bradley Thompson',
  ruleset: 'D&D 5e adventure — the PDF names monsters from Volo’s Guide to Monsters and the Monster Manual but prints no stat blocks; hp/ac here are standard book values, check before play',
  level_min: 4, level_max: 6, estimated_sessions: '1–2',
  overview: 'People vanish at night in Silverymoon, and some come back dull-minded with superb haircuts. The trail leads to the kindly barber Jooge Nopsmoth, whose shop sits on top of an annis hag’s lair. The hag has caged a korred named Bezoar and uses his magical hair to breed an army of xvarts and two copies of Jooge, one good and one evil.',
  how_it_flows: 'Gather rumours in town, visit the barbershop by day or by night, then find a way below: the barber-chair trapdoor, the garden well, or the leech pit. Work down through the cellars and the Barbershop of Evil into the hair-choked caverns, free the prisoners, and deal with the hag who poses as the xvart queen “Xvartette”. The tone is whimsical horror, so let odd hair effects be funny.',
  hooks: [
    'The party arrives in Silverymoon and hears that people are disappearing at night. Some never return; others come home with no memory and a remarkable haircut.',
    'One character remembers passing Jooge’s barbershop on the way into the city.',
    'The adventure can be moved to any settlement you like.',
  ],
  prep_checklist: [
    'There is NO map in this PDF. Page 2 says the author’s walk-through map is a separate download; get it, or sketch the four levels (house, cellars, Barbershop of Evil, caverns) from the area descriptions on PDF pages 3–12.',
    'Have Volo’s Guide to Monsters and the Monster Manual to hand: annis hag, xvart, xvart warlock of Raxivort, redcap, banderhobb, boggle, darkling, korred, flail snail, grung, trapper, slithering tracker, swashbuckler, abjurer, warlock of the archfey, roper, mimic, swarms.',
    'Read the background on PDF pages 2–3 twice. There are three Jooges: the real one (prisoner in area 4C), good Jooge (day shift, iron tooth) and evil Jooge (night shift, warlock).',
    'Decide in advance whether the permanent transformations (Prismatic Coloring Machine on PDF pages 11–12, dyes and pomades on pages 8–9) will be permanent or temporary at your table. The PDF leaves that to you.',
    'Content note: the tone is comic, but there are severed heads, forced dentistry, captives eaten by a hag and a child in danger. Check your players are fine with that.',
  ],
  watch_outs: [
    'The hag’s lair (area 4J) holds forty-five xvarts, two xvart warlocks and the annis hag. A head-on fight is deadly; the adventure expects allies, flooding the caves, or killing the hag so the xvarts panic and flee.',
    'Good Jooge’s iron tooth lets the hag hear everything said near him. If the party snoops in the shop by day, a banderhobb comes for them that night.',
    'Pulling the hair out of the drain floods the lower caves. If the hag then seals the corridor, the real Jooge drowns in his cell (area 4C).',
    'The barber chair has a DC 22 escape and can separate one character from the party. Give the rest a quick way to follow so nobody sits out for long.',
  ],
  npcs: [
    npc('good-jooge', 'Good Jooge', 'Day-shift barber (a hair clone, neutral good commoner)', 'To cut hair well and look after his daughter. He knows nothing about the evil below.', 'Friendly, humble, distracted and forgetful (Wisdom 6, Charisma 15). Has an iron tooth he cannot explain.', 'A haircut, a shave, or battlefield surgery for 5 gp that restores 1d8 hit points once per day (price list on PDF page 4).', [
      decision('barber-ask-jooge', 'Question him about the disappearances', 'He honestly knows nothing; detect thoughts confirms it. A DC 10 Insight check notes he is distracted. Detect magic shows faint transmutation on him.'),
      decision('barber-ask-tooth', 'Ask about the iron tooth', 'He does not remember getting it and assumes he did his own dentistry. Detect evil and good shows the tooth is evil. The hag hears this conversation through it.'),
      decision('barber-get-haircut', 'Have him cut a character’s hair', 'A fine haircut at the listed price. If the hag sends the banderhobb, it uses the cut hair to find the party and surprise them.', 'banderhobb-night'),
    ]),
    npc('mops', 'Mops Nopsmoth', 'Jooge’s eight-year-old daughter', 'Her real father back. She senses that something is wrong with him.', 'Lonely and sad, plays alone in her room or the garden. Opens up to a gentle, non-threatening adventurer.', 'Key clues about the two Jooges and the voices at night.', [
      decision('barber-befriend-mops', 'Win her trust', 'She says her father sometimes has an iron tooth (absent-minded) and sometimes does not (cruel and bad-tempered), and that she hears a strange language downstairs late at night.'),
      decision('barber-ask-wallace', 'Ask about her friend Wallace', 'Wallace is a boggle. He will not betray the hag directly, but he fears she will eat Mops and will die helping the girl escape if anyone threatens her.'),
    ]),
    npc('darklings', 'The Darkling Moneylenders', 'Short, cloaked criminal lenders', 'Profit. They already sold Jooge’s debt and have no stake in him now.', 'Secretive, businesslike, met only through quiet inquiries.', 'One or two can be hired as mercenaries for 100 gp each per day.', [
      decision('barber-ask-debt', 'Ask who bought the debt', 'A rich, beautiful human woman who never gave her name. Every one of her teeth was false and made of iron.'),
      decision('barber-hire-darklings', 'Hire them as muscle', 'One or two darklings join for 100 gp each per day. The PDF offers this only if you think the party needs help.'),
    ]),
    npc('evil-jooge', 'Evil Jooge', 'Night-shift barber, warlock of the archfey (a hair clone)', 'To perfect his forbidden barbering experiments, and one day to get rid of the hag before she gets rid of him.', 'Charming, obsessive and thrilled by every new head of hair. Pretends to care only about his work.', 'His notebook, his evil comb, and possibly a temporary alliance against the hag.', [
      decision('barber-sit-in-chair', 'Accept a seat in his chair', 'He presses a hidden button: the armrests become manacles, the trapdoor opens and the chair slides to the cellars with him close behind. DC 22 Athletics to break free.', 'guard-room'),
      decision('barber-turn-jooge', 'Offer to help him against the hag', 'The PDF says he secretly plots against Errevastica. How far he goes along with the party is your call; he remains evil and self-serving.', undefined, true),
    ]),
    npc('real-jooge', 'The Real Jooge Nopsmoth', 'The original barber, a prisoner in the caverns', 'First, to know Mops is safe. Second, to free his friend Bezoar.', 'Horrified and exhausted; he knows everything that has happened.', 'The eternal friendship of Jooge and Mops, and free haircuts for life.', [
      decision('barber-rescue-jooge', 'Pull him out of the oubliette', 'He explains the whole plot and begs the party to check on Mops and free Bezoar.'),
      decision('barber-jooge-explains', 'Bring him to Bezoar', 'If he and the party carefully explain the situation, the korred calms down and agrees to help defeat the hag.', 'korred-prison'),
    ]),
    npc('bezoar', 'Bezoar the Korred', 'Caged fey whose hair fuels the hag’s plot', 'Out of the cage, his hair cut free, and revenge. He believes Jooge betrayed him.', 'Ill-tempered at the best of times and now furious. Chaotic neutral: he promises anything and feels no duty to keep his word.', 'A powerful ally against the hag, but only if he is calmed down.', [
      decision('barber-free-bezoar', 'Break the cage', 'Dispel magic, DC 20 thieves’ tools, or one blow of 12 or more damage opens it. His hair must then be cut before he can leave. Without the real Jooge’s explanation he storms off at the first chance.'),
    ]),
    npc('two-llamas', 'Two Llamas Running', 'Tabaxi swashbuckler from Maztica, prisoner', 'Out of the pit and a weapon in her hand.', 'Chaotic good, proud and grateful. She resisted the blow-dryer’s memory wipe.', 'Fights the xvarts alongside the party (swashbuckler stats plus tabaxi traits, PDF page 10).', [
      decision('barber-free-llamas', 'Free her and lend a weapon', 'She joins the fight against the xvarts. She asks to borrow a spare rapier or dagger; otherwise she uses her claws.'),
    ]),
    npc('bernadette', 'Bernadette', 'Abjurer of the Arcane Brotherhood, prisoner', 'Her freedom and her spellbook, which the hag keeps in her lair.', 'Neutral, practical, true to her word. She can still cast cantrips.', '100 gp per character within a month, and she has the machine safely removed.', [
      decision('barber-free-bernadette', 'Free her from the pit', 'She promises a reward and keeps the promise. Evil Jooge learned the secrets behind the Prismatic Coloring Machine from her.'),
    ]),
    npc('errevastica', 'Errevastica (“Xvartette”)', 'Annis hag disguised as a 10-foot purple xvart queen', 'An xvart army to spread evil through Silverymoon, and its citizens and children to eat.', 'Regal and adored in disguise, cruel and hungry underneath. Keeps a wary eye on evil Jooge.', 'Her hoard and the full-sized evil comb.', [
      decision('barber-unmask-hag', 'Expose her true form to the xvarts', 'The PDF says the xvarts have no idea what she really is and would likely flee in panic if they saw it. It only describes this happening on her death; breaking the disguise earlier is your call.', undefined, true),
    ]),
  ],
}, [
  ['town', 'Rumours in Silverymoon', [
    ['rumours', 'Strange Haircuts', 'social', 3, 'Silverymoon is uneasy. People whisper that neighbours vanish after dark, and that the ones who come back remember nothing and wear the finest haircuts anyone has seen.', 'Start here. Let the party hear the rumours, then have one character recall Jooge’s barbershop near the city gate. Neighbours say Jooge Nopsmoth is a good father and an expert barber-surgeon who is hopeless with money, takes small loans he always repays, and lately sells metal sculptures shaped like locks of hair. Six months ago he bought a rare flail snail to make hair dyes, and around then he replaced one of his teeth with an iron one. Short cloaked figures were seen near the shop for a while but not for months.', {
      clues: ['Returned victims all have cropped, coloured, beautifully styled hair.', 'Jooge sells steel “sculptures” shaped like locks of hair.', 'Jooge has an iron tooth, an odd choice over gold or porcelain.', 'Cloaked figures hung around the shop some months ago.'],
      if_players: [
        { situation: 'They ask why nobody else has connected the barbershop to the disappearances.', response: 'The PDF says not to worry about it; this is a whimsical adventure. A shrug and “folk here trust Jooge” is enough.' },
        { situation: 'Nobody has a guild artisan or entertainer background.', response: 'Any decent roleplayed conversation with a townsperson earns the same information. No roll is called for.' },
      ],
      dm_tip: 'Give out the clues freely; the fun of this adventure is below the shop, not in the investigation.',
      leads_to: [route('darklings', 'Ask about Jooge’s money and the cloaked figures.'), route('shop-day', 'Visit the barbershop in daylight.'), route('night-shift', 'Watch or visit the shop after dark.')],
    }],
    ['darklings', 'Following the Money', 'social', 3, 'After a few quiet questions in the wrong sort of tavern, you are led to a dim back room where small figures wait, wrapped head to toe in dark cloth.', 'Characters with a charlatan, criminal or urchin background, or anyone who roleplays further inquiries, learn Jooge borrowed 10,000 gp from criminals to buy the snail. The lenders are darklings. They say they failed to collect and sold the debt to a beautiful, rich human woman whose teeth were all iron (the hag in disguise). This scene is optional.', {
      npcIds: ['darklings'],
      clues: ['Jooge owed 10,000 gp.', 'The debt was sold to a nameless woman with a full set of iron teeth.'],
      leads_to: [route('shop-day', 'Go to the barbershop by day.'), route('night-shift', 'Go to the barbershop at night.')],
    }],
  ]],
  ['shop', 'Jooge’s Barbershop', [
    ['shop-day', 'The Barbershop by Day · Areas 1C–1D', 'social', 4, 'A gnome statue by the door holds a sign reading “Open”, and a string of teeth hangs in the window. Inside, a cheerful barber looks up from his chair between a sink, a fireplace and a wall of mirrors.', 'This is good Jooge, a harmless clone who truly knows nothing. The secret trapdoor under the barber chair is barred from below in daytime. Everything said near him is overheard by the hag through his iron tooth; if she hears snooping she sends a banderhobb after the party that night. Prices are on PDF page 4.', {
      npcIds: ['good-jooge'],
      checks: [
        roll('Reading good Jooge', 'Wisdom (Insight)', '10', 'He is honest but oddly distracted and absent-minded.'),
        roll('Searching the room for the trapdoor', 'Wisdom (Perception)', '21', 'A trapdoor is hidden under the barber chair.'),
        roll('Forcing the barred trapdoor by day', 'Strength (Athletics)', '23', 'The bar breaks and the stair to the cellars is open.', 'It holds. The noise is heard below.'),
      ],
      clues: ['Detect magic: faint transmutation aura on Jooge that only a wish can break (it would turn him back into a pile of hair).', 'Detect evil and good: the iron tooth is evil.'],
      if_players: [
        { situation: 'They attack or tie up good Jooge.', response: 'He is a frightened commoner and innocent. Mops is upstairs and neighbours know him well; remind the players he detects as truthful.' },
        { situation: 'They pull out the iron tooth.', response: 'The PDF does not cover this. A fair ruling: the hag stops hearing through him, and she certainly knows something is wrong.' },
      ],
      dm_tip: 'Note secretly whether the players said anything suspicious in front of Jooge, and whether anyone got a haircut. Both matter tonight.',
      leads_to: [route('garden-well', 'Look around the back garden and the well.'), route('mops-room', 'Go upstairs to the family rooms.'), route('guard-room', 'Break open the trapdoor and take the stair down.'), route('banderhobb-night', 'Night falls after the party snooped within earshot of the tooth.'), route('night-shift', 'Come back three hours after dusk.')],
    }],
    ['garden-well', 'Garden, Well and Storeroom · Areas 1A, 1B, 1E', 'exploration', [3, 4], 'Geraniums and herbs crowd a small back garden around an old stone well. Something large with a glittering shell and a crown of club-tipped tentacles edges away from you between the flowerbeds.', 'The flail snail is mostly tame and avoids strangers, but attacks if touched or cornered; only Jooge and Mops know the song that calms it. The well drops 20 feet to water and is a back way into the cellars. The cluttered storeroom behind the shop holds wine, mandrake root, laudanum and tools, plus a hole in the floor to the leech pit that only a Small or smaller creature can climb down. At night four xvarts hide in the storeroom.', {
      checks: [roll('Climbing down or up the well without a rope', 'Strength (Athletics)', '15', 'The character reaches the water or the top safely.', 'No result is printed; a slip into the water 20 feet below is a fair ruling.')],
      encounters: [fight('Cornered flail snail', 'Only fights if touched or cornered. It is a pet, not a guard.', enemy('Flail Snail', 1, 52, 16, -3, `Lashes out with its flail tentacles and its shell can turn spells back on casters. ${BOOK} (Volo’s Guide)`, 'Leave it alone and it leaves you alone. Mops or the real Jooge can sing it calm.', 'Its secretions make brilliant dyes; no price is given.'))],
      dm_tip: 'If the players seem keen to fight the snail, tell them plainly that it is backing away and looks like somebody’s pet.',
      leads_to: [route('well-bottom', 'Climb down the well, or send a Small character down the storeroom hole.'), route('shop-day', 'Return to the shop.'), route('mops-room', 'Go upstairs.')],
    }],
    ['mops-room', 'Upstairs · Areas 1F–1H', 'social', [4, 5], 'Above the shop is a tidy kitchen and two bedrooms. In the back one, a small girl sits among beautiful toys, talking quietly to someone you cannot see.', 'The kitchen is ordinary. Jooge’s room has his clothes, his savings and a portrait of him with Mops and his late wife Giselle. Mops is eight and sad; a friendly, non-threatening character can win her confidence with roleplay (no DC is given). Her “imaginary” friend Wallace is a boggle the hag has bullied into keeping Mops distracted. He will not betray the hag directly but protects Mops with his life.', {
      npcIds: ['mops'],
      clues: ['Father with the iron tooth is forgetful; father without it is cruel.', 'Voices speak a strange language (Abyssal) downstairs late at night.'],
      rewards: ['Jooge’s life savings: 13 gp and 35 sp (taking it is theft from an innocent man).'],
      if_players: [
        { situation: 'They want to take Mops somewhere safe.', response: 'A kind idea the PDF does not forbid. Wallace follows, and good Jooge will be confused and worried when he notices.' },
        { situation: 'Someone frightens or threatens Mops.', response: 'Wallace the boggle uses his powers to help her escape, even if it kills him.' },
      ],
      dm_tip: 'Play Mops gently and let her clue land clearly: there are two fathers.',
      leads_to: [route('shop-day', 'Go back down to the shop.'), route('garden-well', 'Go out to the garden.'), route('night-shift', 'Wait in the house until night.')],
    }],
    ['banderhobb-night', 'The Banderhobb', 'combat', 4, 'Later that night, wherever you are resting, the shadows in the corner thicken into something huge, squat and wide-mouthed.', 'Run this only if the hag overheard the party snooping near good Jooge. She summons a banderhobb and orders it to deal with them that night. If a character had a haircut from Jooge, it tracks them by the hair and surprises them. If not, you may give them some warning as it stalks them.', {
      encounters: [fight('Banderhobb hunter', 'It surprises the party if it has a lock of a character’s hair.', enemy('Banderhobb', 1, 84, 15, 1, `Grabs a victim with its tongue, swallows them and tries to step away through shadow. ${BOOK} (Volo’s Guide)`, 'Focus damage to free a swallowed friend, keep lights burning, and stay close together.'))],
      clues: ['A wad of freshly cut hair on the creature points straight back at the barbershop (your own addition if the players need a nudge).'],
      dm_tip: 'A swallowed character is frightening for new players; remind them that hurting the monster is how you get a friend out.',
      leads_to: [route('night-shift', 'Go to the barbershop that same night.'), route('shop-day', 'Return to the shop in the morning.'), route('garden-well', 'Sneak in through the garden well.')],
    }],
    ['night-shift', 'The Night Shift · Areas 1D–1E', 'mixed', 4, 'Three hours after dusk the “Closed” sign turns to “Open” and lamplight spills into the street. The barber inside looks just like Jooge, but his smile is far too eager.', 'Good Jooge closes at dusk and goes to bed. Evil Jooge comes up from below and runs the shop until dawn with four xvarts hidden in the storeroom, who come out only if he is attacked or calls. He tries to get the toughest-looking character into the chair, then triggers the manacles and the trapdoor: the chair slides down to the cellar stair with him behind it, and he bars the door again. He then calls the xvarts on the others before heading down.', {
      npcIds: ['evil-jooge'],
      checks: [roll('Breaking free of the chair’s manacles', 'Strength (Athletics)', '22', 'The character tears free.', 'Still restrained; the character cannot use their hands.')],
      encounters: [ambush('Night shift ambush', 'Evil Jooge wants captives, not corpses. The xvarts burst from the storeroom on his call.', evilJooge, xvarts(4, 'Hide in the storeroom snacking on leeches, then swarm whoever is not in the chair.', 'They are cowards; dropping a couple quickly or cowing them may end it.'))],
      clues: ['This Jooge has no iron tooth.'],
      if_players: [
        { situation: 'Nobody will sit in the chair.', response: 'Evil Jooge flatters, offers a discount, then loses patience and calls the xvarts. The trapdoor is not barred at night once he has opened it.' },
        { situation: 'A character is dropped alone into the cellars.', response: 'Let the rest follow quickly through the trapdoor after the fight (or force it, DC 23 Athletics if he barred it) so the captive is not alone for long.' },
      ],
      dm_tip: 'Getting captured is a fun way into the dungeon, not a failure. Tell the captured player what they see on the way down.',
      leads_to: [route('guard-room', 'Go down through the trapdoor under the chair.'), route('evil-barbershop', 'A captured character is wheeled straight to the Barbershop of Evil.'), route('garden-well', 'Retreat and try the well instead.')],
    }],
  ]],
  ['cellars', 'The Cellars', [
    ['well-bottom', 'Bottom of the Well and Leech Pit · Areas 2A–2B', 'mixed', 5, 'The well water is cold and black, and it is full of long, thick strands of dark hair that all trail down toward something round at the bottom.', 'The well is 40 feet deep with the lower 20 feet flooded from the river. The hair is living korred hair clogging a drain. Cutting it turns the cut strands into the cutting material (steel, usually), and any attempt to cut it or open the drain makes it attack. A water-filled side channel behind a grill links to the leech pit under the storeroom (Small creatures only) and, through a brass hatch, to the washing station in the Barbershop of Evil. Clearing the drain floods the caverns: see PDF pages 5 and 10 before you allow it.', {
      checks: [roll('Removing a channel grill or opening the hatch to area 3A', 'Dexterity with thieves’ tools', '18', 'The way is open.', 'It stays shut.')],
      encounters: [
        fight('Living hair in the drain', 'Attacks only if someone cuts the hair or tries to open the drain.', enemy('Mass of Korred Hair (as roper)', 1, 93, 20, -1, `Use the roper from the Monster Manual, but each tendril hit deals 7 (1d6 + 4) bludgeoning and it has no bite. Fights underwater at the bottom of the well. ${BOOK}`, 'Do not cut it and it stays asleep. One dose of Knygathin’s capable conditioner (area 3G) kills it outright.')),
        fight('Leech pit', 'Only if someone enters the disused well under the storeroom.', enemy('Swarm of Leeches (as swarm of insects)', 1, 22, 12, 1, `Swimming speed 10 feet and no other movement. ${BOOK} (Monster Manual)`, 'Stay out of the water, or burn or blast the swarm from above.')),
      ],
      if_players: [
        { situation: 'They hack at the hair with swords.', response: 'The severed strands turn to steel and the mass comes alive and attacks. Let them realise that pulling, not cutting, is how you move this hair.' },
        { situation: 'They kill the hair and clear the drain.', response: 'River water pours down into the caverns. Go to the drain scene and read the flooding rules on PDF page 10; the real Jooge may drown.' },
      ],
      dm_tip: 'Underwater fights are fiddly. If it gets confusing, simply give swimmers without a swim speed disadvantage on weapon attacks.',
      leads_to: [route('evil-barbershop', 'Open the brass hatch into the washing station.'), route('garden-well', 'Climb back up.'), route('caverns', 'Clear the drain and follow the flood down (dangerous).')],
    }],
    ['guard-room', 'Stair and Guard Room · Areas 2C–2D', 'combat', 5, 'A narrow stair with a groove worn down its middle descends from the shop into a cellar lit by one lantern. Small blue-skinned figures look up from their dice, and one lunges for a rope of dark hair hanging from the ceiling.', 'Eight xvarts are always on guard here and attack intruders. If four or more die, the rest flee down to the Barbershop of Evil. The bell pull is the korred’s own hair: when it is yanked he shouts in pain far below and the xvarts guarding him know intruders are coming.', {
      encounters: [fight('Xvart guards', 'One xvart goes for the hair bell pull. Survivors flee downstairs once four are dead.', xvarts(8, 'Mob one target and rely on numbers.', 'Stop the xvart at the bell pull first. Kill four and the rest run.'))],
      if_players: [{ situation: 'They cut the bell pull.', response: 'It is korred hair, so the cut end turns to the metal of the blade. The alarm can no longer be rung from here.' }],
      dm_tip: 'Decide now whether the alarm was rung; it changes how ready the lower guard post is.',
      leads_to: [route('evil-barbershop', 'Continue down to the second cellar level.'), route('night-shift', 'Go back up the stair to the shop.')],
    }],
  ]],
  ['evil-shop', 'The Barbershop of Evil', [
    ['evil-barbershop', 'Barbershop of Evil · Areas 3–3D', 'mixed', [5, 7], 'Three barber chairs stand on rails in a lantern-lit cellar whose walls bristle with combs, razors and far worse. Black hair creeps out of the floor grates, and a row of varnished heads models the latest styles.', 'Evil Jooge is here by day and whenever he has a captive, with his redcap assistant and 1d4 xvarts sweeping up. He treats captives as clients: wash and cut here (roll on the Random Haircuts table, PDF page 6), then dye, pomade and blow-dry, or dental work if they are bald. In a fight the xvarts open the brass trapdoor of the 20-foot rot grub pit and try to shove characters in. Two of the display heads wear “ultimate wigs”, which are mimics that only attack if attacked or once worn. Details of the evil comb, the dental gadgets and the wigs are on PDF pages 6–7.', {
      npcIds: ['evil-jooge'],
      encounters: [
        fight('Evil Jooge’s salon', 'Evil Jooge is present by day or when he has a captive; at night he is upstairs. Xvarts push people toward the rot grub pit (area 3B).', evilJooge, redcap, xvarts(4, 'Roll 1d4 for how many are here. They open the pit trapdoor and shove.', 'Stay away from the pit edge; they scatter if their betters fall.')),
        fight('Rot grub pit', 'Only for a character pushed or fallen into the 20-foot pit.', enemy('Swarm of Rot Grubs', 1, 22, 8, -2, `Burrows into anyone in the pit. ${BOOK} (Volo’s Guide)`, 'Haul the victim out fast; fire on the wound is the usual cure. See the swarm entry in Volo’s Guide.')),
        fight('The ultimate wigs', 'Dormant unless attacked, or 1d20 hours after being put on a head, when the mimic gets a free attack with advantage.', enemy('Mimic (ultimate wig)', 2, 58, 12, 1, `Flows over its wearer and tries to eat them. ${BOOK} (Monster Manual)`, 'Leave the heads alone. Do not let anyone wear a wig.')),
      ],
      rewards: ['Evil Jooge’s evil comb (PDF page 6).', 'Mask of Laughing, Drill of the Slender Willow, Drill of the Mighty Oak and a selection of monster teeth (PDF page 7).', 'Shortswords, daggers and tools from the walls.'],
      if_players: [
        { situation: 'A captured character is being “styled”.', response: 'Play it for laughs: roll a d3 for how many styles, then d20s on the haircut table. If he uses his evil comb, the hair comes alive (rules on PDF pages 6–7).' },
        { situation: 'They try to talk evil Jooge round.', response: 'He fears the hag will turn on him and secretly plots against her. He may point the party at her, but he never stops being evil.' },
      ],
      dm_tip: 'This room has a lot of toys. You do not need to use them all; pick the comb or the mask and keep the fight moving.',
      leads_to: [route('dye-room', 'Open the door to the colour room, or look at the blow-dryer.'), route('pomade-room', 'Open the door the black hair grows out from under.'), route('guard-room', 'Go back up the stair.'), route('well-bottom', 'Leave through the brass hatch into the well channel.')],
    }],
    ['dye-room', 'Dye Room and Blow-Dryer · Areas 3E–3F', 'exploration', [7, 8], 'Candlelight glints on hundreds of bottles in every colour. Three bright little frog-folk rattle the bars of hanging cages and croak urgently at you.', 'The caged grungs (green, blue, purple) speak no Common. If freed they attack the party’s nearby enemies for one round, then flee without thanks. Among ordinary dyes are several magical ones, and evil Jooge’s notebook, which vaguely describes a Prismatic Coloring Machine on the lowest level. Outside the room stands the blow-dryer, a magical furnace with four settings (Dry, Wipe, Bake, Burn) that explains the victims’ lost memories. Read the exact dye effects and dryer settings from PDF page 8.', {
      checks: [
        roll('Detaching the blow-dryer hose to use as a flamethrower', 'Dexterity', '15', 'The hose comes free and reaches 30 feet from the furnace; firing it is an action.', 'It stays attached.'),
        roll('A client under the “Wipe” or “Bake” setting', 'Wisdom saving throw', '17', 'The client keeps their memories.', 'Trance for 1d4 hours and the last 24 hours are forgotten for good. Bake also deals 3 (1d6) fire and lowers Wisdom by 1d6.'),
        roll('Each round under the “Burn” setting (3 rounds)', 'Constitution saving throw', '17', 'Half damage.', '28 (8d6) fire damage.'),
      ],
      clues: ['The notebook mentions a machine for “the world’s purest colours” kept in the lowest level.', 'The “Wipe” setting is why returned victims remember nothing.'],
      rewards: ['Green grung dye “LIFT” (4 doses), blue grung dye “LOUD” (3 doses), purple grung dye “LUSH” (4 doses).', 'Invisible dye (4 doses) and color remover (5 doses).', 'Evil Jooge’s notebook of experiments.'],
      if_players: [{ situation: 'They free the grungs.', response: 'The grungs fight the party’s enemies for exactly one round if any are near, then hop away. They do not attack the party.' }],
      dm_tip: 'Players love trying the dyes. Let them, and read out the effect from page 8 with a straight face.',
      leads_to: [route('evil-barbershop', 'Return to the main salon.'), route('pomade-room', 'Cross to the oil and pomade room.')],
    }],
    ['pomade-room', 'Oil and Pomade Room · Area 3G', 'mixed', [8, 9], 'Shelves of jars and tins line a candlelit room, but it is hard to look at them: the floor and ceiling are matted with black hair that thickens around a rough stair leading down.', 'This is the way to the caverns. When any Small or larger non-evil creature starts down the stairs, the mass of hair above the entrance drops and attacks as a trapper. Severed hair turns into whatever cut it. Searching the shelves finds magical pomades; one dose of Knygathin’s capable conditioner kills this trapper outright, kills the hair in the well, tames evil hair, or ends a hair-tentacle attack in the caverns. Item details are on PDF page 9.', {
      encounters: [fight('Hair over the stairs', 'Drops on the first non-evil creature of Small size or larger to use the stairs.', enemy('Mass of Korred Hair (as trapper)', 1, 85, 13, 0, `Smothers and crushes whoever it lands on. ${BOOK} (Volo’s Guide)`, 'Search the shelves before using the stairs: a single dose of the conditioner kills it without a fight.'))],
      rewards: ['Knygathin’s capable conditioner (3 doses).', 'Medusa oil (1 dose) — dangerous to its user, read PDF page 9.', 'Permanent gel (2 doses) — washing or cutting it out summons a slithering tracker after 1 hour.'],
      if_players: [{ situation: 'They head straight for the stairs without looking around.', response: 'Describe the hair overhead shifting as they approach. That is a fair warning before it drops.' }],
      dm_tip: 'Make sure the players learn what the conditioner does (the label says “For Unruly Hair”); it is their best tool in the caverns and you have only three doses to track.',
      leads_to: [route('caverns', 'Take the stone stairs down.'), route('evil-barbershop', 'Go back to the salon.'), route('dye-room', 'Visit the dye room.')],
    }],
  ]],
  ['caves', 'The Xvart Caverns', [
    ['caverns', 'The Hair-Filled Caves · Area 4', 'exploration', 9, 'The stair ends in rough, pitch-dark caves that stink of wet hair. Cords of it as thick as your arm run along every wall, and when you watch for a moment you see them slowly coil.', 'This is the hub of the lowest level; the caves are unlit. The hair here is Bezoar’s, made evil by the comb. It cannot attack by itself, but the hag, evil Jooge or any xvart warlock can spend a bonus action to make it strike as Evard’s black tentacles (no concentration, 1d6 rounds, one set at a time, recharge on a 6). Burning hair smoulders, and unless put out the smell alerts every inhabitant in 2d6 rounds. Read “Hair Clones” on PDF page 9: hair torn by hand, tooth or nail becomes an evil duplicate of whoever tore it.', {
      clues: ['Hair cut with a blade becomes that blade’s metal.', 'Hair torn by a living creature’s hands or teeth becomes an evil copy of that creature (only weak creatures copy fully; stronger ones yield an 8-hit-point lookalike).'],
      if_players: [
        { situation: 'They set fire to the hair.', response: 'It keeps burning slowly. Roll 2d6: after that many rounds the whole level is on alert unless they put it out.' },
        { situation: 'A character tears at the hair with bare hands.', response: 'If the amount is about their own size, an evil duplicate with no class levels and at most 8 hit points forms. Only a wish undoes it.' },
      ],
      dm_tip: 'With no map in the PDF, tell the players plainly which passages they can choose from here so nobody gets lost.',
      leads_to: [route('drain-cells', 'Follow the dripping sound toward the wettest caves.'), route('korred-prison', 'Follow the hair to where it is thickest.'), route('side-cells', 'Explore the side caves, pits and the bone-decked temple.'), route('machine', 'Head for the pulsing rainbow glow.'), route('hag-lair', 'Go toward the noise of many voices.'), route('pomade-room', 'Climb back up the stairs.')],
    }],
    ['drain-cells', 'The Drain and the Oubliettes · Areas 4A–4C', 'mixed', [9, 10], 'Water drips into a mouldy pool beneath a brass drain choked with gloppy hair. Further along the tunnel, two pits open in the floor, and from one of them a weak voice calls out.', 'The first 30-foot pit holds only bones. The second holds the real Jooge Nopsmoth, who knows the whole story. Cutting the hair in the drain just plugs it tighter with metal, but simply pulling it unclogs it and looses a torrent that floods the lower caves. The hag and xvarts panic at first; then, unless distracted, she seals this corridor with a wall of hair turned to iron, and the real Jooge drowns if he is still in his pit.', {
      npcIds: ['real-jooge'],
      checks: [roll('Caught in the torrent when the drain is unclogged', 'Strength saving throw', '15', 'The creature holds its ground.', '14 (4d6) bludgeoning damage, pushed 10 to 40 feet down the tunnel and knocked prone.')],
      clues: ['The real Jooge explains the hag, the comb, Bezoar and the two clones.'],
      if_players: [
        { situation: 'They want to flood the caves on purpose.', response: 'It works and causes panic below, which is a real advantage. Make sure they have Jooge out first, and remember the other prisoners sit in pits too.' },
        { situation: 'They have no rope for the 30-foot pit.', response: 'The PDF gives no climb DC here. Lowering hair cords, clothing or a strong character’s arm is fine; do not let a missing rope stall the rescue.' },
      ],
      dm_tip: 'Rescuing Jooge first makes everything else easier, because he is the only one who can calm Bezoar.',
      leads_to: [route('korred-prison', 'Take the real Jooge to his friend Bezoar.'), route('caverns', 'Return to the main caves.'), route('hag-lair', 'Flood the caves and press on to the lair.')],
    }],
    ['korred-prison', 'The Korred’s Prison · Areas 4D–4E', 'combat', 10, 'An iron cage swings from the cavern roof. Inside it a hairy little figure rages and stamps at the air, and from his head and beard pours the river of black hair that fills this whole place.', 'Eight xvarts and one xvart warlock guard Bezoar. On seeing intruders, one xvart runs to warn the hag while the rest attack; if the bell pull was rung upstairs they are already expecting trouble. The cage and its magic keep Bezoar weak because his feet cannot touch the ground. Once out, his hair must be cut to free him. He thinks Jooge betrayed him and will storm off unless the real Jooge and the party carefully explain; then he agrees to help against the hag.', {
      npcIds: ['bezoar', 'real-jooge'],
      checks: [roll('Opening Bezoar’s cage', 'Dexterity with thieves’ tools', '20', 'The cage opens and Bezoar drops free.', 'It stays locked. Dispel magic or one blow dealing 12 or more damage also breaks it.')],
      encounters: [fight('Guard post', 'One xvart sprints for the lair to fetch “Xvartette”. The warlock can command the hair to attack as Evard’s black tentacles.', xvarts(8, 'Seven fight while one runs for help.', 'Stop the runner. A dose of conditioner ends the hair tentacles.'), xvartWarlock(1, 'Hangs back, casts, and uses a bonus action to set the hair on the party.', 'Drop him first to shut off the tentacles.'))],
      if_players: [
        { situation: 'They free Bezoar without the real Jooge present.', response: 'He may promise anything to get loose, then leaves at the first opportunity. He is chaotic neutral and feels no obligation.' },
        { situation: 'They cut his hair with a blade.', response: 'That is exactly what is needed; the cuttings turn to steel. Tearing it by hand instead would create clones.' },
      ],
      dm_tip: 'If the runner escapes, have the hag’s forces arrive a few rounds later rather than at once, so the players feel the clock without being crushed.',
      leads_to: [route('hag-lair', 'March on the lair, with or without Bezoar.'), route('side-cells', 'Look for the other prisoners first.'), route('drain-cells', 'Fetch the real Jooge to calm Bezoar.'), route('caverns', 'Fall back to the main caves.')],
    }],
    ['side-cells', 'Prisoners and the Temple · Areas 4F, 4G, 4I', 'mixed', [10, 12], 'Side passages lead to more pits in the floor, and to a cave hung with skulls where a stained altar stands before a leering idol.', 'One 30-foot pit holds Two Llamas Running, a tabaxi swashbuckler who will gladly fight xvarts if freed. Another holds Bernadette, an abjurer of the Arcane Brotherhood who has only cantrips without her spellbook (it is in the hag’s hoard). The temple of Raxivort usually has eight xvarts and an xvart warlock who was the tribe’s priest before “Xvartette” took over; he resents her but is too afraid to rebel. Two Llamas’s extra traits are on PDF page 10.', {
      npcIds: ['two-llamas', 'bernadette'],
      encounters: [fight('Temple of Raxivort', 'The warlock priest presides over sacrifices here with eight followers.', xvarts(8, 'Defend the altar and their priest.', 'Without the hag present they are their usual cowardly selves.'), xvartWarlock(1, 'Casts from behind the altar and can set the cavern hair on intruders.', 'He bears a grudge against the hag; a clever party might exploit it.', 'In a pouch under his kilt: 75 gp, 300 cp and three rubies worth 150 gp each.'))],
      decisions: [decision('barber-priest-grudge', 'Play on the priest’s grudge against “Xvartette”', 'The PDF says he alone resents the hag but is afraid to rebel openly. Whether he can be talked into standing aside or helping is up to you.', undefined, true)],
      rewards: ['Two allies for the final fight: Two Llamas Running and Bernadette.', 'Priest’s pouch: 75 gp, 300 cp, three rubies worth 150 gp each.'],
      dm_tip: 'Let a player run each freed ally in combat; it saves you work and keeps the table busy.',
      leads_to: [route('hag-lair', 'Go on to the xvarts’ lair.'), route('machine', 'Investigate the glowing machine.'), route('korred-prison', 'Go to the korred’s prison.'), route('caverns', 'Return to the main caves.')],
    }],
    ['machine', 'The Prismatic Coloring Machine · Area 4H', 'puzzle', [11, 12], 'A huge iron device throbs in the middle of a cave whose walls are smeared with shifting rainbow colours. A single barber chair sits bolted beneath it, facing a bank of levers.', 'Evil Jooge’s masterpiece needs two creatures: one at the controls, one in the chair. Roll a d8 on the list on PDF pages 11–12 for the sitter; evil Jooge rolls twice and picks. Most results call for a DC 17 Constitution save, with 35 (10d6) damage or worse on a failure and a strange permanent hair power on a success. Each use within 24 hours adds a cumulative 10 percent chance that it explodes as a prismatic spray on everyone within 60 feet. Only a wish undoes the effects, unless you decide otherwise.', {
      checks: [
        roll('An untrained barber working the controls', 'Intelligence (Arcana)', '15', 'The machine runs normally.', 'The creature in the chair has disadvantage on its saving throws against the machine.'),
        roll('The creature in the chair (most colours)', 'Constitution saving throw', '17', 'It gains that colour’s permanent hair effect (PDF pages 11–12).', 'Usually 35 (10d6) damage of the colour’s type; indigo petrifies and violet blinds. Read the entry.'),
      ],
      if_players: [
        { situation: 'A player insists on sitting in the chair.', response: 'Say clearly, out of character, that this can be lethal or change their character forever. If they still want to, roll and enjoy it.' },
        { situation: 'They want to strap an enemy into it.', response: 'It needs a restrained sitter and an operator. Roll normally; it is as likely to empower the enemy as hurt them.' },
      ],
      dm_tip: 'Track the number of uses on scrap paper: 10 percent, then 20, then 30 chance of explosion.',
      leads_to: [route('hag-lair', 'Go on to the xvarts’ lair.'), route('side-cells', 'Go back to the side caves.'), route('caverns', 'Return to the main caves.')],
    }],
    ['hag-lair', 'Court of Xvartette · Area 4J', 'combat', 12, 'The largest cave is a seething carpet of small blue bodies, rats and filth. Above them all, on a throne of matted hair, sits a towering purple-skinned queen drawing an enormous comb through the black tresses in her lap.', 'This is the finale. Forty-five xvarts, two xvart warlocks and Errevastica the annis hag are here; she keeps her “Xvartette” illusion up at all times and wields the full-sized evil comb as a two-handed +1 weapon (PDF page 12). The xvarts adore her and overcome their usual cowardice to impress her. When she is killed she reverts to her true shape and every surviving xvart panics and flees the dungeon. Fighting all of them at once is not the plan: use allies, the flood, fire, the conditioner, or go straight for the hag.', {
      npcIds: ['errevastica', 'bezoar'],
      encounters: [fight('Xvartette and her army', 'The hag and both warlocks can command the hair as Evard’s black tentacles. Everything ends when the hag dies. If a runner warned her earlier, she is ready; if the caves are flooding, the xvarts are in a panic.',
        enemy('Errevastica, Annis Hag', 1, 75, 17, 1, `Crushing hugs, claws and the great evil comb: 6 (2d4 + 1) plus Strength modifier piercing, or 11 (4d4 + 1) plus Strength modifier against anyone with shoulder-length or longer hair. ${BOOK} (Volo’s Guide)`, 'Kill her and the xvarts break. Bezoar, Two Llamas, Bernadette and hired darklings can keep the horde busy while the party reaches her.', 'The full-sized evil comb, and her hoard behind the throne.'),
        xvartWarlock(2, 'Flank the throne, cast, and trigger the hair tentacles.', 'Silence or drop them early; conditioner ends the tentacles.'),
        xvarts(45, 'A swarming mob eager to impress their queen. Run them in groups of five to ten that act together.', 'They flee the moment the hag’s true form is revealed by her death. Choke points, flooding and area spells thin them fast.'))],
      rewards: ['Behind the throne: 1,325 gp, 2,500 sp, 625 cp.', 'Golden spindle worth 150 gp; assorted jewelry worth 750 gp in total.', 'Potion of resistance (poison), potion of fire breath, spell scroll of cure wounds.', 'Bernadette’s spellbook.', 'The full-sized evil comb (PDF page 12).'],
      if_players: [
        { situation: 'They charge in alone with no plan.', response: 'Let them see the size of the crowd before initiative and offer a retreat. Remind them of the prisoners, the drain and Bezoar.' },
        { situation: 'The fight is going badly.', response: 'Xvarts are cowards at heart: have clumps of them hesitate or hide when allies or big spells appear, and keep the hag within reach.' },
        { situation: 'Evil Jooge is still alive.', response: 'He wants the hag gone. He might stand back and watch, or strike her at a moment that suits him; that is your choice.' },
      ],
      dm_tip: 'Do not roll for forty-five xvarts one by one. Have each group make one attack roll against each target it surrounds, and remove whole handfuls when area spells hit.',
      leads_to: [route('aftermath', 'The hag is dead and the xvarts scatter.'), route('caverns', 'Retreat to regroup.')],
    }],
    ['aftermath', 'Free Haircuts for Life', 'social', [12, 13], 'The last shrieks of the fleeing xvarts fade up the tunnels. In the quiet, the hair along the walls lies still at last.', 'With the hag dead the survivors bolt into the wilderness and are never seen again. The party earns Silverymoon’s gratitude, the friendship of Jooge and Mops, and free haircuts for life. The authorities clean out and seal the cellars. Bernadette has the machine neutralised and sends 100 gp per character within a month (if she died, the Arcane Brotherhood comes for her body and the machine once told). If good Jooge survived, the real Jooge takes him in as a brother and the two barbers finally fix the family finances.', {
      npcIds: ['real-jooge', 'mops', 'good-jooge', 'bernadette'],
      rewards: ['100 gp per character from Bernadette within the month.', 'Free haircuts for life and the gratitude of Silverymoon.', 'No XP or level award is printed; give experience for the monsters defeated or a level at your discretion.'],
      dm_tip: 'End on the reunion of Jooge and Mops, then ask each player what their character’s hair looks like now.',
      ending: true,
    }],
  ]],
])

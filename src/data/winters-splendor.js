import { adventure, route, decision, roll, npc, enemy, fight } from './adventure-package.js'

const impApproaches = 'Magic or silvered weapons bypass its resistances. It has only 10 HP, so focused attacks end it fast. Watch for it turning invisible.'
const brimtoe = enemy('Brimtoe (imp)', 1, 10, 13, 3, 'Clings to Aria and keeps stinging her (+5 to hit, 1d4+3 piercing plus a DC 11 Constitution save against 3d6 poison). Turns on anyone who talks to it or interferes. Full stat block on PDF page 17.', `${impApproaches} If the players do nothing, the City Watch kills it.`)
const extraImps = enemy('Summoned imp', 1, 10, 13, 3, 'Not a planned fight. The imps wreck the room rather than hunt the characters; use the sting only if attacked or if your table wants a brawl. One imp arrives per two toys placed correctly, so raise the count to match. Stat block on PDF page 17.', `${impApproaches} Chernok asks his comrades to behave, which can calm things for a while. Stopping the puzzle stops new arrivals.`)
const koluchki = enemy('Koluchki (spined devil)', 1, 22, 13, 2, 'Flies out of reach (no opportunity attacks against it) and throws two tail spines a turn (+4 to hit, range 20/80, 1d4+2 piercing plus 1d6 fire). In melee it bites and jabs with a fork. Resists nonmagical weapons and has advantage on saves against spells. Stat block on PDF page 17.', 'Ranged attacks and spells reach it in the air. Magic or silvered weapons deal full damage. Tombstones and mausoleums give cover from spines. It has only twelve spines.')

export const wintersSplendor = adventure({
  id: 'winters-splendor',
  title: 'Winter’s Splendor',
  credit: 'DM adaptation of Winter’s Splendor (DDAL00-05) by Ashley Warren',
  ruleset: 'Original 5e encounter stats (D&D Adventurers League, 2018). Rewards use the old Adventurers League checkpoint system.',
  level_min: 1,
  level_max: 4,
  estimated_sessions: '1 (about 2 hours, 3–4 with both bonus objectives)',
  party_size: '3–7 characters, tuned for 5 characters of level 3',
  overview: 'At Waterdeep’s Midwinter Gala, a famous aasimar singer is attacked by an imp in the middle of her performance at Cassalanter Villa. The City Watch locks the doors and asks the characters to find out where the imp came from. The trail leads to an eight-year-old girl, a torn page from a book of fables, a devil’s sigil rebuilt out of toys, and a snowy altar in the City of the Dead.',
  how_it_flows: 'Episode 1 is a short festive opening that ends with the imp attack. Episode 2 is the main body: a mystery inside the villa where the characters study the torn page, question guests and the Cassalanter twins, and find the toys in the children’s room. Episode 3 takes them to the City of the Dead to finish the sigil on an unmarked altar, fight the devil it summons, and close the portal with holy water. Two optional side stories (a song to finish and a cursed music box) branch off the villa scenes.',
  hooks: [
    'The characters are in Waterdeep’s Sea Ward for the tenday-long Midwinter Gala and are drawn to the free performance at Cassalanter Villa.',
    'Market merchants urge everyone to hear the visiting bard Aria Cavatina sing at 3 p.m.',
  ],
  prep_checklist: [
    'Print or have ready the three player handouts: The Wooden Girl fable (PDF page 21), the blank Sigil of Asmodeus (PDF page 23), and the Golden Wings song sheet (PDF page 24).',
    'Keep the annotated sigil answer key (PDF page 22) and the villa map (PDF page 18) open for the whole of Episode 2.',
    'Bookmark the imp and spined devil stat blocks on PDF page 17, and work out your party strength with the table on PDF page 26 so you know which version of the final fight to run.',
    'The final fight can swap in a bearded devil and vargouilles, and the random encounter table lists four more creatures. None of these have stat blocks in this PDF; have a Monster Manual ready if you plan to use them.',
    'Content note: the story centres on a frightened child being targeted by devils, and the fable ends with a living puppet being burned. Check your table is comfortable with that.',
  ],
  watch_outs: [
    'The Cassalanter parents are secretly cultists of Asmodeus, but they did NOT cause today’s attack and the adventure is not about exposing them. Fighting them or the Black Viper is outside this adventure (it needs Waterdeep: Dragon Heist).',
    'Finishing the sigil sounds like a bad idea to players, because it summons more devils. The PDF’s answer is that an activated sigil must be fully expended before it can be closed. Have an NPC say so if the table stalls.',
    'The sigil only completes at the altar in the City of the Dead, and it only closes with holy water. If nobody is carrying holy water, decide before the session where the party can get some.',
    'Intimidating either child gets the character removed from the questioning by Captain Staget and costs them the story award at the end.',
    'The PDF has a few misprints: the appendices are labelled with both letters and numbers, page 6 calls Aria’s song “Bonus Objective B, Appendix 5” (it is Bonus Objective A, Appendix 4), and the toymaker’s name appears as both Blinsky and Blinksy.',
  ],
  npcs: [
    npc('staget', 'Captain Hyustus Staget', 'Captain of the City Watch (veteran)', 'To find out why an imp appeared, keep everyone safe, and uphold the law.', 'Curt, humourless, gruff but reasonable. Used to seeing the worst in people.', 'Makes boots of the winterlands available at the end, and vouches for the party (Respect of the City Watch).', [
      decision('ws-staget-volunteer', 'Agree to help the investigation', 'Staget gives the characters access to the main part of the villa and supervises any questioning.', 'lockdown'),
      decision('ws-staget-refuse', 'Refuse to help', 'Nobody else volunteers and nobody may leave until the matter is solved. Staget asks again, more pointedly.', 'call-to-action'),
    ]),
    npc('aria', 'Aria Cavatina', 'Famous aasimar opera singer (soprano), victim of the attack', 'To recover, to see the culprit found, and to restore her family’s damaged song Golden Wings.', 'Warm, friendly and forgiving. Glowing sapphire eyes and shimmering wings appear when she sings.', 'Lends the Bell of Silent Carols. Gives a copy of Golden Wings if the song is completed.', [
      decision('ws-aria-bell', 'Accept her help', 'While recovering, Aria offers the Bell of Silent Carols (PDF page 25): 4 charges, one chosen creature within 600 feet hears it and nobody else does.'),
      decision('ws-aria-song', 'Ask about her music', 'She explains that the end of her family’s song was burned and asks for help writing a new ending.', 'golden-wings'),
    ]),
    npc('elzerina', 'Elzerina Cassalanter', 'Eight-year-old daughter of the house, the accidental summoner', 'To make the devils go away without her parents finding out, and to enjoy her favourite holiday.', 'Bubbly and outgoing but acts without thinking. Today she is guilty and anxious and keeps asking for her brother.', 'Her confession explains how the imps arrived and points to her room and toy chest.', [
      decision('ws-elz-gentle', 'Ask her kindly what happened', 'DC 10 Persuasion. She admits she read The Wooden Girl aloud because her name was in it, and that an imp called Chernok appeared, then a second called Brimtoe.', 'childrens-room'),
      decision('ws-elz-intimidate', 'Try to frighten her into talking', 'Captain Staget removes that character from the questioning, by force if needed. The character earns Scorn of the City Watch at the end.', 'question-twins'),
    ]),
    npc('terenzio', 'Terenzio Cassalanter', 'Elzerina’s shy twin brother', 'To be near his sister and watch the excitement from a safe distance.', 'Quiet, shy, excited by all the activity.', 'Confirms Elzerina was talking to a stranger in their room.', [
      decision('ws-ter-trust', 'Earn his trust', 'DC 13 Persuasion. He says he heard Elzerina talking to someone the other night, thought it might be their older brother Osvaldo back from school, but did not recognise the voice.', 'question-twins'),
    ]),
    npc('cassalanters', 'Ammalia and Victoro Cassalanter', 'Noble hosts of the gala; secretly cultists of Asmodeus', 'To end the scandal quickly, keep strangers out of the rest of their home, and protect their secret and their children.', 'Gracious, warm and slightly distant. Masters of deception, but honestly shocked by today’s imp.', 'Their thanks at the end. They offer no clues, because they truly do not know where this imp came from.', [
      decision('ws-cass-question', 'Question the parents', 'They ask after Aria, stay calm, and want to get back to their children. DC 18 Insight shows real terror under the composure.', 'question-hosts'),
      decision('ws-cass-musicbox', 'Ask about the egg-shaped music box', 'They say it was a gift from an acquaintance in Damara and they know little about it, except that it is valuable.', 'music-box'),
    ]),
    npc('chernok', 'Chernok', 'Imp in a toy soldier’s uniform, hiding in the toy chest', 'To finish the sigil so his friends can join him, and to stretch out his holiday from the Nine Hells.', 'Clever, sociable, mischievous, not hostile. Salutes and waggles his tongue. Thinks Brimtoe was a fool, though “shiny, radiant things” are tempting.', 'Hints for the puzzle and the location of the final step: the City of the Dead, “look for the girl with the wings.”', [
      decision('ws-chernok-talk', 'Talk to him', 'He happily helps with hints but is forbidden to give the solution outright. He tells them the last step must be done on the unmarked altar in the City of the Dead.', 'assemble-sigil'),
      decision('ws-chernok-attack', 'Attack him', 'He is an ordinary imp (PDF page 17) and would rather flee invisibly than fight. If he is killed, the characters must work out the City of the Dead from the fable instead.', 'assemble-sigil'),
    ]),
    npc('nana', 'Laiba “Nana” Rosse', 'The twins’ tiefling tutor; secretly a cult fanatic', 'To steer suspicion away from the Cassalanters.', 'Stern and dismissive. “Fables are just that — fables.”', 'Nothing useful. She is a deliberate red herring.', [
      decision('ws-nana-question', 'Question her', 'She claims another guest smuggled the imp in to shame the family and may point at a random partygoer. She says she has never seen the book and guesses it was a gift opened early.', 'question-guests'),
    ]),
    npc('viper', 'Esvele Rosznar', 'Young noble who lurks at the edge of the crowd (secretly the burglar called the Black Viper)', 'To share her suspicion and then be left alone.', 'Watchful, sharp, keeps to the shadows and approaches the characters herself.', 'Confirms the fable is a well-known warning about Asmodeus.', [
      decision('ws-viper-listen', 'Hear her out', 'She says Asmodeus contacting the girl was probably no accident, and that most Waterdavian children know The Wooden Girl as a warning against him. She knows nothing more.', 'question-guests'),
    ]),
    npc('floon', 'Floon Blagmar', 'Cheerful, tipsy party guest', 'More mulled wine and more singing.', 'Simple, jovial, has not noticed the danger. “That bard has a lovely voice, doesn’t she?”', 'Nothing. He is comic relief.', [
      decision('ws-floon-question', 'Question him', 'He has no idea what the attack meant or where the imp came from, but will praise Aria at length.', 'question-guests'),
    ]),
    npc('merchants', 'Midwinter Market Merchants', 'Wizdil (drinks), Merry (pastries), Hildegard (knitwear), Vela (instruments), Pavel (stationery)', 'To sell their wares and enjoy the festival.', 'Friendly and chatty. Wizdil is merry on his own stock; Merry calls her baking “positively scrummy!”', 'Local gossip and a push toward the performance.', [
      decision('ws-merchant-chat', 'Chat or shop', 'They answer questions about the Sea Ward and the Gala, praise Aria Cavatina’s angelic voice, and urge the characters to go and watch.', 'performance'),
    ]),
  ],
}, [
  ['gala', 'Episode 1 · Breaking the Ice', [
    ['market', 'The Midwinter Market', 'social', 5, 'Snow crunches under carriage wheels as crowds pour into the Sea Ward. Red velvet tents line the closed streets, carolers sing, and the cold air smells of spiced pastry and mulled wine.', 'This is a relaxed opening of about ten minutes. Let each player do one small thing: buy a snack, a gift, or chat. Prices and the five stallholders are on PDF page 5 (drinks 5 cp, pastries 10 cp, knitwear 1 gp, stationery 3 gp, instruments 100 gp). Every merchant talks up the 3 p.m. performance at Cassalanter Villa, which is your cue to move on.', {
      npcIds: ['merchants'],
      dm_tip: 'Ask each player what their character is doing at the festival; it gets everyone talking before the mystery starts.',
      leads_to: [route('performance', 'At 3 p.m. a trumpet sounds from the villa doors.')],
    }],
    ['performance', 'Join Us in Song', 'social', [5, 6], 'An elderly tiefling butler leads the crowd up to a glittering ballroom. On a small stage beside a harpsichord, a tall red-haired singer with silver-white skin begins a carol, and soft golden light spreads from her through the room.', 'The butler Willifort Crowelle takes guests to the second-floor ballroom. Describe the security: four private guards at the front door, six around the ballroom, plus Captain Staget and two City Watch guards. Ammalia and Victoro Cassalanter introduce Aria Cavatina while their eight-year-old twins fidget. Aria sings one song safely; the attack comes when she starts the second.', {
      npcIds: ['aria', 'cassalanters', 'elzerina', 'terenzio', 'staget'],
      checks: [roll('Watching the Cassalanter family during the introduction', 'Wisdom (Perception)', '15', 'Elzerina looks properly anxious, not just bored. She keeps glancing around the crowd and at her parents, and has a crumpled piece of paper balled in her fist.', 'The children just look restless in their stiff holiday clothes.')],
      clues: ['Elzerina is nervous and clutching a crumpled page.', 'The villa is heavily guarded; guests are not meant to wander.'],
      leads_to: [route('imp-attack', 'Aria raises her arms to begin a second song.')],
    }],
    ['imp-attack', 'Impish Tendencies', 'combat', 6, 'The singer lifts her arms for the next song, stumbles, and screams. The golden light flickers out and the audience surges back from the stage.', 'An imp called Brimtoe has latched onto the back of Aria’s neck and stings her for 25 damage. She is hurt but mostly shocked. Give the players about 30 real seconds, with no group planning, to say what they do. The imp is fixated on Aria and turns on anyone who tries to talk to it. If the characters hold back, the City Watch kills it. Either way the crowd panics and Captain Staget orders the doors locked.', {
      npcIds: ['aria', 'staget'],
      checks: [roll('When Aria screams', 'Wisdom (Perception)', '14', 'The character sees a bright red imp clinging to the back of her neck.', 'The character sees her fall but not what attacked her until others shout.')],
      encounters: [fight('The imp on the stage', 'A short, chaotic fight in a crowded ballroom. Six private guards and three City Watch are also present and will finish the imp if needed.', brimtoe)],
      if_players: [
        { situation: 'They try to talk to or bargain with the imp.', response: 'It snarls and attacks them as well. It cannot be reasoned with here.' },
        { situation: 'Nobody acts.', response: 'That is fine. The City Watch guards bring the imp down and the story continues unchanged.' },
      ],
      dm_tip: 'The 30-second limit is there to create panic, not to punish; take any quick answer and run with it.',
      leads_to: [route('call-to-action', 'The imp is dead and the doors are locked.')],
    }],
    ['call-to-action', 'No One Leaves', 'social', 6, 'The front doors boom shut. A broad Watch captain plants himself in front of them and announces that nobody leaves until he knows how a devil got into this house, then asks who will help him.', 'One of Staget’s guards stabilises Aria. The crowd is commoners, nobles and servants, and nobody volunteers, so Staget turns to the characters. Near the imp’s body lies a crumpled page torn from a children’s book: the fable The Wooden Girl. If no character finds it, Staget does and asks if anyone knows what it is. Give the players the handout on PDF page 21.', {
      npcIds: ['staget', 'aria'],
      checks: [roll('Searching around the dead imp', 'Intelligence (Investigation), or passive Perception 12 or higher', '12', 'The character finds the crumpled fable page.', 'Captain Staget picks it up instead and shows it around.')],
      clues: ['Handout: The Wooden Girl (PDF page 21). The heroine’s name changes from Eliza to Elzerina partway through.'],
      leads_to: [route('lockdown', 'The characters agree, or are pressed, to investigate.')],
    }],
  ]],
  ['villa', 'Episode 2 · Where There’s Smoke…', [
    ['lockdown', 'Lockdown in the Villa', 'social', 7, 'Guests huddle in murmuring groups while guards watch every door. The lady of the house gathers her two children close and, smiling tightly, asks the captain that you keep to the main rooms “for your own safety.”', 'Staget lets the characters investigate, but the Cassalanters insist they stay in the main compound and he reluctantly agrees. Aria, recovering, lends the Bell of Silent Carols (PDF page 25). This scene is the hub of the mystery: from here the players can study the page, question people, or search rooms in any order. Read the “Smoke Signals” sidebar on PDF page 7 for the full truth behind the attack; the players should not learn all of it.', {
      npcIds: ['staget', 'cassalanters', 'elzerina', 'aria'],
      checks: [
        roll('Reading the hosts as they object', 'Wisdom (Insight)', '17', 'Behind the warm manners the Cassalanters are worried about what an investigation might turn up.', 'They seem like concerned, gracious hosts.'),
        roll('Watching the children', 'Wisdom (Perception)', '13', 'Elzerina is especially frightened. When she sees someone holding the torn story she squeaks and claps her hands over her mouth.', 'Both children just look shaken.'),
      ],
      rewards: ['Bell of Silent Carols, on loan from Aria (PDF page 25).'],
      clues: ['Elzerina reacts to the torn page.'],
      dm_tip: 'If the players do not know where to start, have Staget suggest looking at the page more closely or talking to the family.',
      leads_to: [
        route('sigil-page', 'Examine the torn page.'),
        route('question-twins', 'Talk to Elzerina and Terenzio.'),
        route('question-hosts', 'Question Ammalia and Victoro.'),
        route('question-guests', 'Question other guests and the staff.'),
        route('explore-villa', 'Search the rooms they are allowed into.'),
        route('golden-wings', 'Optional: talk to Aria about her song.'),
      ],
    }],
    ['sigil-page', 'The Sigil on the Page', 'puzzle', [7, 8], 'On the back of the torn page someone has drawn a circular design of lines, circles and triangles, with a name written around it. Parts of the story on the front have been marked out, as if for a reader to notice.', 'Anyone who turns the page over sees the sigil, and the name on it is Asmodeus. Give out the sigil handout (PDF page 23). The checks below reveal how it works: copying the sigil with ordinary objects opened a one-way portal from the Nine Hells, and the objects used here were toys. The highlighted parts of the fable hint at which toys and at the City of the Dead. If the table is stuck, allow a DC 13 Investigation or Insight check for one more piece of information.', {
      checks: [
        roll('Identifying the design', 'Intelligence (History or Arcana)', '13', 'It is the sigil of Asmodeus, and other devils and demons have sigils of their own.', 'The name is readable but its meaning is unclear.'),
        roll('Understanding what it does', 'Intelligence (History or Arcana)', '18', 'Sigils like this are summoning circles. Recreating it with objects opened a temporary one-way portal that let Asmodeus’s minions through.', 'The purpose of the design stays a mystery for now.'),
        roll('Asking whether the puzzle should be finished at all', 'Intelligence (History or Arcana)', '14', 'An activated sigil has to be fully expended before it can be closed. The only way out is through.', 'Unsure. Have an NPC suggest it if the players are still doubtful.'),
        roll('If the players are stuck', 'Intelligence (Investigation) or Wisdom (Insight)', '13', 'Give one more fact from the puzzle outline on PDF page 8.', 'No new insight yet.'),
      ],
      clues: ['Handout: Sigil of Asmodeus (PDF page 23).', 'The fable mentions a wooden snake, pick-up sticks, alphabet blocks, and an unmarked altar in the City of the Dead.', 'The heroine’s name was changed to Elzerina.'],
      if_players: [{ situation: 'They want to destroy the page.', response: 'The sigil is already active, so destroying the paper does not close it. An Arcana or History check (DC 14) or an NPC can say so.' }],
      leads_to: [
        route('question-twins', 'Ask Elzerina about the page.'),
        route('childrens-room', 'Go looking for the toys.'),
        route('question-guests', 'Ask the guests what they know about the fable.'),
      ],
    }],
    ['question-twins', 'The Twins', 'social', 8, 'The girl twists the hem of her white dress and will not look at the page. Her brother stands half behind her, peeking out at you.', 'Captain Staget supervises. A gentle approach works easily on Elzerina: she admits she read the story aloud because it had her name in it, an imp called Chernok appeared, was nice at first, and then he and “his stinky friend Brimtoe” started breaking things. Terenzio knows only that he heard her talking to a stranger. Any attempt to intimidate either child gets that character removed by Staget. Her confession points straight to the children’s room.', {
      npcIds: ['elzerina', 'terenzio', 'staget'],
      checks: [
        roll('Coaxing Elzerina to talk', 'Charisma (Persuasion)', '10', 'She tells the whole story of Chernok and Brimtoe and asks if Aria will be all right.', 'She clams up and asks for her brother. Let another character try, or try again more kindly.'),
        roll('Earning Terenzio’s trust', 'Charisma (Persuasion)', '13', 'He heard Elzerina talking to someone the other night and did not know the voice.', 'He hides behind his sister and says nothing.'),
      ],
      clues: ['Reading the fable aloud summoned Chernok.', 'Chernok is still in the twins’ room.', 'Elzerina laid marbles and barrettes on her rug at Chernok’s urging, which brought Brimtoe.'],
      if_players: [{ situation: 'A character threatens or bullies a child.', response: 'Staget has them removed from the questioning at once, by force if needed. Note it: that character gets Scorn of the City Watch instead of Respect at the end.' }],
      dm_tip: 'Play Elzerina as a scared kid who wants to confess; do not make the players work hard for this.',
      leads_to: [
        route('childrens-room', 'Go to the twins’ bedroom.'),
        route('lockdown', 'Return to the ballroom to follow another lead.'),
      ],
    }],
    ['question-hosts', 'The Hosts', 'social', 8, 'The lord and lady of the villa receive you with perfect courtesy. They ask first how the singer is, and then, gently, how long this will take.', 'The Cassalanters are horrified and that is honest: they have no idea why a new imp appeared today. They hide their own secret perfectly and want the interview over so they can be with their children. There is nothing to win here except atmosphere, so keep it short. A fight with them is outside the adventure.', {
      npcIds: ['cassalanters', 'staget'],
      checks: [roll('Reading Ammalia and Victoro', 'Wisdom (Insight)', '18', 'Under the calm they are terrified.', 'They seem sincerely concerned and nothing more.')],
      if_players: [{ situation: 'They accuse the Cassalanters of devil worship or try to attack them.', response: 'Staget shuts it down for lack of evidence. The PDF says combat with them needs Waterdeep: Dragon Heist; steer back to the page and the children.' }],
      leads_to: [
        route('question-twins', 'Ask to speak to the children.'),
        route('lockdown', 'Return to the ballroom.'),
      ],
    }],
    ['question-guests', 'Guests and Staff', 'social', [8, 9], 'The trapped guests are bored, nervous and mostly glad of someone to talk to. A few of them watch you more carefully than the rest.', 'Guests are happy to be questioned; this need not feel like an interrogation. Esvele Rosznar gives the one useful fact (the fable is a known warning about Asmodeus and the contact was probably deliberate). Floon is friendly and useless. Nana Rosse and the servants (Willifort the butler, Tissina the attendant, Jandar the chef) all deflect blame onto some unnamed guest. Use as many or as few as your time allows.', {
      npcIds: ['viper', 'floon', 'nana', 'staget'],
      clues: ['The Wooden Girl is an old fable warning children about Asmodeus.', 'The household staff all tell the same story, which is suspicious in itself.'],
      dm_tip: 'Helpful guests speed the mystery up and the cult members slow it down; pick whichever your pacing needs.',
      leads_to: [
        route('sigil-page', 'Look at the page again.'),
        route('question-twins', 'Talk to the children.'),
        route('explore-villa', 'Search the villa.'),
      ],
    }],
    ['explore-villa', 'Exploring the Cassalanter Villa', 'exploration', [9, 18], 'Away from the ballroom the villa is hushed and richly furnished, with long rugs, tall shelves and holiday garlands. Guards stand at the doors you are not meant to open.', 'Use the map on PDF page 18. Everything needed is in the children’s room, but players may look elsewhere. The entrance hall, foyer and family dining room hold nothing. The library and reading room each hide one small find (checks below), and the chef Jandar is in the kitchen. Sneaking beyond the permitted area is very risky: guards roam the grounds, and being caught earns the Cassalanters’ scorn and distrust.', {
      checks: [
        roll('Searching the library shelves', 'Intelligence (Investigation)', '18', 'A blank Enduring Spellbook.', 'Nothing but fine bindings.'),
        roll('Reading Victoro’s journal in the reading room', 'Intelligence (Investigation)', '15', 'One scribbled line stands out: “Neverember’s dragons are an answer to our prayers.” The rest is invented nonsense.', 'The journal seems to be dull household notes.'),
      ],
      rewards: ['A blank Enduring Spellbook in the library (DC 18 to find).'],
      if_players: [{ situation: 'They try to sneak into forbidden parts of the villa.', response: 'The PDF gives no DC or details. Warn them that guards are everywhere; if caught they are marched back and the hosts turn cold. The secret rooms are not part of this adventure.' }],
      leads_to: [
        route('childrens-room', 'Go to the twins’ bedroom.'),
        route('lockdown', 'Return to the ballroom.'),
      ],
    }],
    ['childrens-room', 'The Children’s Room', 'exploration', 9, 'Two four-poster beds, a life-sized stuffed unicorn, and a round rug in the middle of the floor with marbles and hair clips scattered across it. At the foot of each bed stands a large toy chest, one dark mahogany, one white with gold handles.', 'The rug is where Elzerina built part of the sigil with seven marbles and two barrettes, then kicked them apart in fright. Terenzio’s mahogany chest holds only ordinary toys. Elzerina’s white chest holds the rest of the puzzle pieces (pick-up sticks, jacks, alphabet blocks, wooden snake), a dreidel, an egg-shaped music box, and the imp Chernok pretending badly to be a nutcracker. The full list is on PDF page 9.', {
      npcIds: ['elzerina'],
      clues: ['Marbles and barrettes on the rug match circles and triangles in the sigil.', 'The toy chest holds blocks, jacks, a wooden snake and pick-up sticks, all named or hinted at in the fable.'],
      decisions: [
        decision('ws-open-chest', 'Open Elzerina’s toy chest', 'They find the puzzle toys and a limp “nutcracker” that suddenly waggles its tongue and salutes.', 'chernok'),
        decision('ws-take-musicbox', 'Pick up the egg-shaped music box', 'Starts the optional Danse Macabre side story.', 'music-box'),
      ],
      leads_to: [
        route('chernok', 'Open the white toy chest.'),
        route('music-box', 'Optional: examine the music box.'),
        route('assemble-sigil', 'Start laying toys on the rug.'),
      ],
    }],
    ['chernok', 'Pipyap’s Soldier', 'social', [9, 10], 'The nutcracker in the toy chest is far too red and has a tail. It gives up playing dead, snaps a salute, and grins at you from under a tiny soldier’s hat.', 'Chernok is the first imp Elzerina summoned. He is friendly and wants the puzzle finished so more imps can come through. He gives hints but may not state the solution. Most importantly, he says the last step must be done at the unmarked altar in the City of the Dead: “look for the girl with the wings.” Meeting him (or working it out from the fable) is what unlocks Episode 3.', {
      npcIds: ['chernok'],
      clues: ['The puzzle must be finished on the unmarked altar in the City of the Dead.', '“Look for the girl with the wings.”'],
      if_players: [
        { situation: 'They attack Chernok on sight.', response: 'He is not hostile and tries to talk, then to flee invisibly. If he dies, let the fable’s highlighted lines about the City of the Dead and the unmarked altar carry the clue instead.' },
        { situation: 'They ask him who he works for.', response: 'He cheerfully admits he serves Asmodeus and is a soldier in the legion of an imp named Pipyap, which has nothing to do with today.' },
      ],
      dm_tip: 'Chernok is your built-in hint machine; use him whenever the puzzle slows down.',
      leads_to: [
        route('assemble-sigil', 'Work out which toy goes where.'),
        route('city-of-the-dead', 'Take the toys to the City of the Dead.'),
      ],
    }],
    ['assemble-sigil', 'Solving the Toy Puzzle', 'puzzle', [8, 22], 'With the drawing beside the rug, the scattered toys begin to look less like a mess and more like a pattern waiting to be finished.', 'The answer key is on PDF page 22: alphabet blocks spell the name, seven marbles mark the circles, a jack marks the crisscross, barrettes mark the triangles, the wooden snake marks the squiggle, and a pick-up stick marks the straight line. Four of those six item types placed correctly complete the sigil, but it only completes at the altar in the City of the Dead. In the bedroom, every two items placed correctly summon another imp, and the imps quickly start wrecking the room. Once the players understand the matching, Story Objective A is done and Staget lets them leave for the cemetery.', {
      npcIds: ['chernok', 'staget'],
      encounters: [fight('Imps loose in the bedroom', 'Optional trouble, not a required fight. Use it only if the players keep building the sigil here or are hungry for combat.', extraImps)],
      rewards: ['Advancement checkpoint: Story Objective A, solving Asmodeus’s toy puzzle.'],
      if_players: [
        { situation: 'They finish the whole pattern on the bedroom rug.', response: 'More imps arrive (one per two correct items) but the sigil does not complete here. Chernok or the fable points them to the City of the Dead.' },
        { situation: 'They refuse to take the toys anywhere.', response: 'Remind them through Staget or a DC 14 Arcana or History check that the sigil stays open, and keeps threatening Elzerina, until it is fully used and then closed.' },
      ],
      dm_tip: 'Let the players physically place tokens on the printed sigil handout; it makes the puzzle much easier to run.',
      leads_to: [
        route('city-of-the-dead', 'Gather the toys and head across the city.'),
        route('music-box', 'Optional: deal with the music box first.'),
        route('golden-wings', 'Optional: help Aria with her song first.'),
      ],
    }],
  ]],
  ['bonus', 'Bonus Objectives (optional)', [
    ['golden-wings', 'Voice of an Angel', 'puzzle', [19, 24], 'The singer unrolls an old scroll, its lower edge scorched away. The verses stop two lines short, and she asks, a little shyly, whether you might help her find the ending.', 'Optional, about 30 minutes. Aria’s family song Golden Wings lost its last two lines to dragon fire, and it is said to summon a celestial when sung. Give out the handout on PDF page 24, which shows the rhyme scheme and syllable counts. Run it either way: players write two real lines and then roll DC 13 Performance with advantage, or they just roll the two checks below. When the song is complete Aria sings it, a celestial gold pseudodragon appears, and she gives the party a copy.', {
      npcIds: ['aria'],
      checks: [
        roll('If the players wrote fitting lyrics themselves', 'Charisma (Performance), with advantage', '13', 'The new lines fit and the song is complete.', 'Not quite right. Let them adjust the lines and try again.'),
        roll('Dice only: finding the right words (no help from others)', 'Wisdom (Insight)', '13', 'The lyrics suit the song.', 'If the other check succeeded, Aria helps and the reroll has advantage.'),
        roll('Dice only: matching the meter (no help from others)', 'Charisma (Performance)', '15', 'The rhythm is right. With both successes the song is finished.', 'If the other check succeeded, Aria helps and the reroll has advantage.'),
      ],
      rewards: ['A Gift of Golden Wings: a copy of the song (PDF page 25).', 'Advancement checkpoint: Bonus Objective A.'],
      dm_tip: 'The missing lines need 6 and then 8 syllables, rhyming with “eyes” and “knees”; reward any honest attempt.',
      leads_to: [
        route('lockdown', 'Return to the investigation.'),
        route('city-of-the-dead', 'Leave for the City of the Dead.'),
        route('resolution', 'If this is played after the final fight, go to the ending.'),
      ],
    }],
    ['music-box', 'Danse Macabre', 'puzzle', 20, 'The music box is a ruby-red egg studded with small gems. Inside, a tiny dancer in white turns slowly to a sad little tune, and she has blonde pigtails and hazel eyes that you have seen somewhere today.', 'Optional, about 30 minutes. Whenever the key is wound, Elzerina is forced to twirl until the tune ends, wherever she is; kept up long enough it would kill her from exhaustion. If she is present she panics and begs the characters to take it away. The checks below reveal the maker’s mark, the likeness, the curse and the cure: change the ballerina’s appearance (recolour her hair, or break a piece off) to sever the link. This does not hurt Elzerina. Afterwards they can leave the toy or take it; Elzerina wants it gone.', {
      npcIds: ['elzerina', 'cassalanters'],
      checks: [
        roll('Examining the underside', 'Intelligence (Investigation)', '12', 'A maker’s name is carved there: BLINSKY.', 'Nothing unusual.'),
        roll('Looking closely at the ballerina', 'Intelligence (Investigation)', '14', 'She looks startlingly like Elzerina.', 'She is just a pretty figurine.'),
        roll('Understanding the enchantment', 'Intelligence (Arcana)', '15', 'The box is cursed: winding it makes its subject dance, and winding it for long enough would dance her to death.', 'It feels magical but the effect is unclear.'),
        roll('Working out how to break it', 'Intelligence (Arcana)', '17', 'Sever the link by altering the ballerina’s appearance. She is not a poppet, so Elzerina is not harmed.', 'No idea how to end it safely.'),
        roll('Recognising the maker', 'Intelligence (History or Arcana)', '20', 'Gadof Blinsky is a toymaker from far-off Barovia, known for exquisite and sinister toys.', 'The name means nothing.'),
      ],
      rewards: ['Advancement checkpoint: Bonus Objective B, removing the curse.', 'The music box itself is described as worth a hefty sum; the PDF gives no gold value.'],
      if_players: [
        { situation: 'They wind the key to see what happens.', response: 'Elzerina twirls helplessly until the song stops and is badly upset. One short demonstration is enough to make the point.' },
        { situation: 'They cast detect magic in the room.', response: 'They sense something is wrong with the box even if Elzerina is not there to react.' },
      ],
      leads_to: [
        route('childrens-room', 'Go back to the toys and the puzzle.'),
        route('assemble-sigil', 'Return to the sigil.'),
        route('city-of-the-dead', 'Leave for the City of the Dead.'),
      ],
    }],
  ]],
  ['city', 'Episode 3 · Silent Night, Devil’s Light', [
    ['city-of-the-dead', 'Across Waterdeep', 'travel', 11, 'By evening the snow is falling thickly. Past the cemetery gates the festival noise drops away, the lamps are few and far apart, and your breath hangs in the air between rows of silent tombs.', 'Staget lets the characters leave and asks them to come back and confirm it is over. The City of the Dead is normally a pleasant public park, just empty in winter; the lighting is dim. If you have spare time, roll a d4 on the random encounter table on PDF page 11 (two ice mephits, a dire wolf, a giant owl, or three reindeer). Not all of these are hostile, and none have stat blocks in this PDF, so skip the roll unless you have a Monster Manual. This is also a good place for the Bell of Silent Carols.', {
      if_players: [{ situation: 'They want to explore the whole cemetery.', response: 'Allow a little if you have time; otherwise put the statue somewhere visible and lower the DC to find it, as the PDF suggests.' }],
      dm_tip: 'On a two-hour session, skip the random encounter and go straight to the statue.',
      leads_to: [route('unmarked-altar', 'Search for the girl with the wings.')],
    }],
    ['unmarked-altar', 'The Unmarked Altar', 'exploration', 11, 'Among the tombs stands a stone statue of a small winged girl holding a candelabra of nine candles. As you come close the candles kindle by themselves, burning an angry orange over a bare round slab set in the ground at her feet.', 'This is the altar from the fable. The candles light when anyone comes within 10 feet. The slab is about two feet across and unmarked. Placing at least four of the six toy types in the right positions (PDF page 22) makes the whole sigil blaze orange and summons the devil. Before they place the last piece, check the party is ready for a fight and knows it needs holy water afterwards.', {
      checks: [
        roll('Finding the statue', 'Wisdom (Perception), or passive Perception 14 or higher', '14', 'They spot the winged statue among the graves.', 'They wander in the cold a while longer. Let them try again or prompt them to say the name aloud.'),
        roll('Finding the statue after saying “Asmodeus” aloud in the cemetery', 'Wisdom (Perception)', '10', 'The statue glows and guides them in.', 'They glimpse a glow but lose it; try again.'),
        roll('Studying the statue', 'Wisdom (Perception)', '14', 'The wings are not angelic. They are spindly and webbed like a bat’s.', 'It looks like a memorial to a little angel.'),
      ],
      clues: ['Nine candles, bat wings, an unmarked circle in the ground: this matches the fable.'],
      if_players: [{ situation: 'They place the toys wrongly.', response: 'Nothing happens. Let them compare against the sigil handout, or have Chernok (if he came along) wince and hint.' }],
      leads_to: [route('koluchki', 'The fourth toy is set in place.')],
    }],
    ['koluchki', 'Koluchki Arrives', 'combat', [11, 17], 'The slab flares with lines of orange fire and something small, winged and bristling with spines claws its way up out of the light. It looks past you, searching the snow. “Where is the little girl?”', 'The spined devil Koluchki was sent to kidnap, or at least torment, Elzerina. He speaks briefly, loses patience when she is not there, and attacks. Before the session, use PDF page 26 to find your party strength and PDF page 11 to adjust: Very Weak, he has 19 HP and no resistance to magic weapons; Weak, no resistance to magic weapons; Strong, replace him with a bearded devil; Very Strong, a bearded devil plus two vargouilles. The bearded devil and vargouilles are not in this PDF.', {
      encounters: [fight('Koluchki at the altar', 'Snow, tombstones and dim lamplight. He stays airborne and keeps his distance. For Strong or Very Strong parties the PDF swaps him for a bearded devil (and two vargouilles); those stats are not printed here, so use a Monster Manual or keep the spined devil.', koluchki)],
      if_players: [
        { situation: 'They try to talk him down or lie about where Elzerina is.', response: 'The PDF says he quickly becomes impatient and hostile. A good lie might buy a round of surprise, but the fight still happens.' },
        { situation: 'The fight is going badly for a low-level party.', response: 'Apply the Very Weak adjustment on the spot (19 HP), or have him waste turns taunting and searching for the girl.' },
      ],
      dm_tip: 'A flying enemy frustrates melee characters; let him swoop low now and then so everyone gets a swing.',
      leads_to: [route('deactivate-sigil', 'Koluchki is defeated but the sigil still glows.')],
    }],
    ['deactivate-sigil', 'Deactivating the Sigil', 'puzzle', 12, 'The devil is gone, but the orange lines on the slab have not faded and the nine candles burn as fiercely as before.', 'Left alone, the sigil summons another spined devil every hour. Pouring holy water on the slab shuts it permanently, and the torn page of The Wooden Girl crumbles to nothing. The check below tells the players about holy water if they have not worked it out. Once the sigil is dark, Story Objective B is complete.', {
      checks: [roll('Working out how to close the sigil', 'Intelligence (Arcana or Religion)', '13', 'Dousing it with holy water closes it for good.', 'They are unsure. Let another character try, or have Chernok or a memory of the fable’s “cool, dousing touch” nudge them.')],
      rewards: ['Advancement checkpoint: Story Objective B, defeating the minion and deactivating the sigil.'],
      if_players: [{ situation: 'Nobody has holy water.', response: 'The PDF does not say where to get it. A reasonable ruling: a temple or shrine can supply a flask, but a new spined devil appears each hour the sigil stays lit.' }],
      dm_tip: 'If you do not want a second fight, let the trip for holy water take less than an hour.',
      leads_to: [route('resolution', 'Return to Cassalanter Villa.')],
    }],
    ['resolution', 'The Gala Resumes', 'social', [12, 13], 'Music and laughter spill out of the villa again as you come in from the snow. On the stage the singer, whole and smiling, begins the song she never got to finish, and gentle light fills the room once more.', 'The imps have vanished from the villa. The Cassalanters and Captain Staget thank the characters, and Aria performs again. Hand out rewards from PDF page 13. If you are not playing Adventurers League, ignore the checkpoints and simply give the Bell of Silent Carols and a pair of boots of the winterlands as treasure, and consider a level-up.', {
      npcIds: ['staget', 'aria', 'cassalanters', 'elzerina'],
      rewards: [
        'One advancement checkpoint per completed objective (two main, plus one for each bonus objective).',
        'One treasure checkpoint per main objective completed (maximum 2).',
        'Magic items unlocked: Bell of Silent Carols and Boots of the Winterlands (PDF page 25).',
        'Story award, Respect of the City Watch: advantage on one check to avoid a penalty when caught at a crime that is not murder, theft or assault.',
        'Anyone who intimidated the children or behaved disrespectfully instead gets Scorn of the City Watch: disadvantage on their next check to avoid punishment from the Watch.',
      ],
      decisions: [decision('ws-epilogue-bonus', 'Play a skipped bonus objective as an epilogue', 'If time remains, Aria can still ask for help with her song at the party.', 'golden-wings', true)],
      ending: true,
    }],
  ]],
])

export const academySources = {
  play: ['Playing the Game', 'https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game'],
  character: ['Creating a Character', 'https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character'],
  classes: ['Character Classes', 'https://www.dndbeyond.com/sources/dnd/br-2024/character-classes'],
  magic: ['Spells', 'https://www.dndbeyond.com/sources/dnd/br-2024/spells'],
  glossary: ['Rules Glossary', 'https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary'],
  dm: ['DM’s Toolbox', 'https://www.dndbeyond.com/sources/dnd/br-2024/dms-toolbox'],
}

// Question entries contain the prompt, selectable answers, correct index, and reasoning.
const playerUnits = [
  { title: 'Start here: dice and checks', lessons: [
    { id: 'table', title: 'Your first session', source: 'play', objective: 'Know who does what and how to take part in a scene.',
      teach: [
        ['The table loop', 'The DM describes the situation, you say what your character tries, and the DM explains the result. The new situation leads to another decision. You can speak in character or describe what your character says.'],
        ['What to bring', 'Bring a character sheet, dice or a digital roller, and a place for notes. At the start, agree on the rules edition, tone, and any subjects the group wants to avoid. Ask what links your character to the party.'],
        ['When dice matter', 'Describe your intent and approach first. The DM calls for a roll when the outcome is uncertain and the result matters. You can ask what you can see or what might go wrong before committing.'],
      ], example: 'At a bridge, you say “I want the ferryman’s help, so I offer to repair his lantern.” The DM decides that this is a fair trade and has him agree. The party now decides whether to cross tonight.',
      questions: [
        ['A villager asks for help. What can you do first?', ['Declare a Persuasion roll', 'Ask what happened and say how you respond', 'Wait until initiative starts'], 1, 'A conversation begins in the fiction. The DM asks for dice if a particular attempt needs a roll.'],
        ['The DM describes an ordinary unlocked door. You open it. What usually happens?', ['It opens', 'Make a Dexterity save', 'Roll Investigation'], 0, 'An ordinary interaction with a clear outcome usually needs no roll.'],
      ] },
    { id: 'dice', title: 'Dice, checks, saves, and attacks', source: 'play', objective: 'Choose the right kind of roll and work out whether it succeeds.',
      teach: [
        ['Read the dice', 'd20 means a twenty-sided die. 2d6 + 3 means roll two six-sided dice, add them together, then add 3. Three kinds of roll use the d20: ability checks, saving throws, and attack rolls.'],
        ['Pick the target number', 'Use an ability check for an uncertain task. Use a saving throw when an effect calls for one. Those totals are compared with a Difficulty Class (DC). An attack roll is compared with Armor Class (AC). A tie succeeds.'],
        ['Apply modifiers', 'Add the relevant ability modifier and add proficiency when the rules say it applies. On an attack roll, a natural 20 (the die itself shows 20) always hits and a natural 1 always misses. Ability checks and saving throws just compare the final total, even on a 1 or 20.'],
      ], example: 'You climb a wall under pressure. The DM calls for DC 15 Strength (Athletics). You roll 11, add +2 Strength and +2 proficiency, and reach 15. You succeed.',
      questions: [
        ['You roll 12 with a +3 modifier against DC 15. What happens?', ['You fail', 'You succeed', 'You reroll the tie'], 1, '12 + 3 = 15. Meeting the DC succeeds.'],
        ['A spell tells you to make a Dexterity saving throw. What do you roll?', ['A Dexterity saving throw', 'An Acrobatics check', 'An attack against the caster'], 0, 'The spell names the saving throw. Skill proficiency in Acrobatics does not turn it into a skill check.'],
      ] },
    { id: 'advantage', title: 'Advantage, proficiency, and teamwork', source: 'play', objective: 'Handle common roll adjustments without counting a bonus twice.',
      teach: [
        ['Advantage and Disadvantage', 'Roll two d20s and keep the higher for Advantage or the lower for Disadvantage. More reasons do not add more dice. If both apply to the roll, they cancel.'],
        ['Proficiency and Expertise', 'Proficiency represents training. A level-1 character usually adds +2 when proficient. Expertise doubles the proficiency bonus for the specified check, leaving the ability modifier unchanged.'],
        ['Help and preparation', 'Explain how you can assist. The Help action has requirements that depend on the task. Tools, leverage, or a strong plan can also change the stakes or make a check unnecessary, at the DM’s discretion.'],
      ], example: 'You have +3 Dexterity and +2 proficiency in Stealth. With Advantage you roll 7 and 14, keep 14, and get 19. With both Advantage and Disadvantage, you would roll a single d20.',
      questions: [
        ['Two allies create reasons for Advantage and one effect gives Disadvantage. How many d20s?', ['One', 'Two, keep the higher', 'Three, keep the highest'], 0, 'Having both Advantage and Disadvantage cancels them, regardless of the number of sources.'],
        ['Your ability modifier is +3 and your proficiency bonus is +2. What is your bonus for a skill with Expertise?', ['+5', '+7', '+10'], 1, 'Expertise doubles the +2 proficiency bonus. The +3 ability modifier stays the same.'],
      ] },
  ] },
  { title: 'Your character sheet', lessons: [
    { id: 'origins', title: 'Class, species, and background', source: 'character', objective: 'Build a character concept and understand where their abilities come from.',
      teach: [
        ['Class', 'Start with what sounds fun at the table: defending allies, scouting, controlling a fight, healing, or talking through trouble. Your class determines features, Hit Dice, several proficiencies, and often spellcasting. A subclass specializes the class later.'],
        ['Origin', 'Your species provides traits such as movement or special senses. Your background describes prior training and supplies skill proficiencies, an Origin feat, and ability score increases. Read the actual feature text for any decisions it requires.'],
        ['Ability scores', 'Strength is physical power, Dexterity agility, Constitution endurance, Intelligence reasoning, Wisdom awareness, and Charisma force of personality. The modifier is the number you usually add to a roll. Place a high score in the ability your class uses most.'],
      ], example: 'A guard turned adventurer might be a Fighter with the Soldier background. Fighter supplies the class’s combat features. Soldier supplies benefits from the character’s earlier training. The player can portray the character as brave, nervous, or both.',
      questions: [
        ['Under the revised core character creation rules, which part grants your background ability increases?', ['Species', 'Background', 'Equipment'], 1, 'The background specifies the relevant ability choices and also grants an Origin feat.'],
        ['You want to be good at investigating evidence. Which ability normally powers Investigation?', ['Intelligence', 'Dexterity', 'Charisma'], 0, 'Investigation normally uses Intelligence for reasoning from evidence.'],
      ] },
    { id: 'sheet', title: 'Read your sheet and pack your gear', source: 'character', objective: 'Find the number you need during an attack, a check, or exploration.',
      teach: [
        ['Combat numbers', 'AC is the number an attack must reach. HP tracks how much damage you can take. Speed tells you how far you can move on a turn. Initiative is generally based on Dexterity, with features sometimes modifying it.'],
        ['Skills, saves, and weapons', 'A skill modifier helps with checks involving that skill. Saving throws have their own proficiencies. Weapon attacks usually add an ability modifier and proficiency if trained; damage is a separate roll and usually doesn’t add proficiency.'],
        ['Gear as a tool', 'Armor and shields can change AC. Read the weapon’s range and properties before using it. Outside combat, a rope, torch, or disguise can change what’s possible. Tell the DM how you use the item.'],
      ], example: 'A trained Fighter with +3 Strength and +2 proficiency makes a longsword attack at +5. Against AC 15, a roll of 10 hits. A one-handed hit then deals 1d8 + 3 slashing damage.',
      questions: [
        ['Your weapon attack total is 15. The target has AC 15. What happens?', ['The target wins ties', 'The attack hits', 'Compare against the target’s HP'], 1, 'An attack hits when its total meets or exceeds Armor Class. Damage is resolved separately.'],
        ['You are proficient with a weapon. Where does that proficiency normally apply?', ['Damage only', 'Both attack and damage', 'Attack roll'], 2, 'The proficiency bonus improves the attack roll. The weapon and any special features determine damage.'],
      ] },
  ] },
  { title: 'Explore and roleplay', lessons: [
    { id: 'explore', title: 'Search, study, sneak, and travel', source: 'glossary', objective: 'Describe a useful approach to an obstacle or a clue.',
      teach: [
        ['Search and Study', 'Noticing something, such as a hidden object or tracks, usually uses Wisdom (Perception). Interpreting clues or recalling lore uses Intelligence, often with Investigation. Approach matters: spotting soot on the wall and working out what caused it are different tasks.'],
        ['Stealth and hiding', 'Describe what conceals you and where enemies are looking. In combat, hiding takes the Hide action and a Dexterity (Stealth) check, and you cannot hide from a creature that can see you clearly.'],
        ['Time and resources', 'When there’s pressure, ask about marching order, light, route, noise, and the risk of delay. Describe the tool or tactic you’re using. “I check the hinge with a mirror” gives the DM more to work with than “I roll Perception.”'],
      ], example: 'You notice a loose floor tile. Looking beneath it could reveal a wire. Studying the wire might reveal that the hinge pulls it when the door opens. The party can then choose whether to jam the hinge or try a different entrance.',
      questions: [
        ['You have seen the wire and want to deduce what it triggers. What fits best?', ['An Intelligence (Investigation) check', 'A Wisdom (Animal Handling) check', 'A Constitution saving throw'], 0, 'Investigation draws a conclusion from evidence that you already have.'],
        ['You want to Hide in combat while standing in clear view. What comes first?', ['Roll Stealth anyway', 'Get out of sight first, behind cover or into darkness', 'Make a Charisma save'], 1, 'A high roll does not bypass the Hide action’s requirements.'],
      ] },
    { id: 'roleplay', title: 'Talk to NPCs and make choices', source: 'glossary', objective: 'Use motives, offers, and consequences to roleplay with confidence.',
      teach: [
        ['Start with a goal', 'Say what you want the NPC to do and how you ask. An offer, shared goal, evidence, or apology might make a real difference. The DM determines how the NPC responds given their circumstances.'],
        ['Match the approach', 'Persuasion is an appeal. Deception is a lie or misdirection. Intimidation applies pressure. Insight helps you read behavior or intent. You can describe your character’s words in plain language.'],
        ['Read the stakes', 'Some requests are welcome, some are unacceptable, and some prompt a check. A successful social roll works within the situation. When an approach fails, ask what changed and decide whether to offer something different or try another route.'],
      ], example: 'A sentry refuses to leave a post unguarded. You offer to wait while they fetch a supervisor. That request respects their duty and might get a different answer.',
      questions: [
        ['You present an honest offer so an uncertain NPC agrees to help. What check could fit?', ['Deception', 'Persuasion', 'Stealth'], 1, 'An honest appeal fits Persuasion. Whether dice are needed depends on how the NPC receives the offer.'],
        ['You want to tell whether the witness seems afraid. Which skill fits?', ['Insight', 'Performance', 'History'], 0, 'Insight can reveal clues in behavior and intent.'],
      ] },
  ] },
  { title: 'Take a combat turn', lessons: [
    { id: 'turns', title: 'Initiative and the action economy', source: 'play', objective: 'Take a complete turn and keep track of what you can still do.',
      teach: [
        ['Rounds and initiative', 'Initiative establishes turn order. A round is about six seconds in the game. Everyone rolls a d20 and adds their Dexterity modifier; the highest goes first.'],
        ['Your turn', 'You can move up to your Speed and take one action. You can split movement around the action. Take a Bonus Action only if something gives you one. Your Reaction responds to a specific trigger and refreshes at the start of your turn.'],
        ['Choose a goal', 'Common actions include Attack, Dash for more movement, Disengage to move without provoking Opportunity Attacks that turn, Dodge to defend, Help to assist, and Ready to respond to a trigger. You can also propose something improvised.'],
      ], example: 'With Speed 30 feet, you move 15 feet to reach a foe, take the Attack action, then use your remaining 15 feet. Walking out of reach can provoke an Opportunity Attack. A feature might let you Disengage as a Bonus Action.',
      questions: [
        ['You want to move farther this turn and can spend your action. Which do you choose?', ['Dodge', 'Dash', 'Ready'], 1, 'Dash gives extra movement equal to your Speed for the current turn.'],
        ['You already used your Reaction. When is it available again?', ['At the start of your next turn', 'After any enemy finishes moving', 'As soon as you roll another die'], 0, 'A used Reaction refreshes at the start of your next turn.'],
      ] },
    { id: 'attacks', title: 'Attacks, cover, and damage', source: 'play', objective: 'Resolve a weapon attack and understand position, critical hits, and damage resistance.',
      teach: [
        ['Resolve the hit', 'Choose the target, check reach or range, apply relevant modifiers, then roll against AC. On a critical hit, roll the attack’s damage dice twice and add the flat modifiers once.'],
        ['Position and cover', 'Half cover gives +2 to AC and Dexterity saves. Three-quarters cover gives +5. Total cover prevents direct targeting. Position can also affect Advantage, Disadvantage, or whether you can attack at all.'],
        ['Damage and resistance', 'After a hit, determine how much damage you deal, then apply relevant defenses. Resistance halves applicable damage, Vulnerability doubles it, and Immunity prevents it. Record the result on the affected creature.'],
      ], example: 'A target has AC 13 and half cover. Its effective AC against your shot is 15. Your 16 hits. You roll 8 damage, but the target has Resistance to the damage type, so it loses 4 HP.',
      questions: [
        ['A normal hit deals 1d8 + 3. What do you roll on a critical hit?', ['2d8 + 3', '2d8 + 6', '1d8 + 6'], 0, 'Double the damage dice. The fixed +3 is added once.'],
        ['An enemy has AC 14 and half cover. What attack total hits exactly?', ['14', '15', '16'], 2, 'Half cover adds 2 AC, so the required total is 16.'],
      ] },
    { id: 'survival', title: 'Damage, falling to 0 HP, and rests', source: 'glossary', objective: 'Know when a character is in danger and how to recover.',
      teach: [
        ['Loss of Hit Points', 'Temporary HP absorb damage before your regular HP. They are a buffer and don’t heal you. Reaching 0 HP can knock a character Unconscious or kill them outright if the remaining damage is large enough.'],
        ['Death saves and help', 'When a character starts their turn at 0 HP and is not stable, they usually roll a death save. A 10 or higher succeeds. Three successes stabilize them, and three failures kill them. A natural 1 counts as two failures and a natural 20 restores 1 HP. Healing restores consciousness if it raises HP above 0.'],
        ['Rests and resources', 'A Short Rest takes one hour and can let you spend Hit Dice to heal. A Long Rest normally takes at least eight hours and restores health and many resources. Read each class feature or spell slot rule to see which rest brings it back.'],
      ], example: 'A companion starts their turn at 0 HP with no recorded saves. They roll 13 and mark one success. Before their next turn, an ally restores 4 HP, so they wake up and their death save tallies reset.',
      questions: [
        ['A character at 0 HP rolls a natural 20 on a death save. What happens?', ['They stay at 0 with one success', 'They regain 1 HP', 'They regain all HP'], 1, 'A natural 20 on a death saving throw brings the character back to 1 HP.'],
        ['You finish a Short Rest and want to heal. What do most characters spend?', ['Hit Dice', 'A weapon attack', 'Their proficiency bonus'], 0, 'You can spend Hit Dice to heal during a Short Rest.'],
      ] },
  ] },
  { title: 'Use magic', lessons: [
    { id: 'spells', title: 'Cast a spell and manage slots', source: 'magic', objective: 'Read a spell entry and decide when and how you can cast it.',
      teach: [
        ['What you can cast', 'Cantrips generally cost no spell slots. Levelled spells usually use a slot of the spell’s level or higher. Check whether a spell is known, prepared, or available through a feature. A Wizard’s spellbook and prepared list serve different purposes.'],
        ['Check the spell entry', 'Read timing, range, target, components, and duration. Some spells ask for your attack roll. Others ask the target for a saving throw against your spell save DC. Only upcast if the spell’s description gives a benefit you want.'],
        ['Rituals and limits', 'A spell with the Ritual tag can take an extra ten minutes to cast without a spell slot when you qualify to cast it that way. Check the casting time even when a spell uses no slot.'],
      ], example: 'Your Wizard has Shield prepared. An attack would hit, so you can cast Shield using your Reaction and a slot if you qualify. Later, you can cast a suitable ritual from your spellbook because Wizards can cast rituals straight from the book.',
      questions: [
        ['A spell says the target makes a Wisdom save. Who rolls?', ['The caster rolls an attack', 'The target rolls against the caster’s spell save DC', 'Both roll Initiative'], 1, 'The target makes the named saving throw.'],
        ['You are out of spell slots. Can you normally cast a cantrip you know?', ['Yes, if its casting requirements are met', 'No, all spells cost slots', 'Only after a Long Rest'], 0, 'Cantrips are level-0 spells and normally spend no slot.'],
      ] },
    { id: 'concentration', title: 'Concentration and conditions', source: 'glossary', objective: 'Keep track of ongoing effects and know what can interrupt them.',
      teach: [
        ['One effect at a time', 'You can maintain one Concentration effect. Starting another ends the first. You can still cast a spell that doesn’t require Concentration when its other requirements are met.'],
        ['Taking damage', 'When you take damage while concentrating, make a Constitution save. The DC is 10 or half the damage rounded down, whichever is higher. A failure ends Concentration. Incapacitated also ends it.'],
        ['Read the exact condition', 'A condition applies its listed effects for its duration. For example, Grappled sets Speed to 0 and Prone changes how attacks work. Conditions and the rules that end them are recorded separately from HP.'],
      ], example: 'You are concentrating on Bless and take 14 damage. Half is 7, so the DC is 10. If you pass, Bless continues. If you later start another Concentration spell, Bless ends.',
      questions: [
        ['You are concentrating and take 24 damage. What is the save DC?', ['10', '12', '24'], 1, 'Half of 24 is 12, which exceeds the minimum DC of 10.'],
        ['You start a second Concentration spell while maintaining the first. What happens?', ['Both continue', 'The first ends', 'You roll to see which remains'], 1, 'Beginning another concentration effect ends the first one.'],
      ] },
  ] },
  { title: 'Put it together', lessons: [
    { id: 'capstone', title: 'Practice adventure · The signal tower', source: 'play', objective: 'Put exploration, conversation, rolls, and combat decisions together.',
      teach: [
        ['The situation', 'A storm has knocked out a hilltop beacon. You and a companion need to relight it before a boat reaches the rocks. A nervous watchkeeper guards the tower entrance. A loose ladder reaches a side hatch.'],
        ['Choose your approach', 'You could explain the danger to the watchkeeper, study the ladder to see whether it is secure, or look for another way in. State what you want and how you’ll attempt it. A useful offer might avoid a risky climb altogether.'],
        ['Read the consequences', 'Once you enter, a creature blocks the stairs. Your companion can handle the lantern if you distract it. In a fight, plan around your Speed, reach, and action. Decide what you’ll do if the first attempt fails.'],
      ], example: 'You explain the ship is headed into danger. The watchkeeper loans you a lantern and points out a route. In the tower, you use Disengage to move past a foe safely while your companion heads for the beacon.',
      questions: [
        ['The watchkeeper offers help as soon as you explain the danger. Which roll is required?', ['Persuasion', 'Insight', 'No roll is needed'], 2, 'The watchkeeper is already willing. You can accept the help and move the story forward.'],
        ['You roll 10 with a +4 Athletics modifier for a DC 14 climb. What happens?', ['Your climb succeeds', 'You must beat 14', 'The ladder breaks automatically'], 0, '10 + 4 equals the DC, so you succeed.'],
        ['You need to walk out of a creature’s reach without provoking an Opportunity Attack. Which action helps?', ['Dash', 'Disengage', 'Study'], 1, 'Disengage protects your movement against Opportunity Attacks for the rest of the turn.'],
        ['You are maintaining Concentration and take 8 damage. What do you roll?', ['DC 4 Dexterity save', 'DC 10 Constitution save', 'No roll until you are at 0 HP'], 1, 'The minimum Concentration save DC is 10. It’s a Constitution save.'],
      ] },
  ] },
]

// ---------------------------------------------------------------------------
// For the Dungeon Master. General table advice is marked as advice; rules
// statements (DC ladder, group checks, passive checks, initiative) are the
// same in the 2014 and 2024 core rules unless a note says otherwise.
// ---------------------------------------------------------------------------
const dmUnits = [
  { title: 'Before the first session', lessons: [
    { id: 'dm', title: 'What a Dungeon Master does', source: 'dm', objective: 'Know your three jobs and the shape of a session.',
      teach: [
        ['Three jobs', 'You describe the world, you decide what happens when the characters act, and you play everyone who is not a player character. You are not the players’ opponent. The monsters want to win; you want the table to have a good evening.'],
        ['The loop you run', 'Describe the situation and end with “What do you do?” Listen to what a player wants and how they try it. Decide: it just works, it cannot work, or it is uncertain, in which case you ask for a roll. Then describe the result and the new situation.'],
        ['The shape of a session', 'Open with a one-minute recap. Start in a scene where something is already happening. Aim for a mix: something to explore, someone to talk to, something to fight. Stop at a moment that makes people want the next session, and note where everyone is.'],
      ], example: 'You say: “Rain hammers the inn’s shutters. The door bangs open and a soaked child shouts that the miller’s cart has gone into the river. What do you do?” You have set a scene, given a problem, and handed the choice to the players.',
      questions: [
        ['A player says “I climb onto the cart to reach the driver.” What is your first decision?', ['Which monster attacks next', 'Whether this simply works, cannot work, or is uncertain enough for a roll', 'How much damage the player takes'], 1, 'Every action goes through the same decision: automatic, impossible, or uncertain. Only uncertain actions need dice.'],
        ['What is a good way to end a description?', ['“Roll initiative.”', '“What do you do?”', '“Any questions about the rules?”'], 1, 'Handing the choice back to the players keeps them acting instead of listening.'],
      ] },
    { id: 'dm-session-zero', title: 'Session zero basics', source: 'dm', objective: 'Agree on the game before you play it.',
      teach: [
        ['Why hold one', 'Session zero is a short conversation before the first adventure. It is table advice, not a rule, but it prevents most first-game problems. Twenty minutes at the start of your first evening is enough.'],
        ['What to agree', 'Which rulebooks you use (2014 or 2024). The tone: heroic, funny, scary. Anything a player does not want in the game, and what happens off-screen instead. How long a session lasts, how often you play, and what you do when someone is absent.'],
        ['Tie the party together', 'Ask each player to say how their character knows one other character, and why they would go on this adventure. A party that already has a reason to travel together saves you from a slow, awkward first scene.'],
      ], example: 'You tell your friends: “We use the 2024 rules, sessions run about three hours with a break, and this is a light-hearted forest mystery. Is there anything you would rather not see in the story?” One player says no spiders. You swap the spider lair for wolves.',
      questions: [
        ['A player says they dislike a theme you planned. What is the best response at session zero?', ['Change or remove it, or keep it off-screen', 'Tell them the adventure is already written', 'Make them roll to resist it'], 0, 'This is the purpose of session zero. Adjusting before play is far easier than repairing a bad evening.'],
        ['Why ask how the characters know each other?', ['It decides initiative order', 'It gives the party a reason to act together from the first scene', 'It is required before rolling ability scores'], 1, 'Shared history gets the group moving without a forced meeting scene.'],
      ] },
  ] },
  { title: 'At the table', lessons: [
    { id: 'dm-checks', title: 'Call for a check and set the DC', source: 'dm', objective: 'Decide when to roll, which ability to use, and how hard it is.',
      teach: [
        ['Roll only when it matters', 'Ask for a check when the outcome is uncertain and failing would change something. Walking across a room needs no roll. Neither does something impossible. If a player announces “I roll Perception,” ask what their character is doing first.'],
        ['Pick the ability, then the skill', 'Choose the ability that fits the approach: Strength to force, Dexterity to be nimble, Intelligence to reason, Wisdom to notice, Charisma to influence. If one of the character’s skills fits, they add their proficiency bonus. Say it aloud as “a Strength (Athletics) check.”'],
        ['Set the Difficulty Class', 'Use this ladder: 5 very easy, 10 easy, 15 medium, 20 hard, 25 very hard, 30 nearly impossible. For a level-1 party, most checks should be 10 or 15. Give Advantage for a clever plan or good tools and Disadvantage for bad conditions, instead of inventing odd numbers.'],
        ['Group and passive checks', 'When the whole party attempts something together, such as sneaking, everyone rolls, and the group succeeds if at least half succeed. A passive score is 10 plus the character’s modifier; use it to decide what characters notice without asking for a roll that would tip them off.'],
      ], example: 'The Rogue wants to pick an ordinary lock while guards approach. Uncertain, and failure matters. You say: “Make a Dexterity check with thieves’ tools, DC 15.” The Rogue rolls 9 and adds +5 for a total of 14. The lock holds, and the footsteps are closer.',
      questions: [
        ['A character wants to jump a gap that is a moderate challenge for a trained person. Which DC fits?', ['5', '15', '25'], 1, 'Medium is DC 15. A character with +5 succeeds about half the time.'],
        ['Four characters sneak past a camp. Their Stealth totals are 17, 12, 9 and 15 against DC 12. What happens?', ['The group fails because one failed', 'The group succeeds because at least half succeeded', 'Only the three who succeeded get past'], 1, 'In a group check, the group succeeds when at least half of its members succeed. Three of four did.'],
        ['A character has a Wisdom (Perception) modifier of +3. What is their passive Perception?', ['3', '13', '23'], 1, 'A passive score is 10 plus the modifier.'],
      ] },
    { id: 'dm-combat', title: 'Run a combat round', source: 'play', objective: 'Keep a fight moving from initiative to the end of the round.',
      teach: [
        ['Start the fight', 'When a fight breaks out, describe who is where, then everyone rolls Initiative: a d20 plus Dexterity modifier. Roll once for each group of identical monsters. Write the names in order from highest to lowest; that order repeats every round.'],
        ['Run each turn', 'Call the name, remind them of the situation in one sentence, and ask what they do. On a turn a creature can move up to its Speed and take one action, plus a Bonus Action if a feature gives one. For an attack, compare the total with the target’s Armor Class and say “hit” or “miss.”'],
        ['Run the monsters', 'A stat block gives you everything: Armor Class, hit points, Speed, and each attack’s bonus and damage. You can use the average damage printed in the stat block instead of rolling. Track monster hit points on paper, counting damage up from zero.'],
        ['Keep it quick', 'Tell the next player they are “on deck” so they can plan. Describe hits and misses in a few words. When the outcome is no longer in doubt, let the last enemies flee or surrender instead of rolling out every hit point.'],
      ], example: 'Initiative: Nim 18, goblins 13, Mira 9. “Nim, two goblins are on the bridge, thirty feet away. What do you do?” Nim shoots: 14 against AC 15, a miss. The goblins go: one attacks Mira with +4, rolls 12 for 16 against her AC 18, a miss. “Mira, they are right in front of you. You’re up.”',
      questions: [
        ['Three identical wolves join a fight. How do you roll their Initiative?', ['Once for the group', 'They automatically go last', 'Each player rolls for one wolf'], 0, 'Rolling once for a group of identical monsters keeps the order short. They all act on that count.'],
        ['A goblin’s stat block says “Hit: 5 (1d6 + 2) slashing damage.” What may you do on a hit?', ['Deal 5 damage, or roll 1d6 + 2', 'Deal 5 damage and also roll 1d6 + 2', 'Ask the player to choose the damage'], 0, 'The first number is the average. Using it is faster; rolling is more swingy. Either is fine.'],
        ['A monster’s attack total equals the character’s Armor Class. What do you say?', ['Miss', 'Hit', 'Roll again'], 1, 'An attack hits when the total equals or exceeds the target’s Armor Class.'],
      ] },
    { id: 'dm-improv', title: 'Say yes and improvise', source: 'dm', objective: 'Handle the plan you did not prepare for.',
      teach: [
        ['Find the yes', 'Players will try things you never imagined. This is table advice rather than a rule: look for a way it could work. “Yes” if it is reasonable. “Yes, but” if it has a cost or a risk. “No, but” if it cannot work as stated and you can offer something close.'],
        ['Use the tools you already have', 'Almost any stunt is an ability check with a DC from the ladder, sometimes with Advantage or Disadvantage. Any surprise creature can reuse a stat block you already have with a new description. You do not need a special rule for each idea.'],
        ['Fail forward', 'A failed roll should change the situation, not stop the game. The lock opens but the pick snaps. The guard believes you but insists on coming along. Never hide the one clue the adventure needs behind a single roll.'],
      ], example: 'A player asks, “Can I swing on the chandelier and kick the bandit off the balcony?” You answer: “Yes. Make a Strength (Athletics) check, DC 15. If you fail, you still land on the balcony, but you fall Prone.” The table now has a clear risk and a fun moment either way.',
      questions: [
        ['A player proposes something risky that no rule covers. What do you do?', ['Say the rules do not allow it', 'Pick an ability check and a DC, and say what failure would cost', 'Pause the game to search the rulebook'], 1, 'An ability check against a DC is the general tool for anything the rules do not spell out.'],
        ['The party fails the roll to find the only clue to the next location. What is a good ruling?', ['The adventure ends', 'They find it, but it costs time and the enemy is now warned', 'They roll again until they succeed'], 1, 'Failing forward keeps the story moving and still makes the failure matter.'],
      ] },
    { id: 'dm-pacing', title: 'Pacing and sharing the spotlight', source: 'dm', objective: 'Keep energy up and give every player a turn to shine.',
      teach: [
        ['Read the table', 'This lesson is table advice. If players lean in, let the scene run. If they check phones, cut to the next interesting moment: “After an hour’s walk you reach the mill.” You are allowed to skip travel, shopping and anything nobody is enjoying.'],
        ['Share the spotlight', 'Quiet players often have ideas and no opening. Ask by character name: “Fern, you know this forest. What do you notice?” After one player has had a long scene, turn to someone who has not acted for a while.'],
        ['Plan the evening', 'For a three-hour first session, one fight, one conversation and one puzzle or exploration scene are plenty. Take a ten-minute break in the middle. If a rule question takes more than a minute, make a ruling, play on, and look it up afterwards.'],
      ], example: 'A debate about which path to take has circled for ten minutes. You say: “While you talk, the light is fading. You hear wolves to the east. Which way do you go?” The decision takes thirty seconds.',
      questions: [
        ['The party has spent fifteen minutes haggling over rope while two players sit silent. What helps most?', ['Wrap up the purchase in one sentence and move to the next scene', 'Add more shop items', 'Ask the silent players to roll Persuasion'], 0, 'Summarising a scene that has run its course returns the evening to everyone.'],
        ['Nobody remembers the exact rule and the fight has stalled. What do you do?', ['Stop until you find the page', 'Make a fair ruling now and check the rule after the session', 'Let the loudest player decide'], 1, 'A quick, transparent ruling keeps the game moving. You can correct it next time.'],
      ] },
    { id: 'dm-mistakes', title: 'Common first-session mistakes', source: 'dm', objective: 'Avoid the problems most new Dungeon Masters run into.',
      teach: [
        ['Planning a plot instead of a situation', 'If you script what the players will do, they will do something else. Prepare a place, the people in it, what they want, and what happens if nobody interferes. Then react. Do not force the party back onto your path.'],
        ['Too much, too long', 'New DMs often prepare five fights and finish one. Fights take longer than you expect, and level-1 characters are fragile. Start with a few weak enemies. You can always add a second wave; you cannot easily remove one.'],
        ['Playing against the players', 'Hidden “gotcha” traps, punishing a player for a clever idea, or arguing a rule to win makes the table tense. Be the characters’ biggest fan while playing honest, dangerous enemies. Roll in the open if it helps trust.'],
        ['A short checklist', 'Before you start: the opening scene, three names for surprise characters, the stat blocks you need, and the characters’ Armor Class and passive Perception on a note. During play: describe, ask “What do you do?”, and take a break. Afterwards: ask what everyone enjoyed.'],
      ], example: 'You planned for the party to sneak into the mill, but they knock on the door and ask to speak to the bandit leader. Instead of blocking the idea, you let the leader come out, give her a reason to talk, and use the scene you prepared inside as what happens if talks fail.',
      questions: [
        ['Your players ignore the road you prepared and head into the hills. What is the better response?', ['An invisible wall turns them around', 'Move one of your prepared scenes into the hills', 'End the session'], 1, 'Prepared material can move. The players never need to know the ruined shrine was meant to be on the road.'],
        ['How much should you prepare for a first three-hour session?', ['Six fights and a dungeon', 'One fight, one conversation and one exploration scene', 'Nothing at all'], 1, 'A small plan you can finish is better than a large one you rush.'],
      ] },
  ] },
]

// Where the 2014 and 2024 rulebooks differ on something a lesson mentions.
const editionNotes = {
  dice: 'The 2024 rulebooks call ability checks, saving throws and attack rolls “D20 Tests.” The 2014 books have no single name for them. The rules are the same.',
  origins: 'This lesson follows the 2024 rules, which the character builder in this app uses. In the 2014 rules, ability score increases come from your race instead of your background, and backgrounds do not grant a feat.',
  explore: 'Hiding differs by edition. In 2024 the Hide action is a DC 15 Dexterity (Stealth) check. In 2014 your Stealth total is compared with the Wisdom (Perception) of anyone who might notice you.',
  turns: 'Surprise differs by edition. In 2014 a surprised creature cannot move or act on its first turn. In 2024 it has Disadvantage on its Initiative roll instead.',
  spells: 'Casting two spells in one turn differs by edition. In 2024 you can spend only one spell slot per turn. In 2014, if you cast a spell as a Bonus Action, the only other spell you can cast that turn is a cantrip with a casting time of one action.',
  concentration: 'The 2024 rules cap the Concentration save DC at 30. The 2014 rules have no cap.',
  'dm-session-zero': 'The 2024 Dungeon Master’s Guide describes session zero. The 2014 core books do not use the term, but the advice applies to either edition.',
}

const minutes = { capstone: 8, 'dm-checks': 7, 'dm-combat': 8, sheet: 7, turns: 7 }

// Interactive practice attached to a lesson. Shapes:
//   roll   { type, kind: 'check' | 'advantage' | 'attack' }
//   sheet  { type, premade, prompts: [[question, partId, explanation]] }
//   odds   { type }
//   walk   { type, title, intro, premade?, steps: [step] }
// A walk step has `title`, `text`, an optional `uses` (movement | action |
// bonus | reaction) and either `choices` ([label, isBest, feedback]) or `roll`
// ({ label, count, sides, bonus, target?, targetLabel?, success?, failure?, done? }).
export const SHEET_PARTS = ['ac', 'hp', 'speed', 'initiative', 'attack', 'perception', 'proficiency']
export const TURN_RESOURCES = ['movement', 'action', 'bonus', 'reaction']

const activities = {
  dice: { type: 'roll', kind: 'check' },
  advantage: { type: 'roll', kind: 'advantage' },
  attacks: { type: 'roll', kind: 'attack' },
  'dm-checks': { type: 'odds' },
  sheet: { type: 'sheet', premade: 'fighter-1', prompts: [
    ['A goblin’s attack roll totals 16. Which number tells you whether it hits you?', 'ac', 'Armor Class. An attack hits if its total equals or beats your AC.'],
    ['You swing your longsword. Which number do you add to the d20?', 'attack', 'Your attack bonus: your ability modifier plus your proficiency bonus, already added together.'],
    ['The goblin hits you for 4 damage. Which number goes down?', 'hp', 'Hit points. At 0 you fall Unconscious.'],
    ['The DM asks for a Wisdom (Perception) check. Which number do you add?', 'perception', 'Your Perception skill modifier. Skills you are proficient in are marked on the sheet.'],
    ['A fight starts and everyone rolls Initiative. Which number do you add?', 'initiative', 'Your Initiative modifier, which is normally your Dexterity modifier.'],
    ['A door is 25 feet away. Which number tells you whether you can reach it with this turn’s movement?', 'speed', 'Speed is how many feet you can move on your turn.'],
  ] },
  turns: { type: 'walk', premade: 'fighter-1', title: 'Walk one turn: the goblin at the gate',
    intro: 'You are Mira Ironvale, a level 1 Fighter with a longsword and shield. You have 6 of your 11 hit points left. A goblin (Armor Class 15, 7 hit points) stands 20 feet away, next to your wounded friend Pip. It is your turn.',
    steps: [
      { title: 'What do you have this turn?', text: 'Before choosing, remember what a turn gives you.', choices: [
        ['Movement up to my Speed, one action, a Bonus Action if a feature gives me one, and one Reaction', true, 'Right. You can use them in any order and split your movement around your action.'],
        ['One action only', false, 'You also get movement up to your Speed, and possibly a Bonus Action and a Reaction.'],
        ['Two actions', false, 'A normal turn has one action. Some features, such as a Fighter’s Action Surge at level 2, can add one.'],
      ] },
      { title: 'Move', text: 'Your Speed is 30 feet. The goblin is 20 feet away. A longsword reaches 5 feet.', uses: 'movement', choices: [
        ['Walk 20 feet to stand next to the goblin', true, 'You have used 20 of your 30 feet. The other 10 feet are still available later this turn.'],
        ['Take the Dash action to get there', false, 'Dash spends your action to gain extra movement. You do not need it: 20 feet is within your Speed.'],
        ['Stay where I am and shout a warning', false, 'You may, but a longsword cannot reach a target 20 feet away. Moving costs you nothing here.'],
      ] },
      { title: 'Action', text: 'You are next to the goblin. What do you do with your action?', uses: 'action', choices: [
        ['Take the Attack action with my longsword', true, 'A Fighter’s most reliable choice. Roll to hit.'],
        ['Take the Dodge action', false, 'Dodge makes you harder to hit until your next turn. It is useful when you are in real danger, but the goblin would still be standing next to Pip.'],
        ['Cast a spell', false, 'Mira is a Fighter and knows no spells. Your sheet lists what your character can do.'],
      ] },
      { title: 'Roll to hit', text: 'Roll a d20 and add your attack bonus of +5. You hit if the total is 15 or more, the goblin’s Armor Class.',
        roll: { label: 'Roll the attack', count: 1, sides: 20, bonus: 5, target: 15, targetLabel: 'AC 15',
          success: 'A hit. Next you roll damage.',
          failure: 'A miss. Your blade glances off its shield. That is normal: with +5 against AC 15 you miss nine times in twenty. Your action is spent, but your turn is not over. Continue to see how damage works on a hit.' } },
      { title: 'Roll damage', text: 'On a hit, a longsword deals 1d8 + 3 slashing damage: one d8 for the sword, plus 3 for your Strength. The goblin has 7 hit points.',
        roll: { label: 'Roll damage', count: 1, sides: 8, bonus: 3, target: 7, targetLabel: 'the goblin’s 7 hit points',
          success: 'That is enough to drop the goblin to 0 hit points. It falls.',
          failure: 'The goblin is hurt but still standing. The DM subtracts the damage from its hit points.' } },
      { title: 'Bonus Action', text: 'You are at 6 of 11 hit points. Your Second Wind feature uses a Bonus Action.', uses: 'bonus', choices: [
        ['Use Second Wind to regain hit points', true, 'Good. It costs only your Bonus Action, which you would otherwise not use this turn.'],
        ['Attack again as a Bonus Action', false, 'You can only take a Bonus Action that a feature, spell or rule gives you. Mira has nothing that grants a Bonus Action attack.'],
        ['Skip it', false, 'Allowed, but you are hurt and Second Wind is ready. A Bonus Action you do not use is lost at the end of the turn.'],
      ] },
      { title: 'Second Wind', text: 'Second Wind restores 1d10 + 1 hit points at level 1. You cannot go above your maximum of 11.',
        roll: { label: 'Roll Second Wind', count: 1, sides: 10, bonus: 1, done: 'Add that to your 6 hit points, up to your maximum of 11.' } },
      { title: 'Rest of your movement', text: 'You have 10 feet of movement left. Suppose the goblin is still standing next to you.', choices: [
        ['Stay within its reach and step between it and Pip', true, 'Moving around a creature without leaving its reach is safe, and now it must deal with you first.'],
        ['Walk 10 feet away from the goblin', false, 'Leaving an enemy’s reach lets it use its Reaction to make an Opportunity Attack against you, unless you took the Disengage action.'],
      ] },
      { title: 'End of turn', text: 'Your turn is over. You still have your Reaction until your next turn begins.', uses: 'reaction', choices: [
        ['If the goblin walks out of my reach, I can use my Reaction for an Opportunity Attack', true, 'Yes. A Reaction happens when its trigger occurs, often on someone else’s turn, and you get one per round.'],
        ['I can use my Reaction to move again right now', false, 'A Reaction always needs a trigger, such as an enemy leaving your reach.'],
      ] },
    ] },
  'dm-combat': { type: 'walk', title: 'Run one round: two goblins on the bridge',
    intro: 'You are the Dungeon Master. Two goblins (Armor Class 15, 7 hit points each, scimitar +4 to hit for 5 damage) block a rope bridge. The party is Nim the Rogue and Mira the Fighter (Armor Class 18). A goblin has just drawn its blade.',
    steps: [
      { title: 'The fight starts', text: 'What do you say?', choices: [
        ['“Roll Initiative.” I roll once for both goblins', true, 'Everyone rolls a d20 plus Dexterity modifier. One roll covers a group of identical monsters.'],
        ['“Nim spoke first, so Nim attacks.”', false, 'Initiative decides the order, not who speaks fastest. That keeps quieter players in the fight.'],
        ['I roll separately for each goblin', false, 'That is allowed, but one roll for identical monsters is faster and easier to track.'],
      ] },
      { title: 'Goblin Initiative', text: 'A goblin’s Dexterity modifier is +2. Roll for the pair.',
        roll: { label: 'Roll goblin Initiative', count: 1, sides: 20, bonus: 2,
          done: 'Write that number next to “Goblins,” then list everyone from highest to lowest. If a goblin ties with a player, you decide who goes first. For this walk-through, say Nim goes first, then the goblins, then Mira.' } },
      { title: 'First turn: Nim', text: 'Nim’s player is looking at you.', choices: [
        ['“Nim, you’re up. The nearer goblin is 30 feet away on the bridge. What do you do?”', true, 'Name, situation in a sentence, then the question. The player decides; you do not pick their action.'],
        ['“Nim, roll a d20.”', false, 'Ask what the character does first. The action decides which roll, if any, is needed.'],
      ] },
      { title: 'Nim shoots', text: 'Nim attacks the nearer goblin with a shortbow and tells you the total is 14. The goblin’s Armor Class is 15.', choices: [
        ['“The arrow skips off its shield. A miss. Goblins, your turn.”', true, '14 is below 15. A short description and straight on to the next turn keeps the pace.'],
        ['“Close enough, that hits.”', false, 'An attack needs to equal or beat the Armor Class. Being consistent is what makes hits feel earned.'],
      ] },
      { title: 'Goblins’ turn', text: 'The nearer goblin runs up and slashes at Mira. Its scimitar is +4 to hit and Mira’s Armor Class is 18.',
        roll: { label: 'Roll the goblin’s attack', count: 1, sides: 20, bonus: 4, target: 18, targetLabel: 'AC 18',
          success: 'A hit. Tell Mira’s player she takes 5 slashing damage (the average in the stat block), or roll 1d6 + 2. The player subtracts it from her hit points.',
          failure: 'A miss. “Its blade rings off your shield.” The second goblin would act now in the same way.' } },
      { title: 'Mira improvises', text: 'On her turn, Mira’s player asks: “Can I shove the goblin off the bridge?”', choices: [
        ['“Yes. Make a Strength (Athletics) check, DC 15. If you succeed, it goes over the side.”', true, 'A clear ruling, a check from the ladder, and a visible stake. Both rulebooks also have their own shove rules; you can read them later and use them next time.'],
        ['“No, there is no rule for that.”', false, 'There nearly always is: an ability check against a DC. Saying yes to reasonable ideas is what makes players try things.'],
        ['“Let me find the exact rule.” You read for ten minutes', false, 'A quick, fair ruling now beats a perfect one later. Make a note and check after the session.'],
      ] },
      { title: 'End of the round', text: 'Everyone has acted once.', choices: [
        ['Go back to the top of the order and start round two with Nim', true, 'The order repeats every round until the fight ends. Nobody rolls Initiative again.'],
        ['Everyone rolls Initiative again', false, 'Initiative is rolled once per fight and the order stays the same.'],
      ] },
    ] },
}

function decorate(trackId, units) {
  return units.map((unit) => ({ ...unit, track: trackId, lessons: unit.lessons.map((lesson) => ({
    ...lesson, track: trackId, minutes: minutes[lesson.id] ?? 5,
    ...(editionNotes[lesson.id] ? { editionNote: editionNotes[lesson.id] } : {}),
    ...(activities[lesson.id] ? { activity: activities[lesson.id] } : {}),
  })) }))
}

export const academyTracks = [
  { id: 'player', title: 'Learn to play', short: 'Player path',
    intro: 'Never played? Start here. Dice first, then your character sheet, then a full combat turn.',
    next: { to: '/companion/premades', label: 'Pick a ready-made character', alt: { to: '/companion/create', label: 'Build your own' },
      text: 'You know enough to play. The next step is a character.' },
    units: decorate('player', playerUnits) },
  { id: 'dm', title: 'For the Dungeon Master', short: 'Dungeon Master path',
    intro: 'Running the game for friends? These lessons cover what you actually do during a session. Take the player path first if the rules are new to you.',
    next: { to: '/dm-helper', label: 'Open the DM Helper', text: 'You are ready to run a table. Prepare your first session.' },
    units: decorate('dm', dmUnits) },
]

export const academyUnits = academyTracks.flatMap(({ units }) => units)
export const academyLessons = academyUnits.flatMap(({ lessons }) => lessons)
export const ACADEMY_PROGRESS_KEY = 'dnd-companion:academy-course:v2'

export function gradeLesson(lesson, answers) {
  return lesson.questions.map(([, , correct], index) => answers[index] === correct)
}

// Progress is stored as a JSON array of passed lesson ids.
export function parseProgress(raw) {
  const known = new Set(academyLessons.map(({ id }) => id))
  try {
    const saved = JSON.parse(raw)
    return Array.isArray(saved) ? [...new Set(saved.filter((id) => typeof id === 'string' && known.has(id)))] : []
  } catch {
    return []
  }
}

export function trackProgress(track, passed) {
  const done = new Set(passed)
  const lessons = track.units.flatMap((unit) => unit.lessons)
  return { done: lessons.filter(({ id }) => done.has(id)).length, total: lessons.length, next: lessons.find(({ id }) => !done.has(id)) ?? null }
}

// Resolves a d20 roll. `rolls` holds one die, or two for Advantage/Disadvantage.
// Only attack rolls treat a natural 20 as an automatic hit and a natural 1 as
// an automatic miss; checks and saves compare the total.
export function resolveD20({ rolls, mode = 'normal', modifier = 0, target, attack = false }) {
  const kept = mode === 'advantage' ? Math.max(...rolls) : mode === 'disadvantage' ? Math.min(...rolls) : rolls[0]
  const total = kept + modifier
  const critical = attack && kept === 20
  const fumble = attack && kept === 1
  return { kept, total, critical, fumble, success: critical || (!fumble && total >= target) }
}

// Chance (0 to 1) that d20 + modifier meets the DC on an ability check.
export function successChance(modifier, dc, mode = 'normal') {
  const faces = Math.min(20, Math.max(0, 21 - (dc - modifier)))
  const single = faces / 20
  if (mode === 'advantage') return 1 - (1 - single) ** 2
  if (mode === 'disadvantage') return single ** 2
  return single
}

export const academySources = {
  play: ['Playing the Game', 'https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game'],
  character: ['Creating a Character', 'https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character'],
  classes: ['Character Classes', 'https://www.dndbeyond.com/sources/dnd/br-2024/character-classes'],
  magic: ['Spells', 'https://www.dndbeyond.com/sources/dnd/br-2024/spells'],
  glossary: ['Rules Glossary', 'https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary'],
  dm: ['DM’s Toolbox', 'https://www.dndbeyond.com/sources/dnd/br-2024/dms-toolbox'],
}

// Question entries contain the prompt, selectable answers, correct index, and reasoning.
export const academyUnits = [
  { title: 'Start playing', lessons: [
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
    { id: 'dice', title: 'Dice, checks, saves, and attacks', source: 'play', lab: 'check', objective: 'Choose the right kind of roll and work out whether it succeeds.',
      teach: [
        ['Read the dice', 'd20 means a twenty-sided die. 2d6 + 3 means roll two six-sided dice, add them together, then add 3. A D20 Test is an ability check, saving throw, or attack roll.'],
        ['Pick the target number', 'Use an ability check for an uncertain task. Use a saving throw when an effect calls for one. Those totals are compared with a Difficulty Class (DC). An attack roll is compared with Armor Class (AC). A tie succeeds.'],
        ['Apply modifiers', 'Add the relevant ability modifier and add proficiency when the rules say it applies. A natural 20 automatically hits on an attack. Ordinary checks and saves compare the final total, even on a 1 or 20.'],
      ], example: 'You climb a wall under pressure. The DM calls for DC 15 Strength (Athletics). You roll 11, add +2 Strength and +2 proficiency, and reach 15. You succeed.',
      questions: [
        ['You roll 12 with a +3 modifier against DC 15. What happens?', ['You fail', 'You succeed', 'You reroll the tie'], 1, '12 + 3 = 15. Meeting the DC succeeds.'],
        ['A spell tells you to make a Dexterity saving throw. What do you roll?', ['A Dexterity saving throw', 'An Acrobatics check', 'An attack against the caster'], 0, 'The spell names the saving throw. Skill proficiency in Acrobatics does not turn it into a skill check.'],
      ] },
    { id: 'advantage', title: 'Advantage, proficiency, and teamwork', source: 'play', lab: 'advantage', objective: 'Handle common roll adjustments without counting a bonus twice.',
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
  { title: 'Build your character', lessons: [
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
        ['Search and Study', 'Search uses Wisdom to notice something, such as a hidden object or tracks. Study uses Intelligence to interpret clues or recall relevant lore. Approach matters: spotting soot on the wall and working out what caused it are different tasks.'],
        ['Stealth and hiding', 'Describe what conceals you and where enemies are looking. In combat, the Hide action has a DC 15 Stealth check and specific requirements for cover or heavy obscurement and enemy line of sight.'],
        ['Time and resources', 'When there’s pressure, ask about marching order, light, route, noise, and the risk of delay. Describe the tool or tactic you’re using. “I check the hinge with a mirror” gives the DM more to work with than “I roll Perception.”'],
      ], example: 'You notice a loose floor tile. Looking beneath it could reveal a wire. Studying the wire might reveal that the hinge pulls it when the door opens. The party can then choose whether to jam the hinge or try a different entrance.',
      questions: [
        ['You have seen the wire and want to deduce what it triggers. What fits best?', ['Study with Investigation', 'Search with Animal Handling', 'Make a Constitution save'], 0, 'Investigation draws a conclusion from evidence that you already have.'],
        ['You want to Hide in combat while standing in clear view. What comes first?', ['Roll Stealth anyway', 'Find concealment or sufficient cover and get out of enemy line of sight', 'Make a Charisma save'], 1, 'A high roll does not bypass the Hide action’s requirements.'],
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
  { title: 'Run a combat turn', lessons: [
    { id: 'turns', title: 'Initiative and the action economy', source: 'play', objective: 'Take a complete turn and keep track of what you can still do.',
      teach: [
        ['Rounds and initiative', 'Initiative establishes turn order. A round is about six seconds in the game. If you’re surprised when combat starts, the revised rules give you Disadvantage on your Initiative roll.'],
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
  { title: 'Use magic and prepare for the table', lessons: [
    { id: 'spells', title: 'Cast a spell and manage slots', source: 'magic', objective: 'Read a spell entry and decide when and how you can cast it.',
      teach: [
        ['What you can cast', 'Cantrips generally cost no spell slots. Levelled spells usually use a slot of the spell’s level or higher. Check whether a spell is known, prepared, or available through a feature. A Wizard’s spellbook and prepared list serve different purposes.'],
        ['Check the spell entry', 'Read timing, range, target, components, and duration. Some spells ask for your attack roll. Others ask the target for a saving throw against your spell save DC. Only upcast if the spell’s description gives a benefit you want.'],
        ['Rituals and limits', 'A spell with the Ritual tag can take an extra ten minutes to cast without a spell slot when you qualify to cast it that way. In 5.5e you can expend only one spell slot to cast spells on a turn. Check the casting time even when a spell uses no slot.'],
      ], example: 'Your Wizard has Shield prepared. An attack would hit, so you can cast Shield using your Reaction and a slot if you qualify. Later, you can cast a suitable ritual from your spellbook using the Wizard’s Ritual Adept feature.',
      questions: [
        ['A spell says the target makes a Wisdom save. Who rolls?', ['The caster rolls an attack', 'The target rolls against the caster’s spell save DC', 'Both roll Initiative'], 1, 'The target makes the named saving throw.'],
        ['You are out of spell slots. Can you normally cast a cantrip you know?', ['Yes, if its casting requirements are met', 'No, all spells cost slots', 'Only after a Long Rest'], 0, 'Cantrips are level-0 spells and normally spend no slot.'],
      ] },
    { id: 'concentration', title: 'Concentration and conditions', source: 'glossary', objective: 'Keep track of ongoing effects and know what can interrupt them.',
      teach: [
        ['One effect at a time', 'You can maintain one Concentration effect. Starting another ends the first. You can still cast a spell that doesn’t require Concentration when its other requirements are met.'],
        ['Taking damage', 'When you take damage while concentrating, make a Constitution save. The DC is 10 or half the damage rounded down, whichever is higher, up to 30. A failure ends Concentration. Incapacitated also ends it.'],
        ['Read the exact condition', 'A condition applies its listed effects for its duration. For example, Grappled sets Speed to 0 and Prone changes how attacks work. Conditions and the rules that end them are recorded separately from HP.'],
      ], example: 'You are concentrating on Bless and take 14 damage. Half is 7, so the DC is 10. If you pass, Bless continues. If you later start another Concentration spell, Bless ends.',
      questions: [
        ['You are concentrating and take 24 damage. What is the save DC?', ['10', '12', '24'], 1, 'Half of 24 is 12, which exceeds the minimum DC of 10.'],
        ['You start a second Concentration spell while maintaining the first. What happens?', ['Both continue', 'The first ends', 'You roll to see which remains'], 1, 'Beginning another concentration effect ends the first one.'],
      ] },
    { id: 'dm', title: 'Think like a Dungeon Master', source: 'dm', objective: 'Prepare a scene, set stakes, and keep the table moving.',
      teach: [
        ['Prepare situations', 'Write down what’s happening, what the NPCs want, and what the players can interact with. Have a few clues and consequences ready, then follow the players’ choices.'],
        ['Make a fair ruling', 'Ask for intent and approach. Decide if the action is possible and whether failure matters. If you call for a check, choose the ability and set the difficulty. Explain obvious stakes so the player can make an informed choice.'],
        ['Share attention', 'Ask quieter players what their characters are doing. Keep initiative, conditions, and time where they matter. If a rule lookup interrupts play, make a transparent ruling and check the rule after the scene.'],
      ], example: 'A jammed door blocks the only route to a necessary clue. The party makes a reasonable attempt. You let it open, but use the roll to decide whether it opens quietly or alerts the watch.',
      questions: [
        ['A critical clue is behind a jammed door. What can a failed check change while keeping the scene moving?', ['Whether the party ever gets a clue', 'How loudly or slowly the door opens', 'Whether players can ask questions again'], 1, 'A cost such as noise creates consequences while keeping the essential clue available.'],
        ['The party proposes an action you didn’t prepare. What’s a good first step?', ['Ask what they want to achieve and how they try', 'Pick the hardest DC immediately', 'Tell them the scene only has scripted choices'], 0, 'Intent and approach tell you what can happen and whether a roll is helpful.'],
      ] },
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

export const academyLessons = academyUnits.flatMap(({ lessons }) => lessons)

export function gradeLesson(lesson, answers) {
  return lesson.questions.map(([, , correct], index) => answers[index] === correct)
}

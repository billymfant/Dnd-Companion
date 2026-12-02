import { useState } from 'react'

const groups = [
  ['Making a ruling', [
    ['Decide whether to roll', 'Ask what they want and how they’ll do it. If the outcome is clear, describe it. If it’s uncertain and failure matters, explain what could go wrong and ask for a check.'],
    ['Ability check, saving throw, or attack?', 'Use a check when a creature attempts something uncertain. Use the saving throw named by a threat or effect. Use an attack roll against AC when an attack calls for one.'],
    ['Difficulty Class (DC)', '5 very easy, 10 easy, 15 moderate, 20 hard, 25 very hard, 30 nearly impossible. Meet or beat the DC or AC. A natural 20 auto-hits on attacks. Ordinary checks and saves use the total.'],
    ['Adventure-critical clue', 'If the party makes a sound attempt, give them the clue. Use the roll to settle how quickly, quietly, or safely they find it.'],
  ]],
  ['Exploration and social play', [
    ['Search · notice a hidden door, read a guard, follow tracks', 'Use Wisdom (Perception) to notice, Insight to read intent, Medicine to diagnose, or Survival to follow tracks or forage.'],
    ['Study · interpret clues, recall lore', 'Use Intelligence (Investigation) to interpret evidence. Use Arcana, History, Nature, or Religion for the relevant lore.'],
    ['Sneak, pick a lock, or force a door', 'Sneak with Dexterity (Stealth). Pick a lock with Dexterity using thieves’ tools and check the lock’s requirements. Force a door with Strength (Athletics), or use object damage rules if attacking it.'],
    ['Influence · talk to a guard, bluff, threaten, calm an animal', 'If the NPC is willing, they agree. If they refuse outright, move on. If they’re on the fence, ask for Persuasion, Deception, Intimidation, or Performance. Use Animal Handling to coax an animal.'],
    ['Help with a check', 'Describe how you help. Choose a relevant skill or tool proficiency you have and aid a nearby ally so their next applicable check has Advantage.'],
    ['Utilize · pull a lever, use an object', 'A simple interaction can usually accompany movement or an action on your turn. Use Utilize if the object requires an action or you need another interaction.'],
    ['Improvise · throw sand, swing from a rope', 'Decide what the attempt can achieve and whether it needs a roll. Tell the player the likely effect and stakes before they commit.'],
  ]],
  ['Combat actions', [
    ['Turn, Bonus Action, Reaction, Initiative', 'Move up to your Speed and take one action. A Bonus Action requires an applicable rule or feature. A Reaction needs a trigger and refreshes at the start of your turn. Surprise gives Disadvantage on Initiative.'],
    ['Attack · hit, grapple, shove', 'Make a weapon attack or Unarmed Strike. A grapple or shove is an Unarmed Strike option that calls for a target saving throw.'],
    ['Dash · run farther', 'Gain extra movement equal to your Speed this turn.'],
    ['Disengage · back away', 'Your movement avoids Opportunity Attacks for the rest of the turn. Being pushed or teleporting normally won’t trigger one.'],
    ['Dodge · defend', 'Until your next turn starts, attackers you can see have Disadvantage against you and you have Advantage on Dexterity saves. Dodge ends if you become Incapacitated or your Speed drops to 0.'],
    ['Hide · get out of sight', 'Make a DC 15 Dexterity (Stealth) check while heavily obscured or behind three-quarters or total cover and outside enemy line of sight. Your roll total becomes the DC to find you.'],
    ['Help an attack · distract an enemy', 'Distract an enemy within 5 feet. An ally gains Advantage on their next attack against it if made before your next turn starts.'],
    ['Magic · cast a spell', 'Check the spell or feature’s action timing, range, and targets. Some require a Bonus Action or Reaction.'],
    ['Ready · wait for a trigger', 'Name a perceivable trigger and prepare an action or movement. Spend the action now and use your Reaction to respond when triggered. Readying a spell requires Concentration.'],
  ]],
  ['Skills and common terms', [
    ['Strength and Dexterity skills', 'Athletics covers physical effort. Acrobatics covers balance. Sleight of Hand covers palming or concealing objects. Stealth covers moving unnoticed.'],
    ['Intelligence skills', 'Arcana covers magic lore, History covers past events, Investigation covers deductions, Nature covers the natural world, and Religion covers gods and rites.'],
    ['Wisdom and Charisma skills', 'Animal Handling, Insight, Medicine, Perception, and Survival use Wisdom by default. Deception, Intimidation, Performance, and Persuasion use Charisma. Constitution has no default skills.'],
    ['Advantage, Disadvantage, and Proficiency', 'Roll two d20s and use the higher or lower result. If both apply, they cancel. Add proficiency when the character has the relevant proficiency.'],
    ['Passive Perception', '10 + the creature’s Perception modifier. Apply +5 for Advantage or −5 for Disadvantage.'],
    ['Concentration', 'Maintain one effect at a time. When damaged, make a Constitution save at DC 10 or half the damage, whichever is greater, up to DC 30.'],
    ['Short Rest and Heroic Inspiration', 'A Short Rest takes one hour and can let you spend Hit Dice to heal. Heroic Inspiration lets you immediately reroll a die and use the new result.'],
    ['Cover', 'Half cover gives +2 AC and Dexterity saves. Three-quarters cover gives +5. Total cover prevents direct targeting.'],
  ]],
]

const quickChoices = [
  ['Should I roll?', 'decide whether to roll'],
  ['Look for clues', 'search'],
  ['Talk to someone', 'influence'],
  ['Pick a lock', 'pick lock'],
  ['Hide', 'hide'],
  ['Get away safely', 'disengage'],
]
const fillerWords = new Set(['a', 'an', 'the', 'to', 'i', 'can', 'want', 'my', 'do'])

export default function DMActionReference({ embedded = false }) {
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const keywords = term.match(/[\p{L}\p{N}]+/gu)?.filter((word) => !fillerWords.has(word)) ?? []
  const matching = groups.map(([title, entries]) => [title, entries.filter(
    ([name, description]) => {
      const text = `${title} ${name} ${description}`.toLowerCase()
      return keywords.every((word) => text.includes(word))
    },
  )]).filter(([, entries]) => entries.length)

  const Wrapper = embedded ? 'section' : 'details'
  const Heading = embedded ? 'h3' : 'summary'
  return <Wrapper className="rounded-lg border border-panel-2 bg-panel p-4">
    <Heading className="font-semibold text-gold">5.5e DM Cheat Sheet</Heading>
    <div className="mt-4 space-y-4">
      <label className="grid gap-1">
        What does your player want to do?
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          className="rounded border border-panel-2 bg-ink px-3 py-2 text-parchment"
          placeholder="Try pick a lock or talk to a guard" />
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Common player requests">
        {quickChoices.map(([label, search]) => <button key={search} type="button"
          className="rounded border border-panel-2 px-3 py-2 text-parchment hover:border-gold aria-pressed:border-gold aria-pressed:bg-gold-soft"
          aria-pressed={term === search} onClick={() => setQuery(term === search ? '' : search)}>{label}</button>)}
      </div>
      {term && <button type="button" className="text-sm text-gold underline" onClick={() => setQuery('')}>Clear search</button>}
      {matching.length === 0 && <p role="status">No match. Try a key word like “guard”, “lock”, or “attack”, or browse the topics below.</p>}
      {(matching.length ? matching : groups).map(([title, entries]) => <details key={title} open={term && matching.length ? true : undefined}
        className="border-t border-panel-2 pt-2">
        <summary className="cursor-pointer font-semibold text-gold">{title}</summary>
        <dl className="mt-2 grid gap-2">
          {entries.map(([name, description]) => <div key={name}>
            <dt className="font-semibold">{name}</dt>
            <dd>{description}</dd>
          </div>)}
        </dl>
      </details>)}
      <p className="flex flex-wrap gap-4 text-sm">
        <a className="text-gold underline" href="https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game" target="_blank" rel="noreferrer">Official play rules</a>
        <a className="text-gold underline" href="https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary" target="_blank" rel="noreferrer">Official rules glossary</a>
      </p>
    </div>
  </Wrapper>
}

import { useState } from 'react'
import BuildAssistant from './BuildAssistant.jsx'

const PLAY_LOOP = [
  ['Read the scene', 'The Spirit describes what your character can see and what is happening.'],
  ['Decide what to try', 'Choose a suggestion, or write your own idea. You can talk, investigate, travel, help, fight or use an item.'],
  ['Let the Spirit respond', 'If success is uncertain, the Spirit asks for a dice roll and explains what to add. You don’t need to know every rule.'],
]

export default function BeginnerGuide({ realmId, hero, scene }) {
  const [open, setOpen] = useState(true)
  return <section className="sr-beginner-guide">
    <button type="button" className="sr-guide-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <span><span aria-hidden="true">✧ </span>New to adventuring?</span>
      <span>{open ? 'Hide guide −' : 'Show guide +'}</span>
    </button>
    {open && <>
      <ol className="sr-play-loop">
        {PLAY_LOOP.map(([title, text]) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}
      </ol>
      <details className="sr-help-disclosure">
        <summary>What is a d20, a check, or a modifier?</summary>
        <p>A d20 is a twenty-sided die. A check tests something uncertain, such as sneaking past a guard. Roll the die, add the relevant ability modifier and any proficiency bonus, and compare the total with the difficulty set by the Spirit.</p>
        <p>Your character sheet shows these numbers. For example, Dexterity 16 gives +3. With +2 proficiency in Stealth, a roll of 12 gives a total of 17. Wait for the Spirit to ask before rolling.</p>
      </details>
      <BuildAssistant realmId={realmId} build={hero.sheet} heading="Let the Spirit explain"
        context={`Current scene: ${scene.title}. ${scene.prose.slice(0, 700)}`}
        prompts={['What can I do in this scene?', 'Explain my character’s strengths', 'When should I roll the dice?']} />
    </>}
  </section>
}

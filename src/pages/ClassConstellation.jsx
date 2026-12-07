import { Link, useSearchParams } from 'react-router-dom'
import { MAX_LEVEL, clampLevel, proficiencyBonus } from '../lib/dnd.js'
import { spellSlotMap } from '../data/srd/index.js'
import './class-constellation.css'

const patronFeatures = {
  fiend: {
    name: 'Fiend Patron',
    3: ['Dark One’s Blessing', 'Gain temporary hit points when you defeat an enemy or when an enemy falls close to you.'],
    6: ['Dark One’s Own Luck', 'Add a d10 to an ability check or saving throw.'],
    10: ['Fiendish Resilience', 'Choose a damage resistance when you finish a short or long rest.'],
    14: ['Hurl Through Hell', 'Force a creature you hit to save against a brief trip through the Lower Planes. A creature other than a fiend takes psychic damage.'],
  },
  archfey: {
    name: 'Archfey Patron',
    3: ['Steps of the Fey', 'Gain extra uses of Misty Step and choose an effect when you teleport.'],
    6: ['Misty Escape', 'Teleport when damaged and gain additional effects for your Misty Step.'],
    10: ['Beguiling Defenses', 'Become immune to being charmed. React to an attack by reducing and potentially returning damage.'],
    14: ['Bewitching Magic', 'Combine certain enchantment and illusion spells with Misty Step.'],
  },
  celestial: {
    name: 'Celestial Patron',
    3: ['Healing Light', 'Use a pool of dice to restore hit points with a bonus action.'],
    6: ['Radiant Soul', 'Resist radiant damage and boost the fire or radiant damage of a spell once per turn.'],
    10: ['Celestial Resilience', 'Grant temporary hit points to yourself and allies after a rest or Magical Cunning.'],
    14: ['Searing Vengeance', 'Let yourself or an ally rise from the brink and release radiant power.'],
  },
  'great-old-one': {
    name: 'Great Old One Patron',
    3: ['Awakened Mind and Psychic Spells', 'Establish a telepathic link and adapt certain spells for subtle casting or psychic damage.'],
    6: ['Clairvoyant Combatant', 'Use your telepathic link to gain an edge against a foe that fails its save.'],
    10: ['Eldritch Hex and Thought Shield', 'Strengthen Hex and gain protections for your mind.'],
    14: ['Create Thrall', 'Improve Summon Aberration and let your summoned ally exploit your Hex.'],
  },
}

const invocations = [
  { key: 'chain', name: 'Pact of the Chain', level: 1, desc: 'Gain a familiar with special form options. Pick this for scouting and a magical companion.' },
  { key: 'blade', name: 'Pact of the Blade', level: 1, desc: 'Conjure or bond with a weapon and use Charisma for its attacks.' },
  { key: 'tome', name: 'Pact of the Tome', level: 1, desc: 'Gain a Book of Shadows with three extra cantrips and two first-level rituals.' },
  { key: 'devils-sight', name: 'Devil’s Sight', level: 2, desc: 'See normally through dim light and darkness, including magical darkness, out to 120 feet.' },
  { key: 'mask', name: 'Mask of Many Faces', level: 2, desc: 'Cast Disguise Self without spending a spell slot.' },
  { key: 'agonizing', name: 'Agonizing Blast', level: 2, desc: 'Add Charisma to the damage of a chosen Warlock cantrip. You must know a damaging Warlock cantrip.' },
]
const patronLevels = [3, 6, 10, 14]
const invocationCounts = [0, 1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10]
const arcanum = { 11: 6, 13: 7, 15: 8, 17: 9 }
const levels = Array.from({ length: MAX_LEVEL }, (_, index) => index + 1)
const stepTitles = ['First invocation', 'Two more invocations', 'Choose a patron']

function Choices({ choices, selected, disabled = [], onChoose }) {
  return <div className="constellation-paths">
    {choices.map(({ key, name, desc }) => <button key={key} type="button" className="sr-secondary"
      aria-pressed={selected.includes(key)} disabled={disabled.includes(key)} onClick={() => onChoose(key)}>
      <strong>{name}</strong><span>{desc}</span>
    </button>)}
  </div>
}

export default function ClassConstellation() {
  const [params, setParams] = useSearchParams()
  const current = clampLevel(Number(params.get('current')) || 1)
  const level = clampLevel(Number(params.get('level')) || 1)
  const patron = Object.entries(patronFeatures).find(([key]) => key === params.get('subclass'))
  const first = invocations.find(({ key, level }) => level === 1 && key === params.get('first'))
  const extra = invocations.filter(({ key }) => key !== first?.key && params.getAll('extra').includes(key)).map(({ key }) => key).slice(0, 2)
  const [slotTier, slotCount] = Object.entries(spellSlotMap('pact', level))[0]
  const update = (values) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) {
      next.delete(key)
      for (const item of [value].flat()) next.append(key, String(item))
    }
    setParams(next, { replace: true })
  }
  const jump = (level) => update({ level })
  const feature = patron?.[1][level]
  const selections = [first?.name ?? 'Pick one', `${extra.length} of 2 planned`, patron?.[1].name ?? 'Pick one']

  return <main className="sr-main constellation">
    <header className="sr-workspace-heading">
      <div>
        <Link className="sr-text-button" to="/companion">← My Characters</Link>
        <p>2024 Player’s Handbook · D&D 5.5e</p>
        <h1>Warlock constellation</h1>
        <p className="sr-lede">Plan a pact at level 1, add two invocations at level 2, then see how your patron shapes the build from level 3 onward.</p>
      </div>
    </header>
    <nav className="constellation-steps" aria-label="Warlock build steps">
      {stepTitles.map((title, index) => <button key={title} type="button" className="sr-secondary"
        aria-pressed={level === index + 1} onClick={() => jump(index + 1)}>
        <span>Level {index + 1}</span><strong>{title}</strong><span>{selections[index]}</span>
      </button>)}
    </nav>
    <section className="constellation-details" aria-labelledby="constellation-level">
      <h2 id="constellation-level">Level {level}{stepTitles[level - 1] ? ` · ${stepTitles[level - 1]}` : ''}</h2>
      <p>Proficiency +{proficiencyBonus(level)} · {slotCount} tier-{slotTier} pact {slotCount === 1 ? 'slot' : 'slots'} · {invocationCounts[level]} total {invocationCounts[level] === 1 ? 'invocation' : 'invocations'}</p>
      {level === 1 && <>
        <p>Choose your first invocation from these pact options. Your Pact Magic slots return after a short or long rest.</p>
        <Choices choices={invocations.filter(({ level }) => level === 1)} selected={first ? [first.key] : []}
          onChoose={(first) => update({ first, extra: extra.filter((key) => key !== first) })} />
      </>}
      {level === 2 && <>
        <p>Keep your first invocation and plan two more from these examples. You can combine more than one pact.</p>
        <Choices choices={invocations} selected={[first?.key, ...extra]}
          disabled={invocations.filter(({ key }) => key === first?.key || (extra.length === 2 && !extra.includes(key))).map(({ key }) => key)} onChoose={(key) => {
          update({ extra: extra.includes(key) ? extra.filter((item) => item !== key) : [...extra, key] })
        }} />
        <p>Magical Cunning restores up to half your maximum pact slots, rounded up, after a one-minute rite once per long rest.</p>
      </>}
      {level === 3 && <>
        <p>Your patron is your subclass. Pick one to preview the ability you gain now and how the subclass develops at levels 6, 10, and 14.</p>
        <Choices choices={Object.entries(patronFeatures).map(([key, path]) => ({ key, name: path.name, desc: path[3][1] }))}
          selected={patron ? [patron[0]] : []} onChoose={(subclass) => update({ subclass })} />
      </>}
      {patronLevels.includes(level) && !patron && level > 3 && <p>Choose a patron at level 3 to see what it grants here.</p>}
      {feature && <div><h3>{feature[0]}</h3><p>{feature[1]}</p></div>}
      {level > 2 && invocationCounts[level] > invocationCounts[level - 1] && <p>Gain {invocationCounts[level] - invocationCounts[level - 1]} more {level === 5 ? 'invocations' : 'invocation'}.</p>}
      {level === 9 && <p>Contact Patron prepares Contact Other Plane and lets you cast it once per long rest to reach your patron without a slot.</p>}
      {arcanum[level] && <p>Mystic Arcanum grants one tier-{arcanum[level]} spell you can cast once per long rest without a pact slot.</p>}
      {[4, 8, 12, 16].includes(level) && <p>Choose Ability Score Improvement or another feat you qualify for.</p>}
      {level === 19 && <p>Choose an Epic Boon or another feat you qualify for.</p>}
      {level === 20 && <p>Eldritch Master lets Magical Cunning restore every expended Pact Magic slot.</p>}
      {level < MAX_LEVEL && <button className="sr-button" type="button" onClick={() => jump(level + 1)}>Preview level {level + 1}</button>}
    </section>
    <section className="constellation-branches" aria-labelledby="constellation-road">
      <h2 id="constellation-road">Look ahead</h2>
      <p>{patron ? `${patron[1].name} grants an ability at the marked levels.` : 'Patron milestones are marked so you can jump straight to them.'}</p>
      <div className="constellation-levels">
        {levels.map((star) => <button key={star} type="button" className="sr-secondary"
          aria-pressed={star === level} aria-current={star === current ? 'step' : undefined}
          aria-label={`Level ${star}${patronLevels.includes(star) ? ', patron milestone' : ''}`}
          onClick={() => jump(star)}>{star}{patronLevels.includes(star) && <span aria-hidden="true"> ✦</span>}</button>)}
      </div>
      <p><a className="sr-text-button" href="https://www.dndbeyond.com/sources/dnd/br-2024/character-classes#Warlock">2024 Warlock rules</a></p>
    </section>
  </main>
}

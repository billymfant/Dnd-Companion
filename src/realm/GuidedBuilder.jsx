import { useEffect, useRef, useState } from 'react'
import { CLASSES } from '../data/srd/classes.js'
import { BACKGROUNDS_2024, buildStarterSheet, SPECIES_2024, starterHero, validateHero } from './model.js'
import { ABILITY_HELP, kitForClass } from './character.js'
import { Busy, Field, Notice, PageHeading } from './components.jsx'
import BuildAssistant from './BuildAssistant.jsx'
import CharacterAppearance, { CharacterBanner } from './CharacterAppearance.jsx'
import GuidedAbilities from './GuidedAbilities.jsx'
import { friendlyError } from './api.js'
import { hasClassChoices, restoreDraft } from './buildContext.js'
import StartingSpellPicker from '../components/create/StartingSpellPicker.jsx'
import { getStartingChoices, normalizeStartingPicks, startingLimits, validStartingMagic } from '../data/starting-spell-guide.js'

// [heading, explanation] for each step. `local` is the offline Companion,
// where there is no AI guide to refer the player to.
function helpFor(stage, local) {
  const guide = local ? 'Your Dungeon Master' : 'The Spirit'
  return {
    concept: ['Give your hero a beginning.', 'You are deciding who you want to be, not writing a novel. A name and one interesting idea are enough. You can invent the rest as you play.'],
    class: ['Find your way to adventure.', local
      ? 'Your class is what you train to do. Choose the kind of play you enjoy. All twelve core classes are available, and each card says what the class is good at.'
      : 'Your class is what you train to do. Choose the kind of play you enjoy; the Spirit can explain the differences. All twelve core classes are available.'],
    origin: ['Where did you come from?', 'Species describes your ancestry. Background describes your earlier life and gives you skills and an origin feat: a special talent.'],
    abilities: ['Build your strengths.', 'Six ability scores describe what your character is good at. Scores of 10–11 are average; 14–15 are strong. Your class’s main ability is a good place for your highest score.'],
    skills: ['Choose your useful talents.', 'Skills are things you have practised. Proficiency adds +2 to relevant rolls at level one. Spellcasters also choose their starting magic.'],
    equipment: ['Pack for the road.', `Review your suggested starter items. Wear armor and hold weapons with the toggles. ${guide} can help adjust the kit for your table.`],
    appearance: ['Add your own character art.', 'Upload a portrait and a wide banner. Your images will appear on the character sheet. Both are optional.'],
    review: ['Ready for your first chapter?', local
      ? 'Review your choices before saving to My Characters.'
      : 'Check your choices before saving. Your character will be stored with this realm. You can adjust equipment and appearance from the character sheet.'],
  }[stage]
}

const STORY_STEPS = [['concept', 'Your idea'], ['appearance', 'Appearance'], ['review', 'Review']]
const RULES_STEPS = [
  ['concept', 'Your idea'], ['class', 'Class'], ['origin', 'Origin'], ['abilities', 'Abilities'],
  ['skills', 'Skills & magic'], ['equipment', 'Equipment'], ['appearance', 'Appearance'], ['review', 'Review'],
]
const DRAFT_RULES = { classes: CLASSES, species: SPECIES_2024, backgrounds: BACKGROUNDS_2024, starter: starterHero }
const skillKey = (skill) => skill.toLowerCase().replaceAll(' ', '_')
const skillLabel = (skill) => skill.replaceAll('_', ' ')

export default function GuidedBuilder({ realm, name, userId, onComplete, local = false, initialHero }) {
  const key = `spirit-build-${realm.id}-${userId}`
  const [hero, setHero] = useState(() => {
    const defaults = initialHero ?? starterHero('fighter', name)
    try {
      return restoreDraft(defaults, JSON.parse(localStorage.getItem(key) || 'null'), DRAFT_RULES)
    } catch {
      return defaults
    }
  })
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [imageUploading, setImageUploading] = useState(false)
  const [pendingClass, setPendingClass] = useState(null)
  const stepHeading = useRef(null)
  const confirmPanel = useRef(null)
  const firstRender = useRef(true)

  const story = realm.ruleset === 'story'
  const steps = story ? STORY_STEPS : RULES_STEPS
  const stage = steps[step][0]
  // restoreDraft guarantees a known class and background; the fallbacks keep
  // the page alive if a caller passes an unusual initialHero.
  const klass = CLASSES.find((entry) => entry.key === hero.classKey) ?? CLASSES[0]
  const bg = BACKGROUNDS_2024[hero.background] ?? Object.values(BACKGROUNDS_2024)[0]
  const customization = hero.customization || {}
  const classSkills = hero.classSkills || []
  const backgroundSkills = bg.skills.map(skillKey)
  const caster = Boolean(startingLimits[klass.key])
  const [helpTitle, helpText] = helpFor(stage, local)

  // Move focus to the step heading when the step changes, so keyboard and
  // screen-reader users land on the new content instead of the old button.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    stepHeading.current?.focus()
  }, [step])
  useEffect(() => { if (pendingClass) confirmPanel.current?.focus() }, [pendingClass])

  function update(patch) {
    setHero((current) => {
      const next = { ...current, ...patch }
      try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* The draft is a convenience; the build continues without it. */ }
      return next
    })
    setError('')
  }

  // Why the player cannot continue yet, in plain words. Empty when they can.
  function blocker() {
    if (stage === 'appearance') return imageUploading ? 'Wait for your image to finish uploading.' : ''
    if (stage === 'concept') {
      if (!hero.name?.trim()) return 'Give your character a name to continue.'
      if (story && !hero.concept?.trim()) return 'Describe your character’s concept to continue.'
      if (story && !hero.strengths?.trim()) return 'Add at least one strength to continue.'
      return ''
    }
    if (stage === 'abilities') return validateHero(hero, realm.ruleset)
    if (stage === 'skills') {
      const missing = klass.skillChoices.count - classSkills.length
      if (missing > 0) return `Choose ${missing} more class skill${missing === 1 ? '' : 's'} to continue.`
      if (!validStartingMagic(hero)) return 'Finish choosing your starting spells above to continue.'
      return ''
    }
    if (stage === 'review' && !story) {
      const problem = validateHero(hero, realm.ruleset)
      if (problem) return problem
      if (classSkills.length !== klass.skillChoices.count) return 'Go back to Skills & magic and choose your class skills.'
      if (!validStartingMagic(hero)) return 'Go back to Skills & magic and finish choosing your spells.'
    }
    return ''
  }
  const reason = blocker()

  async function advance(event) {
    event.preventDefault()
    if (reason) { setError(reason); return }
    if (stage !== 'review') { setStep((index) => index + 1); return }
    setBusy(true)
    setError('')
    try {
      const finished = !story && caster
        ? { ...hero,
          cantrips: normalizeStartingPicks(hero.cantrips, getStartingChoices(klass.key, 0)),
          spells: normalizeStartingPicks(hero.spells, getStartingChoices(klass.key, 1)) }
        : hero
      await onComplete(buildStarterSheet(finished, realm.ruleset))
      localStorage.removeItem(key)
    } catch (failure) {
      setError(friendlyError(failure))
    } finally {
      setBusy(false)
    }
  }

  function applyClass(classKey) {
    update({ classKey, abilities: starterHero(classKey).abilities, classSkills: [], equippedItems: [], spells: [], cantrips: [], prepared: [] })
    setPendingClass(null)
  }

  // Changing class resets skills, spells, equipment and ability scores.
  // Ask first if the player has already made any of those choices.
  function chooseClass(classKey) {
    if (classKey === hero.classKey) return
    if (hasClassChoices(hero, starterHero(hero.classKey).abilities)) setPendingClass(classKey)
    else applyClass(classKey)
  }

  function chooseBackground(value) {
    const order = [...BACKGROUNDS_2024[value].abilities].sort((a, b) => hero.abilities[b] - hero.abilities[a])
    const granted = BACKGROUNDS_2024[value].skills.map(skillKey)
    // Keep the class skills already chosen unless the new background grants them.
    update({ background: value, boost2: order[0], boost1: order[1], classSkills: classSkills.filter((skill) => !granted.includes(skill)) })
  }

  function toggleSkill(skill) {
    update({ classSkills: classSkills.includes(skill) ? classSkills.filter((entry) => entry !== skill) : [...classSkills, skill] })
  }

  function toggleEquipped(itemId) {
    const equipped = hero.equippedItems || []
    update({ equippedItems: equipped.includes(itemId) ? equipped.filter((id) => id !== itemId) : [...equipped, itemId] })
  }

  let sheet
  try { sheet = buildStarterSheet(hero, realm.ruleset) } catch { /* The review step shows the validation message instead. */ }
  const pendingKlass = pendingClass && CLASSES.find((entry) => entry.key === pendingClass)

  return <main className="sr-main sr-guided-builder">
    <PageHeading eyebrow={`${realm.name} / CREATE YOUR CHARACTER`} title="Every hero starts somewhere.">
      No experience required. We’ll take this one choice at a time.
    </PageHeading>
    <nav className="sr-build-stepper" aria-label="Character creation steps">
      {steps.map(([id, label], index) => <button type="button" key={id} disabled={index > step || busy}
        aria-current={index === step ? 'step' : undefined} onClick={() => { setStep(index); setError('') }}>
        <span aria-hidden="true">{index < step ? '✓' : String(index + 1).padStart(2, '0')}</span>
        {label}{index < step && <span className="sr-only"> (done)</span>}
      </button>)}
    </nav>
    <div className="sr-guided-build-layout">
      <section className="sr-build-page">
        <p className="sr-eyebrow">STEP {step + 1} OF {steps.length} · {steps[step][1]}</p>
        <h2 tabIndex={-1} ref={stepHeading}>{helpTitle}</h2>
        <p className="sr-build-explanation">{helpText}</p>
        <form onSubmit={advance} noValidate>
          {stage === 'concept' && <>
            <Field label="Character name" hint="Your hero’s name, separate from your account name.">
              <input value={hero.name} maxLength={60} required onChange={(event) => update({ name: event.target.value })}
                placeholder="A name the realm will remember" />
            </Field>
            <Field label={story ? 'Your character concept' : 'What kind of person do you want to play?'}
              hint="For example: a kind healer, a curious magician, or a reckless sword fighter.">
              <textarea value={hero.concept} maxLength={2000} rows={3} required={story} onChange={(event) => update({ concept: event.target.value })} />
            </Field>
            {story && <div className="sr-form-row">
              <Field label="Strengths">
                <textarea value={hero.strengths} maxLength={1000} required rows={3} onChange={(event) => update({ strengths: event.target.value })} />
              </Field>
              <Field label="A weakness">
                <textarea value={hero.weakness} maxLength={1000} rows={3} onChange={(event) => update({ weakness: event.target.value })} />
              </Field>
            </div>}
            <Field label="Backstory (optional)">
              <textarea value={hero.details} maxLength={5000} rows={3} onChange={(event) => update({ details: event.target.value })}
                placeholder="Where are you from? What brings you to this realm?" />
            </Field>
          </>}

          {stage === 'class' && <>
            {pendingKlass && <div className="sr-notice" role="group" aria-label={`Switch to ${pendingKlass.name}?`} tabIndex={-1} ref={confirmPanel}>
              <p><strong>Switch from {klass.name} to {pendingKlass.name}?</strong> Your ability scores, class skills, spells and equipped items were chosen for a {klass.name} and will be reset. Your name, story, species and background stay.</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button type="button" className="sr-secondary" onClick={() => applyClass(pendingKlass.key)}>Switch to {pendingKlass.name}</button>
                <button type="button" className="sr-secondary" onClick={() => setPendingClass(null)}>Keep {klass.name}</button>
              </div>
            </div>}
            <fieldset className="sr-class-options">
              <legend>Choose your class</legend>
              {CLASSES.map((entry) => <label key={entry.key} className={hero.classKey === entry.key ? 'is-selected' : ''}>
                <input type="radio" name="class" checked={hero.classKey === entry.key} onChange={() => chooseClass(entry.key)} />
                <span>
                  <strong>{entry.name}</strong>
                  <small>{entry.blurb}</small>
                  <small className="sr-class-main">Main ability: {entry.primaryAbility.map((ability) => ABILITY_HELP[ability].name).join(' or ')}</small>
                </span>
              </label>)}
            </fieldset>
          </>}

          {stage === 'origin' && <>
            <div className="sr-form-row">
              <Field label="Species" hint="Ancestry gives you distinctive gifts, not a fixed personality.">
                <select value={hero.species} onChange={(event) => update({ species: event.target.value })}>
                  {SPECIES_2024.map((species) => <option key={species}>{species}</option>)}
                </select>
              </Field>
              <Field label="Background" hint="Your earlier life gives you skills and a special talent.">
                <select value={hero.background} onChange={(event) => chooseBackground(event.target.value)}>
                  {Object.keys(BACKGROUNDS_2024).map((background) => <option key={background}>{background}</option>)}
                </select>
              </Field>
            </div>
            <div className="sr-origin-summary">
              <h3>Your background gives you</h3>
              <p><strong>Skills:</strong> {bg.skills.join(' and ')}</p>
              <p><strong>Origin feat:</strong> {bg.feat}</p>
              <p><strong>Ability boosts:</strong> +2 to one and +1 to another of {bg.abilities.map((ability) => ABILITY_HELP[ability].name).join(', ')} in the next step.</p>
            </div>
            <details className="sr-help-disclosure">
              <summary>What is a skill or a feat?</summary>
              <p>A skill is a practised activity, like persuading someone or spotting danger. A feat is a special talent with its own rule. You do not have to memorize these now; {local ? 'look a talent up when you first use it' : 'the Spirit can explain a talent when you use it'}.</p>
            </details>
          </>}

          {stage === 'abilities' && <GuidedAbilities hero={hero} klass={klass} update={update} />}

          {stage === 'skills' && <>
            <fieldset className="border-0 p-0 m-0 min-w-0">
              <legend><h3>Choose {klass.skillChoices.count} class skills · {classSkills.length}/{klass.skillChoices.count}</h3></legend>
              <p className="sr-small">{bg.skills.join(' and ')} are already granted by your background.</p>
              <div className="sr-skill-grid">
                {klass.skillChoices.from.filter((skill) => !backgroundSkills.includes(skill)).map((skill) => <label key={skill}>
                  <input type="checkbox" checked={classSkills.includes(skill)}
                    disabled={!classSkills.includes(skill) && classSkills.length >= klass.skillChoices.count}
                    onChange={() => toggleSkill(skill)} />
                  <span>{skillLabel(skill)}</span>
                </label>)}
              </div>
            </fieldset>
            {caster && <StartingSpellPicker key={klass.key} hero={hero} update={update} />}
          </>}

          {stage === 'equipment' && <>
            <div className="sr-starter-kit">
              {kitForClass(hero.classKey).map((item) => <div key={item.id}>
                <span><strong>{item.name}</strong><small>{item.desc}</small></span>
                {['body', 'hand', 'hands', 'shield'].includes(item.slot)
                  ? <label>
                    <input type="checkbox" checked={(hero.equippedItems || []).includes(item.id)} onChange={() => toggleEquipped(item.id)}
                      aria-label={`Equip ${item.name}`} /> Equip
                  </label>
                  : <span className="sr-small">In backpack</span>}
              </div>)}
            </div>
            <Notice>{local
              ? 'This is a suggested starting kit. Tick “Equip” for the armor you wear and the weapon you hold; your Armor Class updates on the review step.'
              : 'This is a suggested starting kit. Confirm equipment choices and class training with the Spirit. Your character sheet tracks equipped items and armor class.'}</Notice>
          </>}

          {stage === 'appearance' && <CharacterAppearance name={hero.name} value={customization}
            onChange={(value) => update({ customization: value })} onBusyChange={setImageUploading} />}

          {stage === 'review' && <>
            <CharacterBanner identity={{ ...sheet?.identity, ...customization, name: hero.name }} />
            {sheet
              ? <>
                <div className="sr-review-stats">
                  {sheet.hp && <>
                    <div><small>HIT POINTS</small><strong>{sheet.hp.max}</strong></div>
                    <div><small>ARMOR CLASS</small><strong>{sheet.ac}</strong></div>
                  </>}
                  <div><small>STYLE</small><strong>{story ? 'Story Mode' : klass.name}</strong></div>
                </div>
                <p className="sr-prose">{hero.concept || 'Your story will grow as you play.'}</p>
                {!story && <p className="sr-footnote">{hero.species} · {hero.background} · {sheet.inventory.length} starting items · {hero.abilityMethod === 'pointbuy' ? 'Point buy' : 'Standard array'}</p>}
                <Notice>{local
                  ? 'Ready does not mean knowing every rule. After saving you can print the sheet and track hit points and spell slots from My Characters.'
                  : 'Ready does not mean knowing every rule. Ask the Spirit for help at any point. Your first scene will include suggestions for what to try.'}</Notice>
              </>
              : <Notice error>{validateHero(hero, realm.ruleset)}</Notice>}
          </>}

          {error && <Notice error>{error}</Notice>}
          {busy && <Busy>Saving your hero…</Busy>}
          {reason && !error && <p id="builder-next-hint" className="sr-small">{reason}</p>}
          <div className="sr-question-nav">
            <button type="button" className="sr-secondary" disabled={busy || step === 0}
              onClick={() => { setStep((index) => index - 1); setError('') }}>← Back</button>
            <button className="sr-button" disabled={busy} aria-describedby={reason && !error ? 'builder-next-hint' : undefined}>
              {stage === 'review' ? (local ? 'Save character' : 'Save character & enter the world') : 'Continue'} →
            </button>
          </div>
        </form>
      </section>
      <aside className="sr-build-guide">
        <CharacterBanner compact identity={{ ...customization, name: hero.name }} subtitle={story ? 'Story Mode hero' : `${hero.species} · ${klass.name}`} />
        {!local && <BuildAssistant key={stage} realmId={realm.id} build={hero} heading="Your character guide"
          context={`Creation step: ${stage}. Rules: ${realm.ruleset}. ${helpText}`}
          prompts={stage === 'abilities'
            ? ['Explain point buy step by step', `Which scores help a ${klass.name}?`, 'What does my modifier do?']
            : stage === 'skills'
              ? ['Which skills should I choose?', 'How do spells and slots work?']
              : ['Help me choose a class', 'Explain this step', 'Suggest an idea for my character']} />}
        <p className="sr-footnote">{local ? 'Your draft and saved character stay on this device.' : 'Draft choices save on this device. Your completed character saves to the realm.'}</p>
      </aside>
    </div>
  </main>
}

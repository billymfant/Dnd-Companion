import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ACADEMY_PROGRESS_KEY, TURN_RESOURCES, academyLessons, academySources, academyTracks,
  gradeLesson, parseProgress, resolveD20, successChance, trackProgress,
} from '../data/academy.js'
import { makePremade, premades } from '../data/companion-premades.js'
import { SKILLS, abilityModifier, formatModifier, proficiencyBonus, rollDice } from '../lib/dnd.js'
import { RealmHeader } from '../realm/components.jsx'
import './academy.css'

const lessonById = new Map(academyLessons.map((lesson) => [lesson.id, lesson]))
const RESOURCE_LABELS = { movement: 'Movement', action: 'Action', bonus: 'Bonus Action', reaction: 'Reaction' }

function readProgress() {
  try { return parseProgress(localStorage.getItem(ACADEMY_PROGRESS_KEY)) } catch { return [] }
}

function firstUnfinished(passed) {
  for (const track of academyTracks) {
    const { next } = trackProgress(track, passed)
    if (next) return next.id
  }
  return academyLessons[0].id
}

export default function Academy() {
  const [passed, setPassed] = useState(readProgress)
  const [params, setParams] = useSearchParams()
  const [saveError, setSaveError] = useState(false)
  const [outlineOpen, setOutlineOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const heading = useRef(null)
  const startId = useRef(firstUnfinished(passed))
  const lesson = lessonById.get(params.get('lesson')) ?? lessonById.get(startId.current)
  const track = academyTracks.find(({ id }) => id === lesson.track)
  const trackLessons = track.units.flatMap((unit) => unit.lessons)
  const index = trackLessons.findIndex(({ id }) => id === lesson.id)
  const previous = trackLessons[index - 1]
  const next = trackLessons[index + 1]
  const done = new Set(passed)
  const progress = trackProgress(track, passed)
  const trackComplete = progress.done === progress.total

  function save(ids) {
    setPassed(ids)
    try {
      localStorage.setItem(ACADEMY_PROGRESS_KEY, JSON.stringify(ids))
      setSaveError(false)
    } catch { setSaveError(true) }
  }

  function choose(id) {
    setParams({ lesson: id })
    setOutlineOpen(false)
    window.requestAnimationFrame(() => {
      heading.current?.focus()
      heading.current?.scrollIntoView({ block: 'start' })
    })
  }

  function pass(id) {
    if (!done.has(id)) save([...passed, id])
  }

  function reset() {
    save([])
    setAnnouncement('Progress reset. All lessons are marked as not done.')
    choose(academyLessons[0].id)
  }

  return <div className="sr-app">
    <RealmHeader back="/" />
    <main className="sr-main academy">
      <header className="academy-heading">
        <div className="sr-workspace-heading">
          <div>
            <h1>Academy</h1>
            <p className="sr-lede">Learn fifth edition through short lessons, worked examples, and practice. Look for rule notes where the 2014 and 2024 editions differ.</p>
          </div>
        </div>
        <ul className="academy-tracks">
          {academyTracks.map((entry) => {
            const state = trackProgress(entry, passed)
            const target = state.next ?? entry.units[0].lessons[0]
            const label = state.done === 0 ? 'Start' : state.next ? 'Continue' : 'Review'
            return <li key={entry.id} className={entry.id === track.id ? 'is-current' : ''}>
              <h2>{entry.title}</h2>
              <p>{entry.intro}</p>
              <label htmlFor={`progress-${entry.id}`}>{state.done} of {state.total} lessons done</label>
              <progress id={`progress-${entry.id}`} value={state.done} max={state.total} />
              <button type="button" className="sr-secondary" onClick={() => choose(target.id)}
                aria-label={`${label} ${entry.title}: ${target.title}`}>{label}: {target.title}</button>
            </li>
          })}
        </ul>
        {saveError && <p role="alert">Progress could not be saved on this device. You can keep learning, but it will be forgotten when you close the page.</p>}
        <p className="sr-only" role="status">{announcement}</p>
      </header>

      <div className="academy-layout">
        <nav className={`academy-outline ${outlineOpen ? 'is-open' : ''}`} aria-label="All lessons">
          <button type="button" className="academy-outline-toggle sr-secondary" aria-expanded={outlineOpen}
            aria-controls="academy-outline-list" onClick={() => setOutlineOpen((open) => !open)}>
            {outlineOpen ? 'Hide lesson list' : 'Show all lessons'}
          </button>
          <div id="academy-outline-list" className="academy-outline-list">
            {academyTracks.map((entry) => <section key={entry.id} aria-labelledby={`outline-${entry.id}`}>
              <h2 id={`outline-${entry.id}`}>{entry.title}</h2>
              {entry.units.map((unit) => <div key={unit.title}>
                <h3>{unit.title}</h3>
                <ol>
                  {unit.lessons.map(({ id, title }) => <li key={id}>
                    <button type="button" onClick={() => choose(id)} aria-current={id === lesson.id ? 'page' : undefined}>
                      <span aria-hidden="true">{done.has(id) ? '✓' : '○'}</span>
                      <span>{title}<span className="sr-only">{done.has(id) ? ' (done)' : ' (not done)'}</span></span>
                    </button>
                  </li>)}
                </ol>
              </div>)}
            </section>)}
            <ResetProgress disabled={passed.length === 0} onReset={reset} />
          </div>
        </nav>

        <article className="academy-lesson" aria-labelledby="academy-lesson-title">
          <p className="academy-kicker">{track.title} · Lesson {index + 1} of {trackLessons.length} · about {lesson.minutes} minutes{done.has(lesson.id) ? ' · Done' : ''}</p>
          <h2 id="academy-lesson-title" tabIndex={-1} ref={heading}>{lesson.title}</h2>
          <p className="academy-objective"><strong>Goal:</strong> {lesson.objective}</p>
          {lesson.teach.map(([title, explanation]) => <section key={title}>
            <h3>{title}</h3><p>{explanation}</p>
          </section>)}
          <section className="academy-example">
            <h3>Worked example</h3><p>{lesson.example}</p>
          </section>
          {lesson.editionNote && <aside className="academy-note" aria-label="2014 and 2024 rules difference">
            <h3>2014 or 2024?</h3><p>{lesson.editionNote}</p>
          </aside>}
          {lesson.activity && <Activity key={`activity-${lesson.id}`} activity={lesson.activity} />}
          <KnowledgeCheck key={`quiz-${lesson.id}`} lesson={lesson} passed={done.has(lesson.id)} onPass={() => pass(lesson.id)} />

          {trackComplete && <section className="academy-next" aria-labelledby="academy-next-title">
            <h3 id="academy-next-title">{track.title}: complete</h3>
            <p>{track.next.text}</p>
            <div className="academy-actions">
              <Link className="sr-button" to={track.next.to}>{track.next.label}</Link>
              {track.next.alt && <Link className="sr-secondary" to={track.next.alt.to}>{track.next.alt.label}</Link>}
            </div>
          </section>}

          <nav className="academy-actions" aria-label="Lesson navigation">
            {previous && <button className="sr-secondary" type="button" onClick={() => choose(previous.id)}>← Previous</button>}
            {next && <button className={done.has(lesson.id) ? 'sr-button' : 'sr-secondary'} type="button" onClick={() => choose(next.id)}>Next: {next.title} →</button>}
            {!next && !trackComplete && progress.next && <button className="sr-secondary" type="button" onClick={() => choose(progress.next.id)}>Go to unfinished lesson: {progress.next.title}</button>}
          </nav>
          {!trackComplete && lesson.id === 'sheet' && <p>
            <Link className="sr-text-button" to="/companion/premades">Want to see a full sheet? Open a ready-made character →</Link>
          </p>}
          <p>
            <a className="sr-text-button" href={academySources[lesson.source][1]} target="_blank" rel="noreferrer">
              Read more in the free rules: {academySources[lesson.source][0]} (opens dndbeyond.com in a new tab)
            </a>
          </p>
        </article>
      </div>
    </main>
  </div>
}

function ResetProgress({ disabled, onReset }) {
  const [asking, setAsking] = useState(false)
  const cancel = useRef(null)
  useEffect(() => { if (asking) cancel.current?.focus() }, [asking])
  if (!asking) return <button type="button" className="sr-text-button" disabled={disabled} onClick={() => setAsking(true)}>Reset progress</button>
  return <div className="academy-confirm" role="group" aria-label="Reset progress?">
    <p>Mark every lesson as not done?</p>
    <button type="button" className="sr-secondary" onClick={() => { setAsking(false); onReset() }}>Yes, reset</button>
    <button type="button" className="sr-secondary" ref={cancel} onClick={() => setAsking(false)}>Cancel</button>
  </div>
}

function KnowledgeCheck({ lesson, passed, onPass }) {
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const [hint, setHint] = useState('')
  const total = lesson.questions.length
  const answered = Object.keys(answers).length
  const correct = results?.filter(Boolean).length

  function submit(event) {
    event.preventDefault()
    if (answered < total) {
      setHint(`Answer all ${total} questions first. ${total - answered} left.`)
      return
    }
    setHint('')
    const graded = gradeLesson(lesson, answers)
    setResults(graded)
    if (graded.every(Boolean)) onPass()
  }

  return <section className="academy-quiz" aria-labelledby={`quiz-title-${lesson.id}`}>
    <h3 id={`quiz-title-${lesson.id}`}>Check your understanding</h3>
    <p>{passed ? 'Lesson done. You can try the questions again any time.' : 'Get every answer right to mark this lesson as done. You can retry as often as you like.'}</p>
    <form onSubmit={submit}>
      {lesson.questions.map(([prompt, choices, , explanation], question) => <fieldset key={prompt}>
        <legend>{question + 1}. {prompt}</legend>
        {choices.map((choice, answer) => <label key={choice}>
          <input type="radio" name={`${lesson.id}-${question}`} checked={answers[question] === answer}
            onChange={() => { setAnswers({ ...answers, [question]: answer }); setResults(null); setHint('') }} />
          {choice}
        </label>)}
        {results && <p className={results[question] ? 'academy-correct' : 'academy-retry'}>
          <strong>{results[question] ? 'Correct.' : 'Not quite.'}</strong> {results[question] ? explanation : 'Read the lesson section again and pick another answer.'}
        </p>}
      </fieldset>)}
      <button className="sr-secondary" type="submit">Check answers</button>
      <p role="status" className="academy-status">
        {hint || (results && (correct === total
          ? 'All correct. Lesson done.'
          : `${correct} of ${total} correct. Change the answers marked “Not quite” and check again.`))}
      </p>
    </form>
  </section>
}

function Activity({ activity }) {
  if (activity.type === 'roll') return <RollLab kind={activity.kind} />
  if (activity.type === 'odds') return <OddsLab />
  if (activity.type === 'sheet') return <SheetFinder activity={activity} />
  if (activity.type === 'walk') return <Walkthrough activity={activity} />
  return null
}

const ATTACK_TARGETS = [
  { value: 'bandit', label: 'A bandit in leather armor (AC 12)', ac: 12 },
  { value: 'goblin', label: 'A goblin with a shield (AC 15)', ac: 15 },
  { value: 'cover', label: 'The goblin behind half cover (AC 15 + 2 = 17)', ac: 17 },
]

// Roll a d20, add a modifier, compare with a target number.
function RollLab({ kind }) {
  const attack = kind === 'attack'
  const [ability, setAbility] = useState(2)
  const [proficient, setProficient] = useState(true)
  const [dc, setDc] = useState(15)
  const [targetKey, setTargetKey] = useState('goblin')
  const [mode, setMode] = useState('normal')
  const [result, setResult] = useState(null)
  const [tally, setTally] = useState({ rolls: 0, successes: 0 })
  const modifier = attack ? 5 : ability + (proficient ? 2 : 0)
  const target = attack ? ATTACK_TARGETS.find(({ value }) => value === targetKey).ac : dc
  const clear = () => setResult(null)

  function roll() {
    const { rolls } = rollDice('d20', mode === 'normal' ? 1 : 2)
    const outcome = resolveD20({ rolls, mode, modifier, target, attack })
    let damage = null
    if (attack && outcome.success) {
      const dice = rollDice('d8', outcome.critical ? 2 : 1)
      damage = { rolls: dice.rolls, total: dice.total + 3 }
    }
    setResult({ rolls, ...outcome, damage })
    setTally((current) => ({ rolls: current.rolls + 1, successes: current.successes + (outcome.success ? 1 : 0) }))
  }

  return <section className="academy-lab" aria-labelledby={`lab-${kind}`}>
    <h3 id={`lab-${kind}`}>{attack ? 'Try it: make an attack' : 'Try it: roll a check'}</h3>
    <p>{attack
      ? 'You are a Fighter with a longsword: +5 to hit (Strength +3, proficiency +2) and 1d8 + 3 damage. Pick a target and roll.'
      : 'Set up a check the way a DM would call for it, then roll. The total is the die plus your modifier.'}</p>
    <div className="academy-controls">
      {attack
        ? <label>Target
          <select value={targetKey} onChange={(event) => { setTargetKey(event.target.value); clear() }}>
            {ATTACK_TARGETS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        : <>
          <label>Ability modifier
            <select value={ability} onChange={(event) => { setAbility(Number(event.target.value)); clear() }}>
              {[-1, 0, 1, 2, 3, 4].map((value) => <option key={value} value={value}>{formatModifier(value)}</option>)}
            </select>
          </label>
          <label className="academy-check">
            <input type="checkbox" checked={proficient} onChange={(event) => { setProficient(event.target.checked); clear() }} />
            Proficient in the skill (+2)
          </label>
          <label>Difficulty Class
            <select value={dc} onChange={(event) => { setDc(Number(event.target.value)); clear() }}>
              <option value={10}>DC 10 · easy</option><option value={15}>DC 15 · medium</option><option value={20}>DC 20 · hard</option>
            </select>
          </label>
        </>}
      {kind !== 'check' && <label>Roll type
        <select value={mode} onChange={(event) => { setMode(event.target.value); clear() }}>
          <option value="normal">Normal (one d20)</option>
          <option value="advantage">Advantage (two d20s, keep the higher)</option>
          <option value="disadvantage">Disadvantage (two d20s, keep the lower)</option>
        </select>
      </label>}
    </div>
    <p className="academy-formula">d20 {formatModifier(modifier)} against {attack ? 'AC' : 'DC'} {target}. You need the die to show {Math.max(1, target - modifier)} or higher.</p>
    <button type="button" className="sr-button" onClick={roll}>Roll the d20</button>
    <div className="academy-result" role="status" aria-live="polite">
      {result && <>
        <p>
          {result.rolls.length > 1 ? `You rolled ${result.rolls.join(' and ')} and keep the ${result.kept}. ` : `You rolled ${result.kept}. `}
          {result.kept} {formatModifier(modifier)} = <strong>{result.total}</strong> against {attack ? 'AC' : 'DC'} {target}:{' '}
          <strong>{result.critical ? 'a critical hit' : result.fumble ? 'a miss' : result.success ? (attack ? 'a hit' : 'success') : (attack ? 'a miss' : 'failure')}</strong>.
          {result.critical && ' A natural 20 on an attack always hits, and you roll the damage dice twice.'}
          {result.fumble && ' A natural 1 on an attack always misses.'}
          {!attack && !result.success && result.total === target - 1 && ' One short. Meeting the DC exactly would have succeeded.'}
        </p>
        {result.damage && <p>Damage: {result.damage.rolls.join(' + ')} + 3 = <strong>{result.damage.total}</strong> slashing.</p>}
      </>}
    </div>
    {tally.rolls > 0 && <p className="academy-tally">{tally.successes} of {tally.rolls} rolls succeeded so far.</p>}
  </section>
}

const DC_LADDER = [[5, 'very easy'], [10, 'easy'], [15, 'medium'], [20, 'hard'], [25, 'very hard'], [30, 'nearly impossible']]
const percent = (chance) => `${Math.round(chance * 100)}%`

// Shows a DM how likely a character is to succeed before they pick a DC.
function OddsLab() {
  const [modifier, setModifier] = useState(5)
  const [dc, setDc] = useState(15)
  const [result, setResult] = useState(null)
  const normal = successChance(modifier, dc)

  function roll() {
    const { rolls } = rollDice('d20', 1)
    setResult(resolveD20({ rolls, modifier, target: dc }))
  }

  return <section className="academy-lab" aria-labelledby="lab-odds">
    <h3 id="lab-odds">Try it: how hard is this DC?</h3>
    <p>Pick the character’s modifier and a DC to see how often they will succeed. A level-1 character is usually between +0 and +5; a specialist might reach +7.</p>
    <div className="academy-controls">
      <label>Character’s modifier
        <select value={modifier} onChange={(event) => { setModifier(Number(event.target.value)); setResult(null) }}>
          {[-1, 0, 1, 2, 3, 4, 5, 6, 7].map((value) => <option key={value} value={value}>{formatModifier(value)}</option>)}
        </select>
      </label>
      <label>Difficulty Class
        <select value={dc} onChange={(event) => { setDc(Number(event.target.value)); setResult(null) }}>
          {DC_LADDER.map(([value, label]) => <option key={value} value={value}>DC {value} · {label}</option>)}
        </select>
      </label>
    </div>
    <dl className="academy-odds" aria-live="polite">
      <div><dt>Normal roll</dt><dd>{percent(normal)}</dd></div>
      <div><dt>With Advantage</dt><dd>{percent(successChance(modifier, dc, 'advantage'))}</dd></div>
      <div><dt>With Disadvantage</dt><dd>{percent(successChance(modifier, dc, 'disadvantage'))}</dd></div>
    </dl>
    <p className="academy-formula">{normal === 0
      ? 'This character cannot succeed. Do not ask for a roll; say it is beyond them, or offer another approach.'
      : normal === 1
        ? 'This character cannot fail. Do not ask for a roll; just say it works.'
        : `The die must show ${dc - modifier} or higher.`}</p>
    <button type="button" className="sr-secondary" onClick={roll}>Roll it once</button>
    <p className="academy-result" role="status">
      {result && <>Rolled {result.kept} {formatModifier(modifier)} = <strong>{result.total}</strong> against DC {dc}: <strong>{result.success ? 'success' : 'failure'}</strong>.</>}
    </p>
  </section>
}

// The numbers come from the same premade sheet a player can open in the
// Companion, so the lesson never disagrees with the rules engine.
function sheetParts(premadeId) {
  const sheet = makePremade(premades.find(({ id }) => id === premadeId))
  const scores = sheet.abilities.scores
  const proficiency = proficiencyBonus(sheet.level)
  const skills = new Set(sheet.skills.map((skill) => skill.toLowerCase().replaceAll(' ', '_')))
  const perception = SKILLS.find(({ key }) => key === 'perception')
  return { name: sheet.identity.name, summary: `Level ${sheet.level} ${sheet.identity.race} ${sheet.class}`, parts: [
    { id: 'ac', label: 'Armor Class', value: sheet.ac },
    { id: 'hp', label: 'Hit points', value: `${sheet.hp.current} / ${sheet.hp.max}` },
    { id: 'speed', label: 'Speed', value: `${sheet.speed} ft.` },
    { id: 'initiative', label: 'Initiative', value: formatModifier(abilityModifier(scores.dexterity) + (sheet.originFeat === 'Alert' ? proficiency : 0)) },
    { id: 'proficiency', label: 'Proficiency bonus', value: formatModifier(proficiency) },
    { id: 'attack', label: `${sheet.quickAttack.name} attack`, value: `${formatModifier(sheet.quickAttack.bonus)} to hit` },
    { id: 'perception', label: 'Perception (skill)', value: formatModifier(abilityModifier(scores[perception.ability]) + (skills.has('perception') ? proficiency : 0)) },
  ] }
}

function SheetFinder({ activity }) {
  const { name, summary, parts } = useMemo(() => sheetParts(activity.premade), [activity.premade])
  const [step, setStep] = useState(0)
  const [feedback, setFeedback] = useState({ text: '', solved: false })
  const question = useRef(null)
  const finished = step >= activity.prompts.length
  const [prompt, answer, explanation] = activity.prompts[Math.min(step, activity.prompts.length - 1)]

  function pick(part) {
    if (finished || feedback.solved) return
    if (part.id === answer) setFeedback({ text: `Correct: ${part.label}, ${part.value}. ${explanation}`, solved: true })
    else setFeedback({ text: `Not ${part.label}. Read the question again and try another number.`, solved: false })
  }

  function advance(to) {
    setStep(to)
    setFeedback({ text: '', solved: false })
    window.requestAnimationFrame(() => question.current?.focus())
  }

  return <section className="academy-lab" aria-labelledby="lab-sheet">
    <h3 id="lab-sheet">Try it: find the number on the sheet</h3>
    <p>This is the top of {name}’s sheet ({summary}). Read each question, then select the number you would use.</p>
    <p className="academy-question" tabIndex={-1} ref={question}>
      {finished
        ? `You found all ${activity.prompts.length}. Those six numbers cover most of what you will be asked for in a first session.`
        : <><strong>Question {step + 1} of {activity.prompts.length}:</strong> {prompt}</>}
    </p>
    <div className="academy-sheet" role="group" aria-label={`${name}’s sheet`}>
      {parts.map((part) => <button type="button" key={part.id} disabled={finished || feedback.solved} onClick={() => pick(part)}>
        <span>{part.label}</span><strong>{part.value}</strong>
      </button>)}
    </div>
    <p className="academy-result" role="status">{feedback.text}</p>
    <div className="academy-actions">
      {feedback.solved && <button type="button" className="sr-button" onClick={() => advance(step + 1)}>
        {step + 1 < activity.prompts.length ? 'Next question' : 'Finish'}
      </button>}
      {finished && <button type="button" className="sr-secondary" onClick={() => advance(0)}>Start again</button>}
    </div>
  </section>
}

// A scripted scene played one decision at a time, with real dice.
function Walkthrough({ activity }) {
  const [index, setIndex] = useState(0)
  const [feedback, setFeedback] = useState(null)
  const [rolled, setRolled] = useState(null)
  const [used, setUsed] = useState([])
  const title = useRef(null)
  const labelId = useId()
  const steps = activity.steps
  const finished = index >= steps.length
  const step = steps[Math.min(index, steps.length - 1)]
  const tracksResources = steps.some(({ uses }) => uses)
  const canContinue = !finished && (step.roll ? Boolean(rolled) : feedback?.best)

  function go(to) {
    if (to > index && step.uses) setUsed((current) => [...new Set([...current, step.uses])])
    if (to === 0) setUsed([])
    setIndex(to)
    setFeedback(null)
    setRolled(null)
    window.requestAnimationFrame(() => title.current?.focus())
  }

  function roll() {
    const { count, sides, bonus, target } = step.roll
    const dice = rollDice(`d${sides}`, count)
    const total = dice.total + bonus
    setRolled({ rolls: dice.rolls, total, success: target === undefined ? null : total >= target })
  }

  return <section className="academy-lab" aria-labelledby={labelId}>
    <h3 id={labelId}>Try it: {activity.title}</h3>
    <p>{activity.intro}</p>
    {tracksResources && <ul className="academy-resources" aria-label="What you have used this turn">
      {TURN_RESOURCES.map((resource) => <li key={resource} className={used.includes(resource) ? 'is-used' : ''}>
        <span aria-hidden="true">{used.includes(resource) ? '●' : '○'}</span> {RESOURCE_LABELS[resource]}
        <span className="sr-only">{used.includes(resource) ? ': used' : ': available'}</span>
      </li>)}
    </ul>}
    <div className="academy-step">
      <h4 tabIndex={-1} ref={title}>
        {finished ? 'Walk-through complete' : `Step ${index + 1} of ${steps.length}: ${step.title}`}
      </h4>
      {finished
        ? <p>That is the whole sequence. Run it again to see different dice, or go on to the questions below.</p>
        : <>
          <p>{step.text}</p>
          {step.choices && <div className="academy-choices" role="group" aria-label="Your options">
            {step.choices.map(([label, best, response]) => <button type="button" key={label} className="sr-secondary"
              aria-pressed={feedback?.label === label} onClick={() => setFeedback({ label, best, response })}>{label}</button>)}
          </div>}
          {step.roll && <button type="button" className="sr-button" onClick={roll}>{rolled ? 'Roll again' : step.roll.label}</button>}
          <div className="academy-result" role="status" aria-live="polite">
            {feedback && <p><strong>{feedback.best ? 'Good choice.' : 'Think again.'}</strong> {feedback.response}</p>}
            {rolled && <p>
              You rolled {rolled.rolls.join(' + ')}{step.roll.bonus ? ` ${formatModifier(step.roll.bonus)}` : ''} = <strong>{rolled.total}</strong>
              {step.roll.target !== undefined && ` against ${step.roll.targetLabel}`}.{' '}
              {rolled.success === null ? step.roll.done : rolled.success ? step.roll.success : step.roll.failure}
            </p>}
          </div>
        </>}
    </div>
    <div className="academy-actions">
      {canContinue && <button type="button" className="sr-button" onClick={() => go(index + 1)}>
        {index + 1 < steps.length ? 'Continue' : 'Finish'}
      </button>}
      {index > 0 && <button type="button" className="sr-secondary" onClick={() => go(0)}>Start again</button>}
    </div>
  </section>
}

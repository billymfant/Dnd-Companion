import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { academyLessons, academySources, academyUnits, gradeLesson } from '../data/academy.js'
import { rollDice } from '../lib/dnd.js'
import { RealmHeader } from '../realm/components.jsx'
import './academy.css'

const storageKey = 'dnd-companion:academy-course:v2'
const lessonIds = new Set(academyLessons.map(({ id }) => id))

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    return new Set(Array.isArray(saved) ? saved.filter((id) => lessonIds.has(id)) : [])
  } catch { return new Set() }
}

export default function Academy() {
  const [passed, setPassed] = useState(readProgress)
  const [activeId, setActiveId] = useState(() => academyLessons.find(({ id }) => !passed.has(id))?.id ?? academyLessons[0].id)
  const [saveError, setSaveError] = useState(false)
  const heading = useRef(null)
  const index = academyLessons.findIndex(({ id }) => id === activeId)
  const lesson = academyLessons[index]
  const next = academyLessons[index + 1]

  function choose(id) {
    setActiveId(id)
    window.requestAnimationFrame(() => heading.current?.focus())
  }

  function pass(id) {
    const updated = new Set([...passed, id])
    setPassed(updated)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...updated]))
      setSaveError(false)
    } catch { setSaveError(true) }
  }

  return <div className="sr-app">
    <RealmHeader back="/" />
    <main className="sr-main academy">
      <header className="academy-heading">
        <h1>Spirit of the Realm Academy</h1>
        <p>Learn to play D&D 5.5e, then practice the decisions you’ll make at the table.</p>
        <div className="academy-progress">
          <label htmlFor="course-progress">{passed.size} of {academyLessons.length} lessons passed</label>
          <progress id="course-progress" value={passed.size} max={academyLessons.length} />
        </div>
        {saveError && <p role="alert">Progress could not be saved on this device.</p>}
      </header>
      <div className="academy-layout">
        <nav className="academy-outline" aria-label="Course outline">
          {academyUnits.map((unit) => <section key={unit.title}>
            <h2>{unit.title}</h2>
            <ol>
              {unit.lessons.map(({ id, title }) => <li key={id}><button type="button" onClick={() => choose(id)}
                aria-current={id === activeId ? 'step' : undefined}>
                <span aria-hidden="true">{passed.has(id) ? '✓' : '○'}</span>
                <span>{title}{passed.has(id) && <span className="sr-only"> (passed)</span>}</span>
              </button></li>)}
            </ol>
          </section>)}
        </nav>
        <article className="academy-lesson" aria-labelledby="academy-lesson-title">
          <p className="sr-small">Lesson {index + 1} of {academyLessons.length}</p>
          <h2 id="academy-lesson-title" tabIndex={-1} ref={heading}>{lesson.title}</h2>
          <p className="academy-objective">{lesson.objective}</p>
          {lesson.teach.map(([title, explanation]) => <section key={title}>
            <h3>{title}</h3><p>{explanation}</p>
          </section>)}
          <section className="academy-example">
            <h3>At the table</h3><p>{lesson.example}</p>
          </section>
          {lesson.lab && <DicePractice key={`lab-${lesson.id}`} mode={lesson.lab} />}
          <KnowledgeCheck key={`quiz-${lesson.id}`} lesson={lesson} passed={passed.has(lesson.id)} onPass={() => pass(lesson.id)} />
          {passed.has(lesson.id) && <div className="sr-actions">
            {next && <button className="sr-button" type="button" onClick={() => choose(next.id)}>Next lesson</button>}
            {passed.size === academyLessons.length && <Link className="sr-secondary" to="/companion">Make a character</Link>}
            {passed.size < academyLessons.length && !next && <button className="sr-button" type="button"
              onClick={() => choose(academyLessons.find(({ id }) => !passed.has(id)).id)}>Continue unfinished lessons</button>}
          </div>}
          <a className="sr-text-button" href={academySources[lesson.source][1]} target="_blank" rel="noreferrer">
            Official reference · {academySources[lesson.source][0]} ↗
          </a>
        </article>
      </div>
    </main>
  </div>
}

function KnowledgeCheck({ lesson, passed, onPass }) {
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const answered = Object.keys(answers).length === lesson.questions.length
  const allCorrect = results?.every(Boolean)

  function submit(event) {
    event.preventDefault()
    if (!answered) return
    const graded = gradeLesson(lesson, answers)
    setResults(graded)
    if (graded.every(Boolean)) onPass()
  }

  return <section className="academy-quiz">
    <h3>Check your understanding</h3>
    <p>{passed ? 'Lesson passed. You can review or try the questions again.' : 'Answer every question correctly to pass. You can retry as often as you like.'}</p>
    <form onSubmit={submit}>
      {lesson.questions.map(([prompt, choices, , explanation], question) => <fieldset key={prompt}>
        <legend>{prompt}</legend>
        {choices.map((choice, answer) => <label key={choice}>
          <input type="radio" name={`${lesson.id}-${question}`} checked={answers[question] === answer}
            onChange={() => { setAnswers({ ...answers, [question]: answer }); setResults(null) }} />
          {choice}
        </label>)}
        {results && <p className={results[question] ? 'academy-correct' : 'academy-retry'}>
          <strong>{results[question] ? 'Correct.' : 'Try again.'}</strong> {explanation}
        </p>}
      </fieldset>)}
      <button className="sr-secondary" type="submit" disabled={!answered}>Check answers</button>
      {results && <p role="status">{allCorrect ? 'Lesson passed.' : `${results.filter(Boolean).length} of ${lesson.questions.length} correct. Review the feedback and try again.`}</p>}
    </form>
  </section>
}

function DicePractice({ mode }) {
  const [rollMode, setRollMode] = useState('normal')
  const [result, setResult] = useState(null)
  const modifier = 4
  const dc = 15
  function roll() {
    const { rolls } = rollDice('d20', rollMode === 'normal' ? 1 : 2)
    const kept = rollMode === 'disadvantage' ? Math.min(...rolls) : Math.max(...rolls)
    setResult({ rolls, kept, total: kept + modifier })
  }
  return <section className="academy-example">
    <h3>Practice roll</h3>
    <p>Roll a d20 for a DC {dc} check. Your total modifier is +{modifier}.</p>
    <div className="sr-actions">
      {mode === 'advantage' && <label>Roll type <select value={rollMode} onChange={(event) => {
        setRollMode(event.target.value)
        setResult(null)
      }}>
        <option value="normal">Normal</option><option value="advantage">Advantage</option><option value="disadvantage">Disadvantage</option>
      </select></label>}
      <button type="button" className="sr-secondary" onClick={roll}>Roll d20</button>
    </div>
    {result && <p role="status">Rolled {result.rolls.join(' and ')}. Kept {result.kept} + {modifier} = <strong>{result.total}</strong>. {result.total >= dc ? 'Success.' : 'Failure.'}</p>}
  </section>
}

import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { MAX_LEVEL, clampLevel } from '../lib/dnd.js'
import { CLASS_PATHS, classPath } from '../data/class-paths/index.js'
import { LEVELS, SUBCLASS_LEVEL, levelGains, levelStats, subclassKey, withArticle } from '../data/class-paths/shape.js'
import './class-constellation.css'

const SRD_URL = 'https://www.dndbeyond.com/srd'

function Choices({ choices, selected, disabled = [], onChoose }) {
  return <div className="constellation-paths">
    {choices.map(({ key, name, desc }) => <button key={key} type="button" className="sr-secondary"
      aria-pressed={selected.includes(key)} disabled={disabled.includes(key)} onClick={() => onChoose(key)}>
      <strong>{name}</strong><span>{desc}</span>
    </button>)}
  </div>
}

function ClassPicker() {
  return <main className="sr-main constellation">
    <header className="sr-workspace-heading">
      <div>
        <Link className="sr-text-button" to="/companion">← My Characters</Link>
        <p>2024 Player’s Handbook · D&D 5.5e</p>
        <h1>Class constellations</h1>
        <p className="sr-lede">Pick a class to step through its 20 levels and see how each subclass shapes the build.</p>
      </div>
    </header>
    <div className="constellation-paths">
      {Object.values(CLASS_PATHS).map(({ key, name, blurb }) => <Link key={key} className="sr-secondary" to={key}>
        <strong>{name}</strong><span>{blurb}</span>
      </Link>)}
    </div>
  </main>
}

// The choices made for each pick, read from the page address: { [pick.id]: [option key, …] }.
function readPicks(path, params) {
  const chosen = {}
  for (const pick of path.picks ?? []) {
    const taken = chosen[pick.without] ?? []
    chosen[pick.id] = pick.options.map(({ key }) => key)
      .filter((key) => params.getAll(pick.id).includes(key) && !taken.includes(key)).slice(0, pick.count)
  }
  return chosen
}

function Planner({ path }) {
  const [params, setParams] = useSearchParams()
  // `current` is the level of the character this plan was opened from, if any.
  const current = params.has('current') ? clampLevel(Number(params.get('current')) || 1) : null
  const level = clampLevel(Number(params.get('level')) || current || 1)
  const subclass = subclassKey(path, params.get('subclass'))
  const chosenPath = path.subclasses[subclass]
  const picks = path.picks ?? []
  const picked = readPicks(path, params)
  const pick = picks.find((item) => item.level === level)
  const word = withArticle(path.subclassWord)
  const update = (values) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) {
      next.delete(key)
      for (const item of [value].flat()) next.append(key, String(item))
    }
    setParams(next, { replace: true })
  }
  const jump = (level) => update({ level })
  const choose = (pick, key) => {
    const mine = picked[pick.id]
    if (pick.count > 1) return update({ [pick.id]: mine.includes(key) ? mine.filter((item) => item !== key) : [...mine, key] })
    // A single choice replaces the last one, and frees itself from any later pick that shares its options.
    update({ [pick.id]: key, ...Object.fromEntries(picks.filter((later) => later.without === pick.id).map((later) => [later.id, picked[later.id].filter((item) => item !== key)])) })
  }
  const steps = [
    ...picks.map((item) => {
      const names = item.options.filter(({ key }) => picked[item.id].includes(key)).map(({ name }) => name)
      return { level: item.level, title: item.title, summary: item.count > 1 ? `${names.length} of ${item.count} planned` : names[0] ?? 'Pick one' }
    }),
    { level: SUBCLASS_LEVEL, title: `Choose ${word}`, summary: chosenPath?.name ?? 'Pick one' },
  ]
  const title = steps.find((step) => step.level === level)?.title
  const stats = levelStats(path, level)

  return <main className="sr-main constellation">
    <header className="sr-workspace-heading">
      <div>
        <Link className="sr-text-button" to="/companion/constellation">← All classes</Link>
        <p>2024 Player’s Handbook · D&D 5.5e</p>
        <h1>{path.name} constellation</h1>
        <p className="sr-lede">{path.blurb} Step through the levels to see what is new, and pick {word} at level {SUBCLASS_LEVEL} to see how it shapes the build.</p>
      </div>
    </header>
    <nav className="constellation-steps" aria-label={`${path.name} build steps`}>
      {steps.map((step) => <button key={step.level} type="button" className="sr-secondary"
        aria-pressed={level === step.level} onClick={() => jump(step.level)}>
        <span>Level {step.level}</span><strong>{step.title}</strong><span>{step.summary}</span>
      </button>)}
    </nav>
    <section className="constellation-details" aria-labelledby="constellation-level">
      <h2 id="constellation-level">Level {level}{title ? ` · ${title}` : ''}</h2>
      <p>{stats.map(({ label, value }) => `${label} ${value}`).join(' · ')}</p>
      {stats.some(({ label }) => label === 'Spell slots') && <p className="constellation-note">Spell slots are listed from tier 1 upward.</p>}
      {pick && <>
        <p>{pick.intro}</p>
        <Choices choices={pick.options} selected={[...(picked[pick.without] ?? []), ...picked[pick.id]]}
          disabled={pick.options.map(({ key }) => key).filter((key) => (picked[pick.without] ?? []).includes(key)
            || (pick.count > 1 && picked[pick.id].length === pick.count && !picked[pick.id].includes(key)))}
          onChoose={(key) => choose(pick, key)} />
      </>}
      {level === SUBCLASS_LEVEL && <>
        <p>Pick {word} to see what it grants now and at {path.subclassLevels.length > 2 ? 'levels' : 'level'} {new Intl.ListFormat('en').format(path.subclassLevels.slice(1).map(String))}.</p>
        <Choices choices={Object.entries(path.subclasses).map(([key, { name, blurb }]) => ({ key, name, desc: blurb }))}
          selected={subclass ? [subclass] : []} onChoose={(subclass) => update({ subclass })} />
      </>}
      <h3>New at this level</h3>
      <ul className="constellation-gains">
        {levelGains(path, level, subclass).map(({ name, text }) => <li key={name}><strong>{name}</strong><span>{text}</span></li>)}
      </ul>
      <div className="cl-actions">
        {level > 1 && <button className="sr-secondary" type="button" onClick={() => jump(level - 1)}>← Level {level - 1}</button>}
        {level < MAX_LEVEL && <button className="sr-button" type="button" onClick={() => jump(level + 1)}>Preview level {level + 1}</button>}
      </div>
    </section>
    <section className="constellation-branches" aria-labelledby="constellation-road">
      <h2 id="constellation-road">Look ahead</h2>
      {chosenPath ? <>
        <p>{chosenPath.name} grants something new at each of these levels.</p>
        <div className="constellation-paths">
          {path.subclassLevels.map((star) => <button key={star} type="button" className="sr-secondary"
            aria-pressed={star === level} onClick={() => jump(star)}>
            <span>Level {star}</span>
            {chosenPath.features[star].flatMap(([name, text]) => [<strong key={name}>{name}</strong>, <span key={`${name} text`}>{text}</span>])}
          </button>)}
        </div>
      </> : <p>Subclass milestones are marked ✦. <button type="button" className="sr-text-button" onClick={() => jump(SUBCLASS_LEVEL)}>Choose {word}</button> to see its whole path here.</p>}
      <div className="constellation-levels">
        {LEVELS.map((star) => <button key={star} type="button" className="sr-secondary"
          aria-pressed={star === level} aria-current={star === current ? 'step' : undefined}
          aria-label={`Level ${star}${star === current ? ', your level' : ''}${path.subclassLevels.includes(star) ? ', subclass milestone' : ''}`}
          onClick={() => jump(star)}>{star}{path.subclassLevels.includes(star) && <span aria-hidden="true"> ✦</span>}</button>)}
      </div>
      {current && <p className="constellation-legend"><span aria-hidden="true" /> Your character is level {current}.</p>}
      <p className="constellation-note">
        Short summaries in our own words, not the full rules. <a className="sr-text-button" href={path.rulesUrl ?? SRD_URL}>Read the official {path.name} rules</a>.
        Class tables follow the <a className="sr-text-button" href={SRD_URL}>System Reference Document 5.2.1</a> by Wizards of the Coast LLC, licensed under CC-BY-4.0.
      </p>
    </section>
  </main>
}

export default function ClassConstellation() {
  const { classKey } = useParams()
  const path = classPath(classKey)
  if (!classKey) return <ClassPicker />
  return path ? <Planner path={path} /> : <Navigate to="/companion/constellation" replace />
}

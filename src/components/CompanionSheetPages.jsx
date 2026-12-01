import { ABILITIES, SKILLS, abilityModifier, formatModifier, proficiencyBonus } from '../lib/dnd.js'
import { CLASSES_BY_KEY } from '../data/srd/classes.js'

function Panel({ title, children }) {
  return <section className="cs-panel"><h3>{title}</h3>{children}</section>
}

function Values({ entries, className = '' }) {
  return <dl className={`cs-values ${className}`}>
    {entries.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value ?? '—'}</dd></div>)}
  </dl>
}

function Text({ value }) {
  return <p className="cs-text">{value || '—'}</p>
}

const spellName = (spell) => typeof spell === 'string' ? spell : spell?.name

export default function CompanionSheetPages({ sheet }) {
  const { identity, hp, spellcasting: magic } = sheet
  const klass = CLASSES_BY_KEY[identity.classKey]
  const scores = sheet.abilities.scores
  const proficiency = proficiencyBonus(sheet.level)
  const skills = new Set((sheet.skills ?? []).map((skill) => skill.toLowerCase().replaceAll(' ', '_')))
  const saves = new Set(klass?.savingThrows ?? [])
  const mod = (ability) => abilityModifier(scores[ability])
  const expertise = new Set(sheet.expertise ?? [])
  const skillBonus = ({ key, ability }) => mod(ability) + proficiency * (expertise.has(key) ? 2 : Number(skills.has(key)))
  const perception = SKILLS.find(({ key }) => key === 'perception')
  const attack = sheet.quickAttack
  const weapons = sheet.inventory.filter(({ type }) => type === 'weapon')
  const features = sheet.features ?? []
  const slots = Object.entries(magic?.slots ?? {})

  return <div className="cs-document">
    <article className="cs-page" aria-labelledby="cs-core">
      <header className="cs-page-header">
        <div><h2 id="cs-core">{identity.name}</h2><p>Character sheet</p></div>
        <Values entries={[[ 'Class & level', `${sheet.class} · ${sheet.level}`], ['Species', identity.race], ['Background', identity.background], ['Alignment', identity.alignment]]} />
      </header>
      <div className="cs-core">
        <div className="cs-stack">
          <Panel title="Ability scores">
            <dl className="cs-abilities">{ABILITIES.map(({ key, label }) => <div key={key}>
              <dt>{label}</dt><dd><strong>{formatModifier(mod(key))}</strong><span>{scores[key]}</span></dd>
            </div>)}</dl>
          </Panel>
          <Panel title="Saving throws"><dl className="cs-rows">
            {ABILITIES.map(({ key }) => <div key={key}><dt>{key}{saves.has(key) && <span aria-label="proficient"> ◆</span>}</dt>
              <dd>{formatModifier(mod(key) + (saves.has(key) ? proficiency : 0))}</dd></div>)}
          </dl></Panel>
          <Panel title="Skills"><dl className="cs-rows">
            {SKILLS.map((skill) => <div key={skill.key}><dt>{skill.label}{skills.has(skill.key) && <span aria-label="proficient"> ◆</span>}</dt>
              <dd>{formatModifier(skillBonus(skill))}</dd></div>)}
          </dl></Panel>
        </div>
        <div className="cs-stack">
          <Panel title="Combat">
            <Values entries={[[ 'Armor Class', sheet.ac], ['Initiative', formatModifier(mod('dexterity') + (sheet.originFeat === 'Alert' ? proficiency : 0))], ['Speed', `${sheet.speed} ft.`],
              ['Current HP', hp.current], ['Maximum HP', hp.max], ['Temporary HP', hp.temp ?? 0],
              ['Hit Dice', klass ? `${sheet.level}d${klass.hitDie}` : null], ['Proficiency', formatModifier(proficiency)], ['Passive Perception', 10 + skillBonus(perception)]]} />
          </Panel>
          <Panel title="Attacks and spellcasting">
            {attack ? <p>{attack.name} · {formatModifier(attack.bonus)} to hit · {attack.damage} {formatModifier(attack.modifier)}</p> :
              <Text value={weapons.map(({ name }) => name).join(', ')} />}
            {magic && <p>Spell save DC {magic.dc} · Spell attack {formatModifier(magic.attack)}</p>}
          </Panel>
          <Panel title="Equipment">
            <ul>{sheet.inventory.map(({ id, name, qty, equipped }) => <li key={id}>{name}{qty > 1 ? ` × ${qty}` : ''}{equipped ? ' · Equipped' : ''}</li>)}</ul>
            {sheet.currency && <p className="cs-currency">{Object.entries(sheet.currency).map(([type, value]) => `${value} ${type.toUpperCase()}`).join(' · ')}</p>}
          </Panel>
          {sheet.quickTurn && <Panel title="On your turn"><p>{sheet.quickTurn}</p></Panel>}
        </div>
        <div className="cs-stack">
          <Panel title="Features and traits">
            <dl className="cs-features">{features.map(({ name, desc }) => <div key={name}><dt>{name}</dt>{desc && <dd>{desc}</dd>}</div>)}</dl>
          </Panel>
          <Panel title="Proficiencies and languages">
            <Text value={sheet.languages?.join(', ')} />
          </Panel>
        </div>
      </div>
    </article>
    <article className="cs-page" aria-labelledby="cs-details">
      <header className="cs-page-header"><div><h2 id="cs-details">Character details</h2><p>{identity.name}</p></div></header>
      <div className="cs-details">
        <Panel title="Appearance">
          {identity.avatarUrl && <img className="cs-portrait" src={identity.avatarUrl} alt={`Portrait of ${identity.name}`} />}
          <Text value={identity.appearance || identity.description} />
        </Panel>
        <Panel title="Backstory"><Text value={identity.backstory} /></Panel>
        <Panel title="Personality"><Text value={identity.description} /></Panel>
        <Panel title="Allies and affiliations"><Text value={identity.allies} /></Panel>
      </div>
    </article>
    {magic && <article className="cs-page" aria-labelledby="cs-magic">
      <header className="cs-page-header"><div><h2 id="cs-magic">Spellcasting</h2><p>{identity.name} · {sheet.class}</p></div>
        <Values entries={[[ 'Spellcasting ability', magic.ability], ['Spell save DC', magic.dc], ['Spell attack', formatModifier(magic.attack)]]} />
      </header>
      <div className="cs-details">
        <Panel title="Spell slots"><Values entries={slots.map(([level, slot]) => [`Level ${level}`, `${slot.used ?? 0} / ${slot.total} used`])} /></Panel>
        {[[ 'Cantrips', magic.cantrips], ['Spells', magic.spells], ['Spellbook', magic.spellbook], ['Rituals', magic.rituals]].map(([label, list]) =>
          list?.length > 0 && <Panel key={label} title={label}><ul className="cs-spells">{list.map(spellName).filter(Boolean).map((name) => <li key={name}>{name}</li>)}</ul></Panel>)}
      </div>
    </article>}
  </div>
}

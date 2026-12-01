import { useState } from 'react'
import { getStartingChoices, normalizeStartingPicks, startingLimits } from '../../data/starting-spell-guide.js'

function ChoiceMenu({ title, options, selected, limit, onChange, hint }) {
  const [query, setQuery] = useState('')
  const keywords = query.toLowerCase().trim().split(/\s+/)
  const matches = options.filter(({ name, school, effect }) =>
    keywords.every((word) => `${name} ${school} ${effect}`.toLowerCase().includes(word)))
  return <section className="sr-origin-summary">
    <h4>{title} <span className="sr-small">· {selected.length}/{limit} selected</span></h4>
    <p>{hint}</p>
    {selected.length > 0 && <p className="sr-small">{selected.join(' · ')}</p>}
    <details className="sr-help-disclosure">
      <summary>Browse {title.toLowerCase()}</summary>
      <label className="grid gap-1">
        Search {title.toLowerCase()}
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {matches.length === 0 && <p role="status">No matches. Try a spell name or effect, such as healing.</p>}
      <ul className="mt-3 grid gap-2">
        {matches.map(({ name, school, concentration, ritual, material, effect }) => {
          const picked = selected.includes(name)
          return <li key={name}>
            <label className="flex items-start gap-2 rounded border border-panel-2 p-2">
              <input type="checkbox" className="mt-1 shrink-0" checked={picked} disabled={!picked && selected.length >= limit}
                onChange={() => onChange(picked ? selected.filter((entry) => entry !== name) : [...selected, name])}
                aria-label={name} />
              <span className="grid gap-1">
                <strong>{name}</strong>
                <span className="sr-small">{[school, concentration && 'Concentration', ritual && 'Ritual', material && 'Specific material'].filter(Boolean).join(' · ')}</span>
                <span>{effect}</span>
              </span>
            </label>
          </li>
        })}
      </ul>
    </details>
  </section>
}

export default function StartingSpellPicker({ hero, update }) {
  const classKey = hero.classKey
  const [cantripLimit, spellLimit] = startingLimits[classKey]
  const cantripOptions = getStartingChoices(classKey, 0)
  const spellOptions = getStartingChoices(classKey, 1)
  const cantrips = normalizeStartingPicks(hero.cantrips, cantripOptions)
  const spells = normalizeStartingPicks(hero.spells, spellOptions)
  const preparedOptions = spellOptions.filter(({ name }) => spells.includes(name))
  const prepared = normalizeStartingPicks(hero.prepared, preparedOptions)
  const wizard = classKey === 'wizard'

  return <section className="space-y-3">
    <h3 className="sr-magic-heading">Your starting magic</h3>
    <p>Cantrips use no slots. Level-1 spells usually spend slots when cast. Concentration spells compete for the same concentration, and spells marked Ritual may have a slower casting option.</p>
    {cantripLimit > 0 && <ChoiceMenu title="Cantrips" options={cantripOptions} selected={cantrips} limit={cantripLimit}
      hint={`Choose ${cantripLimit} spells you can cast without spending a slot.`} onChange={(next) => update({ cantrips: next })} />}
    <ChoiceMenu title={wizard ? 'Spellbook' : 'Level-1 spells'} options={spellOptions} selected={spells} limit={spellLimit}
      hint={wizard ? 'Choose six spells to record in your spellbook.' : `Choose ${spellLimit} spells to start with.`}
      onChange={(next) => update({ spells: next, ...(wizard ? { prepared: prepared.filter((name) => next.includes(name)) } : {}) })} />
    {wizard && <ChoiceMenu title="Prepared spells" options={preparedOptions} selected={prepared} limit={4}
      hint="Prepare four spells from your spellbook for regular casting. You can cast eligible rituals from your book without preparing them."
      onChange={(next) => update({ prepared: next })} />}
    {classKey === 'ranger' && <p><strong>Always prepared:</strong> Hunter’s Mark is granted by Favored Enemy and doesn’t use either selection.</p>}
    <p className="sr-small">Spell lists and tags adapted from Wizards of the Coast’s <a className="underline" href="https://www.dndbeyond.com/srd" target="_blank" rel="noreferrer">SRD 5.2.1</a> under <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Explanations are summarized.</p>
  </section>
}

import { ABILITY_KEYS, starterHero, BACKGROUNDS_2024 } from './model.js'
import { ABILITY_HELP } from './character.js'
import { POINT_BUY_COST, pointBuyCost } from '../data/srd/pointbuy.js'
import { Field, Notice } from './components.jsx'

const METHODS = [['standard', 'Standard array'], ['pointbuy', 'Point buy']]
const STANDARD_VALUES = [15, 14, 13, 12, 10, 8]
const POINT_BUDGET = 27

export default function GuidedAbilities({ hero, klass, update }) {
  const pointbuy = hero.abilityMethod === 'pointbuy'
  const remaining = POINT_BUDGET - pointBuyCost(hero.abilities)
  const bg = BACKGROUNDS_2024[hero.background]

  // Standard array: picking a value another ability holds swaps the two.
  function assign(ability, value) {
    const other = ABILITY_KEYS.find((key) => key !== ability && hero.abilities[key] === value)
    update({ abilities: {
      ...hero.abilities,
      ...(!pointbuy && other ? { [other]: hero.abilities[ability] } : {}),
      [ability]: value,
    } })
  }

  function chooseMethod(id) {
    update({
      abilityMethod: id,
      abilities: id === 'pointbuy' ? Object.fromEntries(ABILITY_KEYS.map((key) => [key, 8])) : starterHero(hero.classKey).abilities,
    })
  }

  return <>
    <div className="sr-segments" role="group" aria-label="Ability score method">
      {METHODS.map(([id, label]) => <button type="button" key={id}
        aria-pressed={(hero.abilityMethod || 'standard') === id} onClick={() => chooseMethod(id)}>{label}</button>)}
    </div>
    <div className="sr-points-guide">
      <div role="status">
        <strong>{pointbuy ? `${remaining} / ${POINT_BUDGET}` : STANDARD_VALUES.join(' · ')}</strong>
        <span>{pointbuy ? 'points remaining' : 'assign each value once'}</span>
      </div>
      <button type="button" className="sr-secondary" onClick={() => update({ abilities: starterHero(hero.classKey).abilities })}>
        Use suggested {klass.name.toLowerCase()} scores
      </button>
      <p>{pointbuy
        ? 'Start with 8 in each ability. Raising a score spends points; 14 and 15 cost more. You have 27 points. Scores stay between 8 and 15 before background boosts.'
        : 'Changing a score swaps its value with the ability that already has it. Put your highest score in your class’s key ability.'}</p>
    </div>
    <div className="sr-ability-editor">
      {ABILITY_KEYS.map((key) => {
        const score = hero.abilities[key]
        const bonus = (hero.boost2 === key ? 2 : 0) + (hero.boost1 === key ? 1 : 0)
        const final = score + bonus
        const modifier = Math.floor((final - 10) / 2)
        const { name, short, example } = ABILITY_HELP[key]
        const nextCost = POINT_BUY_COST[score + 1] - POINT_BUY_COST[score]
        return <div className="sr-ability-row" key={key}>
          <div>
            <label htmlFor={`ability-${key}`}>{name}{klass.primaryAbility.includes(key) && <span className="sr-primary-stat">KEY ABILITY</span>}</label>
            <small>{short} · {example}</small>
          </div>
          {pointbuy
            ? <div className="sr-stepper-control">
              <button type="button" aria-label={`Decrease ${name}`} disabled={score <= 8} onClick={() => assign(key, score - 1)}>−</button>
              <output id={`ability-${key}`}>{score}</output>
              <button type="button" aria-label={`Increase ${name}`} disabled={score >= 15 || remaining < nextCost} onClick={() => assign(key, score + 1)}>+</button>
            </div>
            : <select id={`ability-${key}`} aria-label={`${name} score`} value={score} onChange={(event) => assign(key, Number(event.target.value))}>
              {STANDARD_VALUES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>}
          <span className="sr-final-score"><strong>{final}</strong><small>{bonus ? `${score} + ${bonus}` : 'base score'}</small></span>
          <span className="sr-score-mod">{modifier >= 0 ? '+' : ''}{modifier}<small>modifier</small></span>
        </div>
      })}
    </div>
    <div className="sr-form-row">
      {[['boost2', 'Background +2'], ['boost1', 'Background +1']].map(([field, label]) => <Field key={field} label={label}>
        <select value={hero[field]} onChange={(event) => update({ [field]: event.target.value })}>
          {bg.abilities.map((ability) => <option key={ability} value={ability}>{ABILITY_HELP[ability].name}</option>)}
        </select>
      </Field>)}
    </div>
    {hero.boost1 === hero.boost2 && <Notice error>Choose a different ability for each background boost.</Notice>}
    <details className="sr-help-disclosure">
      <summary>How do scores become modifiers?</summary>
      <p>The modifier is the number you add to most rolls. Scores 10–11 give +0, 12–13 give +1, 14–15 give +2, and 16–17 give +3. A background boost is added after buying or assigning your base scores.</p>
      {pointbuy && <p>Point costs: 8 = 0, 9 = 1, 10 = 2, 11 = 3, 12 = 4, 13 = 5, 14 = 7, 15 = 9.</p>}
    </details>
  </>
}

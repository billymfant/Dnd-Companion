import { RULESETS } from '../../data/srd/rulesets.js'
import OptionCard from './OptionCard.jsx'
import Primer from './Primer.jsx'
import { StepHeading } from './RaceStep.jsx'

// Step 0 — pick the rules edition the whole character is built with.
// The choice (`choices.ruleset`) is threaded into the data getters and the
// rules engine; the key 2024 change is that ability boosts come from the
// background rather than the species.
export default function RulesetStep({ choices, update }) {
  function pick(key) {
    // Switching edition can invalidate later choices (species/backgrounds
    // differ), so clear the downstream selections to avoid stale state.
    update({
      ruleset: key,
      raceKey: null,
      subraceKey: null,
      raceChoiceBonuses: null,
      raceSkills: [],
      backgroundKey: null,
    })
  }

  return (
    <div>
      <Primer concepts={['ruleset']} />
      <StepHeading
        title="Choose your Ruleset"
        subtitle="Which edition of D&D are you playing? Ask your DM if you're unsure."
      />

      <div className="grid sm:grid-cols-2 gap-3">
        {RULESETS.map((r) => (
          <OptionCard
            key={r.key}
            testId={`ruleset-${r.key}`}
            selected={choices.ruleset === r.key}
            title={r.name}
            onClick={() => pick(r.key)}
          >
            {r.short}
          </OptionCard>
        ))}
      </div>
    </div>
  )
}

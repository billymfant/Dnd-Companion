import {
  SKILLS,
  formatModifier,
  proficiencyBonus,
  skillBonus,
} from '../lib/dnd.js'
import { getSheet, getSkillProficiencies, toggleSkill } from '../lib/characters.js'
import Card from './ui/Card.jsx'

// Lists all 18 skills with a proficiency toggle. The skill bonus =
// ability modifier + proficiency bonus when proficient (doubled with
// expertise); a Bard of level 2+ adds half proficiency to the rest (Jack of
// All Trades). Tapping a skill toggles proficiency and saves it.
// Ability scores come from the canonical sheet (which level-up keeps current),
// falling back to the legacy flat columns for demo characters.
export default function SkillsList({ character }) {
  const profs = getSkillProficiencies(character)
  const sheet = getSheet(character)
  const level = sheet.level ?? character.level
  const profBonus = proficiencyBonus(level)
  const scoreFor = (ability) => Number(sheet.abilities?.scores?.[ability] ?? character[ability] ?? 10)
  const classKey = sheet.identity?.classKey || String(character.class || '').toLowerCase()
  const jackOfAllTrades = classKey === 'bard' && Number(level) >= 2

  return (
    <Card className="p-3">
      <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1">
        {SKILLS.map((s) => {
          const rank = profs[s.key]
          const proficient = Boolean(rank)
          const expert = rank === 'expertise'
          const bonus = skillBonus(scoreFor(s.ability), level, rank, { jackOfAllTrades })
          return (
            <button
              key={s.key}
              onClick={() => toggleSkill(character, s.key)}
              className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-panel-2 text-left transition"
              title={expert ? 'Expertise (double proficiency) · tap to remove' : 'Tap to toggle proficiency'}
              aria-pressed={proficient}
            >
              {/* proficiency dot */}
              <span
                className={`w-3 h-3 rounded-full border shrink-0 ${
                  proficient ? 'bg-gold border-gold' : 'border-muted'
                } ${expert ? 'ring-2 ring-gold/60' : ''}`}
              />
              <span className="w-10 text-right font-mono text-parchment">
                {formatModifier(bonus)}
              </span>
              <span className="flex-1 text-sm text-parchment">{s.label}</span>
              <span className="text-[10px] text-muted uppercase">
                {s.ability.slice(0, 3)}
              </span>
            </button>
          )
        })}
      </div>
      <p className="text-[11px] text-muted mt-2 px-2">
        Tap a skill to toggle proficiency · proficiency bonus +{profBonus}
        {jackOfAllTrades ? ` · Jack of All Trades adds +${Math.floor(profBonus / 2)} to untrained skills` : ''}
      </p>
    </Card>
  )
}

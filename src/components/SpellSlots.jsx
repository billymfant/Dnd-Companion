import { getSheet, getSpellSlots, setSpellLevel, patchCharacter } from '../lib/characters.js'
import Card from './ui/Card.jsx'
import Button from './ui/Button.jsx'

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

// Spell slot tracker. Taps spend / regain slots; a rest button refills them.
// For characters built with the rules engine the totals come from the sheet
// (sheet.spellcasting.slots, which level-up keeps correct) and only the
// "used" count is stored here. Legacy characters set their totals by hand.
export default function SpellSlots({ character }) {
  const slots = getSpellSlots(character)
  const casting = getSheet(character).spellcasting
  const sheetSlots = casting?.slots && Object.keys(casting.slots).length ? casting.slots : null
  const pact = Boolean(casting?.pact)

  const levelData = (lvl) => {
    const stored = slots[lvl] || { total: 0, used: 0 }
    if (!sheetSlots) return stored
    const total = Number(sheetSlots[lvl]?.total) || 0
    return { total, used: Math.min(Number(stored.used) || 0, total) }
  }

  const changeTotal = (lvl, delta) => {
    const d = levelData(lvl)
    const total = Math.max(0, d.total + delta)
    setSpellLevel(character, lvl, { total, used: Math.min(d.used, total) })
  }

  const spend = (lvl) => {
    const d = levelData(lvl)
    if (d.used < d.total) setSpellLevel(character, lvl, { ...d, used: d.used + 1 })
  }
  const regain = (lvl) => {
    const d = levelData(lvl)
    if (d.used > 0) setSpellLevel(character, lvl, { ...d, used: d.used - 1 })
  }

  const longRest = () => {
    const reset = {}
    LEVELS.forEach((lvl) => {
      const d = levelData(lvl)
      if (d.total > 0) reset[lvl] = { total: d.total, used: 0 }
    })
    patchCharacter(character.id, { spell_slots: reset })
  }

  // Only show levels that have any slots, plus always show level 1 to start.
  const visible = LEVELS.filter((lvl) => levelData(lvl).total > 0)
  const showLevels = visible.length ? visible : [1]

  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-bold text-parchment">{pact ? 'Pact Magic Slots' : 'Spell Slots'}</h3>
        <Button variant="ghost" className="text-xs py-1" onClick={longRest}>
          🌙 {pact ? 'Short or long rest' : 'Long rest'}
        </Button>
      </div>

      <div className="space-y-2">
        {showLevels.map((lvl) => {
          const d = levelData(lvl)
          return (
            <div key={lvl} className="flex items-center gap-2">
              <span className="w-12 text-sm text-muted">Lvl {lvl}</span>

              {/* slot pips */}
              <div className="flex-1 flex flex-wrap gap-1">
                {Array.from({ length: d.total }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => (i < d.total - d.used ? spend(lvl) : regain(lvl))}
                    className={`w-5 h-5 rounded-full border transition ${
                      i < d.total - d.used
                        ? 'bg-gold border-gold'
                        : 'bg-ink border-muted'
                    }`}
                    title={i < d.total - d.used ? 'Spend slot' : 'Regain slot'}
                    aria-label={`Level ${lvl} slot ${i + 1}: ${i < d.total - d.used ? 'available, spend' : 'spent, regain'}`}
                  />
                ))}
                {d.total === 0 && <span className="text-xs text-muted">no slots</span>}
              </div>

              {/* adjust total (legacy characters only; the sheet sets it otherwise) */}
              <div className="flex items-center gap-1">
                {!sheetSlots && (
                  <button onClick={() => changeTotal(lvl, -1)} aria-label={`Fewer level ${lvl} slots`}
                    className="w-6 h-6 rounded bg-panel-2 text-parchment">−</button>
                )}
                <span className="w-8 text-center text-xs text-muted">{d.used}/{d.total}</span>
                {!sheetSlots && (
                  <button onClick={() => changeTotal(lvl, 1)} aria-label={`More level ${lvl} slots`}
                    className="w-6 h-6 rounded bg-panel-2 text-parchment">+</button>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <p className="text-[11px] text-muted mt-2">
        Filled pips = available · tap a pip to spend or regain
        {sheetSlots ? ' · slot totals follow your class and level.' : ' · use ＋ to set how many slots you have.'}
      </p>
    </Card>
  )
}

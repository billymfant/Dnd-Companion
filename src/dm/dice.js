// Dice for the DM's table tools. Pure functions; pass `random` in tests.
const SIDES = [4, 6, 8, 10, 12, 20, 100]

export function rollDie(sides, random = Math.random) {
  return Math.floor(random() * sides) + 1
}

// Parses expressions like "d20", "2d6+3", "1d8 + 2d6 - 1". Returns null when
// the text is not a dice expression, so the UI can say so instead of guessing.
export function parseDice(text) {
  const clean = String(text || '').toLowerCase().replace(/\s+/g, '')
  if (!clean || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(clean)) return null
  const terms = []
  for (const [, sign, body] of clean.matchAll(/([+-]?)(\d*d\d+|\d+)/g)) {
    const factor = sign === '-' ? -1 : 1
    if (body.includes('d')) {
      const [count, sides] = body.split('d')
      const dice = Number(count || 1), faces = Number(sides)
      if (dice < 1 || dice > 100 || faces < 2 || faces > 1000) return null
      terms.push({ dice, sides: faces, factor })
    } else {
      terms.push({ flat: Number(body) * factor })
    }
  }
  return terms.some((term) => term.dice) ? terms : null
}

export function rollExpression(text, random = Math.random, critical = false) {
  const terms = parseDice(text)
  if (!terms) return null
  let total = 0
  const parts = []
  for (const term of terms) {
    if (term.dice) {
      const count = critical ? term.dice * 2 : term.dice
      const rolls = Array.from({ length: count }, () => rollDie(term.sides, random))
      total += term.factor * rolls.reduce((sum, value) => sum + value, 0)
      parts.push(`${term.factor < 0 ? '−' : parts.length ? '+' : ''}${count}d${term.sides} [${rolls.join(', ')}]`)
    } else {
      total += term.flat
      parts.push(`${term.flat < 0 ? '−' : '+'}${Math.abs(term.flat)}`)
    }
  }
  return { total, detail: parts.join(' ') }
}

// A d20 check with a modifier. mode: 'normal' | 'advantage' | 'disadvantage'.
export function rollD20({ modifier = 0, mode = 'normal' } = {}, random = Math.random) {
  const first = rollDie(20, random)
  const second = mode === 'normal' ? null : rollDie(20, random)
  const kept = second === null ? first : mode === 'advantage' ? Math.max(first, second) : Math.min(first, second)
  return {
    total: kept + modifier,
    kept,
    rolls: second === null ? [first] : [first, second],
    natural20: kept === 20,
    natural1: kept === 1,
  }
}

export const QUICK_DICE = SIDES

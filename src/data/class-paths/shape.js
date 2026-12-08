// What a class path file holds, and the pure helpers the constellation planner reads it with.
//
// export default {
//   key: 'warlock', name: 'Warlock',
//   blurb: 'One sentence on what the class is.',
//   subclassWord: 'patron',              // lower-case noun: "Choose a patron"
//   subclassLevels: [3, 6, 10, 14],      // levels where the subclass grants something; starts at 3
//   features: { 1: [[name, text], …] },  // class features by level, without the subclass rows
//   tracks: [{ label: 'Invocations', values: [20 values, level 1 first] }],  // numbers that grow
//   subclasses: { fiend: { name, blurb, aliases?, features: { 3: [[name, text], …], … } } },
//   picks?: [{ id, level, title, count, intro, options: [{ key, name, desc }], without? }],
//   rulesUrl?: 'https://…',
// }
//
// A track value is a number or short string ("d6", "+2", "4/3/2"); null means "not yet".
// A pick is a choice made at level 1 or 2; `without` names an earlier pick whose choices are taken.
import { MAX_LEVEL, clampLevel, proficiencyBonus } from '../../lib/dnd.js'

export const LEVELS = Array.from({ length: MAX_LEVEL }, (_, index) => index + 1)
export const SUBCLASS_LEVEL = 3

// "a patron", "an oath".
export const withArticle = (word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`

const FILLER = /\b(the|of|path|college|domain|circle|oath|patron|school|way|warrior|sorcery|bloodline)\b/g
const plain = (value) => String(value ?? '').toLowerCase().replace(/[^a-z]+/g, ' ').replace(FILLER, ' ').replace(/\s+/g, ' ').trim()

// Accepts a planner key ("fiend") or a name saved on a sheet ("The Fiend", "Fiend Patron").
export function subclassKey(path, value) {
  const wanted = plain(value)
  if (!wanted) return null
  const match = Object.entries(path.subclasses).find(([key, { name, aliases = [] }]) =>
    [key, name, ...aliases].some((label) => plain(label) === wanted))
  return match ? match[0] : null
}

const trackValue = (track, level) => track.values[level - 1] ?? null

// The numbers a character of this class has at a level, as [{ label, value }].
export function levelStats(path, value) {
  const level = clampLevel(value)
  return [
    { label: 'Proficiency', value: `+${proficiencyBonus(level)}` },
    ...path.tracks.map((track) => ({ label: track.label, value: trackValue(track, level) })).filter((stat) => stat.value !== null),
  ]
}

// What is new at a level, as [{ name, text, subclass? }]. `subclass` is a key of path.subclasses or null.
export function levelGains(path, value, subclass = null) {
  const level = clampLevel(value)
  const chosen = path.subclasses[subclass]
  const gains = (path.features[level] ?? []).map(([name, text]) => ({ name, text }))

  if (path.subclassLevels.includes(level)) {
    if (chosen) gains.push(...chosen.features[level].map(([name, text]) => ({ name, text, subclass: true })))
    else if (level === SUBCLASS_LEVEL) gains.push({ name: `${path.name} subclass`, text: `Choose ${withArticle(path.subclassWord)}.`, subclass: true })
    else gains.push({ name: `Your ${path.subclassWord}`, text: `Choose ${withArticle(path.subclassWord)} at level ${SUBCLASS_LEVEL} to see what it grants here.`, subclass: true })
  }
  if (level > 1) {
    for (const track of path.tracks) {
      const now = trackValue(track, level)
      const before = trackValue(track, level - 1)
      if (now !== null && now !== before) gains.push({ name: track.label, text: before === null ? `Now ${now}.` : `Now ${now}, up from ${before}.` })
    }
  }
  return gains
}

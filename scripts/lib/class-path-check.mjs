// Lists what is wrong with one class path file (src/data/class-paths/<class>.js). Empty = sound.
import { LEVELS, SUBCLASS_LEVEL, levelGains } from '../../src/data/class-paths/shape.js'

const MAX_TEXT = 220
const isText = (value) => typeof value === 'string' && value.trim() === value && value.length > 0

function pairProblems(pairs, where) {
  if (!Array.isArray(pairs) || !pairs.length) return [`${where}: needs at least one [name, text] pair`]
  return pairs.flatMap((pair, index) => {
    if (!Array.isArray(pair) || pair.length !== 2 || !isText(pair[0]) || !isText(pair[1])) return [`${where}[${index}]: must be [name, text]`]
    const [name, text] = pair
    return [
      text.length > MAX_TEXT && `${where} "${name}": text is ${text.length} characters, limit ${MAX_TEXT}`,
      !/[.!?]$/.test(text) && `${where} "${name}": text must end a sentence`,
    ].filter(Boolean)
  })
}

export function classPathProblems(path) {
  const problems = []
  const bad = (message) => problems.push(message)
  for (const field of ['key', 'name', 'blurb', 'subclassWord']) if (!isText(path?.[field])) bad(`${field}: missing`)
  if (problems.length) return problems

  const levels = path.subclassLevels
  if (!Array.isArray(levels) || levels[0] !== SUBCLASS_LEVEL || levels.some((level, index) => !LEVELS.includes(level) || level <= levels[index - 1])) {
    bad(`subclassLevels: must rise from ${SUBCLASS_LEVEL}`)
    return problems
  }

  for (const [level, pairs] of Object.entries(path.features ?? {})) {
    if (!LEVELS.includes(Number(level))) bad(`features.${level}: not a level`)
    problems.push(...pairProblems(pairs, `features.${level}`))
  }
  for (const level of [4, 8, 12, 16]) {
    if (!path.features?.[level]?.some(([name]) => name === 'Ability Score Improvement')) bad(`features.${level}: missing "Ability Score Improvement"`)
  }
  if (!path.features?.[19]?.some(([name]) => name === 'Epic Boon')) bad('features.19: missing "Epic Boon"')

  if (!Array.isArray(path.tracks)) bad('tracks: must be a list')
  for (const track of path.tracks ?? []) {
    const where = `track "${track.label}"`
    if (!isText(track.label)) bad('track: missing label')
    if (!Array.isArray(track.values) || track.values.length !== LEVELS.length) { bad(`${where}: needs ${LEVELS.length} values`); continue }
    track.values.forEach((value, index) => {
      if (value !== null && !['number', 'string'].includes(typeof value)) bad(`${where}: bad value at level ${index + 1}`)
      if (value === null && index > 0 && track.values[index - 1] !== null) bad(`${where}: null after a value at level ${index + 1}`)
    })
  }

  const subclasses = Object.entries(path.subclasses ?? {})
  if (!subclasses.length) bad('subclasses: none')
  for (const [key, subclass] of subclasses) {
    const where = `subclasses.${key}`
    if (!/^[a-z]+(-[a-z]+)*$/.test(key)) bad(`${where}: key must be lower-case words joined by hyphens`)
    if (!isText(subclass.name) || !isText(subclass.blurb)) bad(`${where}: needs name and blurb`)
    if (subclass.aliases && !subclass.aliases.every(isText)) bad(`${where}: aliases must be text`)
    const have = Object.keys(subclass.features ?? {}).map(Number).sort((a, b) => a - b)
    if (have.join() !== levels.join()) bad(`${where}: features must cover levels ${levels.join(', ')} and no others (has ${have.join(', ') || 'none'})`)
    for (const level of have) problems.push(...pairProblems(subclass.features[level], `${where}.features.${level}`))
  }

  const pickIds = []
  for (const pick of path.picks ?? []) {
    const where = `pick "${pick.id}"`
    if (!isText(pick.id) || pickIds.includes(pick.id) || ['level', 'current', 'subclass'].includes(pick.id)) bad(`${where}: id must be unique and not a reserved word`)
    if (![1, 2].includes(pick.level)) bad(`${where}: level must be 1 or 2`)
    if (!isText(pick.title) || !isText(pick.intro)) bad(`${where}: needs title and intro`)
    const keys = (pick.options ?? []).map((option) => option.key)
    if (!(pick.count >= 1) || keys.length <= pick.count) bad(`${where}: needs more options than its count`)
    if (new Set(keys).size !== keys.length || !(pick.options ?? []).every((option) => isText(option.key) && isText(option.name) && isText(option.desc))) bad(`${where}: options need unique key, name, desc`)
    if (pick.without && !pickIds.includes(pick.without)) bad(`${where}: "without" must name an earlier pick`)
    pickIds.push(pick.id)
  }
  if (new Set((path.picks ?? []).map((pick) => pick.level)).size !== (path.picks ?? []).length) bad('picks: one pick per level')

  if (problems.length) return problems
  for (const subclass of [null, ...Object.keys(path.subclasses)]) {
    for (const level of LEVELS) {
      const names = levelGains(path, level, subclass).map((gain) => gain.name)
      if (!names.length) bad(`level ${level} (${subclass ?? 'no subclass'}): gains nothing`)
      if (new Set(names).size !== names.length) bad(`level ${level} (${subclass ?? 'no subclass'}): two gains share a name (${names.join(', ')})`)
    }
  }
  return problems
}

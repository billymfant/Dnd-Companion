import { ABILITIES, abilityModifier, proficiencyBonus } from '../lib/dnd.js'
import { CLASSES_BY_KEY } from '../data/srd/classes.js'
import { validateSheet } from '../pages/companion-library.js'

// Pictures shared at a table travel inside the sheet; a link to another site is dropped.
const SHARED_IMAGE = /^data:image\//

// A sheet shared through a table room, read or sent: a cleaned copy, or null when it is not a usable sheet.
// Never throws, whatever arrives.
export function safeRoomSheet(sheet) {
  try {
    const checked = validateSheet(sheet).sheet
    if (!checked) return null
    const identity = { ...checked.identity }
    for (const key of ['avatarUrl', 'bannerUrl']) {
      if (key in identity && !(typeof identity[key] === 'string' && (identity[key] === '' || SHARED_IMAGE.test(identity[key])))) delete identity[key]
    }
    return { ...checked, identity }
  } catch { return null }
}

export function campaignSheetFromHero(hero) {
  if (!hero.sheet) return null
  const { sheet } = hero
  return safeRoomSheet({
    ...sheet,
    level: hero.level,
    ac: hero.ac ?? sheet.ac,
    hp: { ...sheet.hp, max: hero.maxHp ?? sheet.hp?.max, current: hero.hp ?? sheet.hp?.current },
    conditions: hero.conditions ?? sheet.conditions,
  })
}

export function applyCampaignSheets(party, input) {
  const rows = (Array.isArray(input) ? input : []).flatMap((row) => {
    const sheet = row && safeRoomSheet(row.sheet)
    return sheet ? [{ ...row, sheet }] : []
  })
  const index = new Map(rows.map((row) => [row.hero_id, row.sheet]))
  const fromSheet = (hero, sheet) => ({ ...hero, sheet, name: sheet.identity.name, className: sheet.class, level: sheet.level,
    hp: sheet.hp?.current ?? null, maxHp: sheet.hp?.max ?? null, ac: sheet.ac ?? null,
    conditions: sheet.conditions ?? [] })
  const known = new Set(party.map((hero) => hero.id))
  const added = rows.filter((row) => row.sheet && !known.has(row.hero_id))
    .map((row) => fromSheet({ id: row.hero_id, sourceId: null }, row.sheet))
  const updated = party.map((hero) => {
    const sheet = index.get(hero.id)
    return sheet ? fromSheet(hero, sheet) : hero
  })
  return added.length ? [...updated, ...added] : updated
}

const listed = (value) => String(value ?? '').split(/[,\n]+/).map((text) => text.trim()).filter(Boolean)

export function advanceCampaignSheet(sheet, choices) {
  if (sheet.level >= 20) throw new Error('This character has reached level 20.')
  const die = CLASSES_BY_KEY[sheet.identity.classKey]?.hitDie
  if (!die) throw new Error('This character has no class hit die.')
  const roll = Number(choices.hpRoll || die / 2 + 1)
  if (!Number.isInteger(roll) || roll < 1 || roll > die) throw new Error(`Enter a hit die roll from 1 to ${die}.`)
  const level = sheet.level + 1
  const previous = sheet.abilities.scores
  const scores = Object.fromEntries(ABILITIES.map(({ key }) => {
    const score = Number(choices.scores?.[key] || previous[key])
    if (!Number.isInteger(score) || score < 1 || score > 30) throw new Error('Ability scores must be between 1 and 30.')
    return [key, score]
  }))
  const con = abilityModifier(scores.constitution)
  const hpGain = Math.max(1, roll + con) + sheet.level * (con - abilityModifier(previous.constitution))
  const max = Math.max(1, sheet.hp.max + hpGain)
  const proficiencyGain = proficiencyBonus(level) - proficiencyBonus(sheet.level)
  const modifierGain = (ability) => ability && scores[ability] !== undefined
    ? abilityModifier(scores[ability]) - abilityModifier(previous[ability]) : 0
  const features = new Map((sheet.features ?? []).map((feature) => [feature.name, feature]))
  for (const line of String(choices.features ?? '').split('\n')) {
    const [name, ...description] = line.split('|')
    if (name.trim()) features.set(name.trim(), { name: name.trim(), desc: description.join('|').trim() })
  }
  const classAbility = CLASSES_BY_KEY[sheet.identity.classKey]?.spellcastingAbility
  const spells = sheet.spellcasting ?? (classAbility && choices.slots && {
    ability: classAbility, dc: 8 + abilityModifier(previous[classAbility]) + proficiencyBonus(sheet.level),
    attack: abilityModifier(previous[classAbility]) + proficiencyBonus(sheet.level),
  })
  const attack = sheet.quickAttack
  return {
    ...sheet, level,
    identity: { ...sheet.identity, subclass: choices.subclass?.trim() || sheet.identity.subclass },
    abilities: { ...sheet.abilities, scores },
    hp: { ...sheet.hp, max, current: Math.max(0, Math.min(max, sheet.hp.current + hpGain)) },
    ac: Number(choices.ac || sheet.ac),
    skills: [...new Set([...(sheet.skills ?? []), ...listed(choices.skills)])],
    expertise: [...new Set([...(sheet.expertise ?? []), ...listed(choices.expertise).map((skill) => skill.toLowerCase().replaceAll(' ', '_'))])],
    features: [...features.values()],
    ...(attack && { quickAttack: { ...attack, modifier: attack.modifier + modifierGain(attack.ability),
      bonus: attack.bonus + proficiencyGain + modifierGain(attack.ability) } }),
    ...(spells && { spellcasting: { ...spells, dc: spells.dc + proficiencyGain + modifierGain(spells.ability),
      attack: spells.attack + proficiencyGain + modifierGain(spells.ability),
      spells: [...new Set([...(spells.spells ?? []), ...listed(choices.spells)])],
      cantrips: [...new Set([...(spells.cantrips ?? []), ...listed(choices.cantrips)])],
      slots: choices.slots ?? spells.slots,
    } }),
    campaignAdvancement: [...(sheet.campaignAdvancement ?? []), { level, notes: String(choices.notes ?? '').trim() }],
  }
}

async function rpc(name, args) {
  const { supabase } = await import('../lib/supabase.js')
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw new Error(error.message)
  return data
}

export function saveCampaignCharacter(row, next) {
  const { error } = validateSheet(next)
  if (error) throw new Error(error)
  return rpc('save_campaign_character', { p_id: row.id, p_revision: row.revision, p_sheet: safeRoomSheet(next) })
}

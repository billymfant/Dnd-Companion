// Level-up, hit point, armor class and shared-formula checks for the rules
// engines (no browser, no Supabase, no network).
// Run: node scripts/test-rules-levelup.mjs
import { deriveSheet, applyLevelUp, computeAC, unarmoredAC, effectiveAbilities, levelUpOptions } from '../src/lib/rules.js'
import { abilityModifier, proficiencyBonus, armorClassFor, skillBonus, MAX_LEVEL } from '../src/lib/dnd.js'
import { getArmor } from '../src/data/srd/armor.js'
import { getFeat, FEATS } from '../src/data/srd/feats.js'
import { spellSlotMap, cantripsKnown, spellsKnown, asiLevels } from '../src/data/srd/progression.js'
import { spellsToChoose, levelUpSpellPicks, maxSpellLevel, buildSpellcasting } from '../src/data/srd/spellcasting.js'
import { POINT_BUY_COST, isValidPointBuy, STANDARD_ARRAY } from '../src/data/srd/pointbuy.js'
import { CLASSES } from '../src/data/srd/classes.js'
import { starterHero, validateHero, buildStarterSheet } from '../src/realm/model.js'
import { armorClass, equipItem } from '../src/realm/character.js'

let pass = 0, fail = 0
const ok = (c, m) => { c ? (pass++, console.log('✅ ' + m)) : (fail++, console.log('❌ ' + m)) }
const eq = (a, b, m) => ok(a === b, `${m} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`)
const same = (a, b, m) => eq(JSON.stringify(a), JSON.stringify(b), m)
const throws = (fn, re, m) => {
  try { fn(); ok(false, `${m} (did not throw)`) } catch (e) { ok(re.test(e.message), `${m} (message: ${e.message})`) }
}

const STD = { strength: 15, dexterity: 13, constitution: 14, intelligence: 10, wisdom: 12, charisma: 8 }
const make = (over = {}) => deriveSheet({
  identity: { name: 'Test' }, raceKey: 'dwarf', subraceKey: 'mountain-dwarf', classKey: 'fighter',
  backgroundKey: 'soldier', level: 1, abilities: { method: 'standard', base: { ...STD } },
  classSkills: ['athletics', 'perception'], ...over,
})
const levelTo = (sheet, target, optsFor = () => ({})) => {
  let s = sheet
  while (s.level < target) s = applyLevelUp(s, { hpMode: 'avg', ...optsFor(s.level + 1) })
  return s
}
const equip = (sheet, ...keys) => ({
  ...sheet,
  inventory: keys.map((k) => ({ id: k, name: getArmor(k).name, qty: 1, equipped: true, armor: getArmor(k) })),
})

// Feats that need no extra choice and do not change HP or ability scores.
const SIMPLE_FEATS = ['alert', 'lucky', 'war-caster', 'great-weapon-master', 'sharpshooter', 'magic-initiate', 'mobile'].map(getFeat)

// ---- Bug 1: level-up keeps the AC of equipped armor ---------------------
{
  // Half-orc so no racial DEX: DEX 13 -> +1, unarmored 11.
  let s = make({ raceKey: 'half-orc', subraceKey: undefined })
  eq(s.ac, 11, 'unarmored fighter starts at AC 11')
  s = equip(s, 'chain-mail')
  s.ac = computeAC(s)
  eq(s.ac, 16, 'chain mail gives AC 16')
  const up = applyLevelUp(s, { hpMode: 'avg' })
  eq(up.ac, 16, 'bug 1: chain mail AC 16 survives level-up (was reset to 11)')
  const shielded = applyLevelUp({ ...equip(s, 'chain-mail', 'shield') }, { hpMode: 'avg' })
  eq(shielded.ac, 18, 'bug 1: chain mail + shield AC 18 survives level-up')
}

// ---- Bug 2: level-up keeps the subclass just chosen ---------------------
{
  const l2 = levelTo(make(), 2)
  const l3 = applyLevelUp(l2, { hpMode: 'avg', subclassKey: 'champion' })
  eq(l3.identity.subclass, 'champion', 'bug 2: identity.subclass holds the chosen subclass')
  eq(l3.build.subclassKey, 'champion', 'bug 2: build.subclassKey holds the chosen subclass')
  ok(l3.features.some((f) => f.name === 'Champion'), 'bug 2: subclass feature is recorded')
  const l4 = applyLevelUp(l3, { hpMode: 'avg', asi: { changes: { strength: 2 } } })
  eq(l4.identity.subclass, 'champion', 'bug 2: subclass still present one level later')
  throws(() => applyLevelUp(l2, { hpMode: 'avg', subclassKey: 'not-a-subclass' }), /subclass/i, 'unknown subclass is rejected')
}
{
  // Edited identity fields are live state and must survive; derived ones must refresh.
  const l1 = make()
  const edited = { ...l1, identity: { ...l1.identity, name: 'Renamed', alignment: 'Chaotic Good', avatarUrl: 'https://example.test/a.png' } }
  const l2 = applyLevelUp(edited, { hpMode: 'avg' })
  eq(l2.identity.name, 'Renamed', 'edited name survives level-up')
  eq(l2.identity.alignment, 'Chaotic Good', 'edited alignment survives level-up')
  eq(l2.identity.avatarUrl, 'https://example.test/a.png', 'edited avatar survives level-up')
  eq(l2.identity.class, 'Fighter', 'derived class stays correct')
}

// ---- Bug 3: Constitution increases are retroactive ----------------------
{
  // Human fighter, CON 13 +1 = 14 (+2). d10: 10+2 = 12, then +8 per level.
  const l1 = make({ raceKey: 'human', subraceKey: undefined, abilities: { method: 'standard', base: { ...STD, constitution: 13 } } })
  eq(l1.hp.max, 12, 'fighter CON 14 starts with 12 HP')
  const l3 = levelTo(l1, 3)
  eq(l3.hp.max, 28, 'fighter CON 14 has 28 HP at level 3')
  const l4 = applyLevelUp(l3, { hpMode: 'avg', asi: { changes: { constitution: 2 } } })
  eq(l4.abilities.scores.constitution, 16, 'CON raised 14 -> 16 at level 4')
  eq(l4.hp.max, 40, 'bug 3: CON 14 -> 16 at level 4 gives 40 HP (was 37)')
  eq(l4.hp.current, 40, 'current HP rises by the full retroactive amount when at full health')
  const hurt = applyLevelUp({ ...l3, hp: { ...l3.hp, current: 5 } }, { hpMode: 'avg', asi: { changes: { constitution: 2 } } })
  eq(hurt.hp.current, 17, 'a wounded character gains exactly the max-HP increase (5 + 12)')
}
{
  // Rolled dice are remembered, not re-rolled or averaged.
  const l1 = make({ raceKey: 'human', subraceKey: undefined, abilities: { method: 'standard', base: { ...STD, constitution: 13 } } })
  const l2 = applyLevelUp(l1, { hpMode: 'roll', hpRoll: 10 })
  eq(l2.hp.max, 24, 'rolled 10 on the d10: 12 + 10 + 2')
  const l3 = applyLevelUp(l2, { hpMode: 'roll', hpRoll: 1 })
  eq(l3.hp.max, 27, 'rolled 1 on the d10: 24 + 1 + 2')
  eq(l3.progression[0].hpDie, 10, 'progression stores the die result without CON')
  const l4 = applyLevelUp(l3, { hpMode: 'avg', asi: { changes: { constitution: 2 } } })
  eq(l4.hp.max, 13 + 13 + 4 + 9, 'rolls 10 and 1 are kept when CON rises (13 + 13 + 4 + 9 = 39)')
  throws(() => applyLevelUp(l1, { hpMode: 'roll', hpRoll: 11 }), /d10|roll/i, 'a d10 roll of 11 is rejected')
  throws(() => applyLevelUp(l1, { hpMode: 'roll' }), /roll/i, 'roll mode without a roll is rejected')
}
{
  // Sheets saved before this fix store only hpGain (die + CON at that time).
  const l1 = make({ raceKey: 'human', subraceKey: undefined, abilities: { method: 'standard', base: { ...STD, constitution: 13 } } })
  const legacyBuild = { ...l1.build, level: 3, progression: [
    { level: 2, hpGain: 8, choices: { hpMode: 'avg' } },
    { level: 3, hpGain: 11, choices: { hpMode: 'roll' } }, // rolled 9 + 2
  ] }
  const legacy = deriveSheet(legacyBuild)
  eq(legacy.hp.max, 31, 'legacy progression (hpGain only) derives the same max HP: 12 + 8 + 11')
  const l4 = applyLevelUp(legacy, { hpMode: 'avg', asi: { changes: { constitution: 2 } } })
  eq(l4.hp.max, 13 + 9 + 12 + 9, 'legacy rolled level is recovered and made retroactive (43)')
}
{
  // Hill Dwarf: +1 per level stays correct through level-up.
  const l1 = make({ subraceKey: 'hill-dwarf' })
  eq(l1.hp.max, 14, 'Hill Dwarf fighter level 1 = 10 + 3 + 1')
  eq(levelTo(l1, 3).hp.max, 14 + 2 * (6 + 3 + 1), 'Hill Dwarf fighter level 3 = 34')
}
{
  // A low-CON character still gains at least 1 HP per level.
  const frail = make({ raceKey: 'elf', subraceKey: 'high-elf', classKey: 'wizard', backgroundKey: 'sage', classSkills: ['arcana', 'history'],
    abilities: { method: 'roll', base: { strength: 8, dexterity: 10, constitution: 3, intelligence: 15, wisdom: 10, charisma: 10 } } })
  eq(frail.hp.max, 2, 'wizard CON 3 (-4) starts at 6 - 4 = 2')
  eq(applyLevelUp(frail, { hpMode: 'roll', hpRoll: 1 }).hp.max, 3, 'minimum 1 HP gained per level')
}

// ---- Bug 4: Monk Unarmored Defense and shields --------------------------
{
  const monk = make({ raceKey: 'half-orc', subraceKey: undefined, classKey: 'monk', classSkills: ['acrobatics', 'stealth'],
    abilities: { method: 'standard', base: { strength: 8, dexterity: 15, constitution: 12, intelligence: 10, wisdom: 14, charisma: 13 } } })
  eq(monk.ac, 14, 'monk unarmored AC = 10 + DEX 2 + WIS 2')
  eq(computeAC(equip(monk, 'shield')), 14, 'bug 4: monk with a shield loses WIS: 10 + 2 + 2 shield (was 16)')
  eq(computeAC(equip(monk, 'leather')), 13, 'monk in leather uses the armor: 11 + 2')
  eq(unarmoredAC('monk', monk.abilities.scores, { hasShield: true }), 12, 'unarmoredAC(monk, shield) excludes WIS')
  const barb = make({ raceKey: 'half-orc', subraceKey: undefined, classKey: 'barbarian', classSkills: ['athletics', 'survival'] })
  // half-orc: CON 14 + 1 = 15 (+2), DEX 13 (+1)
  eq(barb.ac, 13, 'barbarian unarmored AC = 10 + DEX 1 + CON 2')
  eq(computeAC(equip(barb, 'shield')), 15, 'barbarian keeps Unarmored Defense with a shield')
  // The 2024/story model agrees with the 2014 engine on the same numbers.
  const scores = monk.abilities.scores
  eq(armorClassFor({ classKey: 'monk', scores, body: null, shield: true }), 14, 'shared formula agrees: monk + shield = 10 + 2 + 2')
}

// ---- Bug 5: level cap ---------------------------------------------------
{
  eq(MAX_LEVEL, 20, 'MAX_LEVEL is 20')
  const l20 = levelTo(make(), 20, (lvl) => ({
    ...(lvl === 3 ? { subclassKey: 'champion' } : {}),
    ...(asiLevels('fighter').includes(lvl) ? { feat: SIMPLE_FEATS[asiLevels('fighter').indexOf(lvl)] } : {}),
  }))
  eq(l20.level, 20, 'a fighter can reach level 20')
  eq(l20.hp.hitDice.total, 20, 'level 20 has 20 hit dice')
  eq(proficiencyBonus(20), 6, 'proficiency bonus is +6 at level 20')
  throws(() => applyLevelUp(l20, { hpMode: 'avg' }), /20/, 'bug 5: level 21 is rejected')
  eq(levelUpOptions(l20).canLevelUp, false, 'levelUpOptions reports the cap')
  eq(deriveSheet({ ...l20.build, level: 25 }).level, 20, 'deriveSheet clamps a level above 20')
  eq(deriveSheet({ ...make().build, level: 0 }).level, 1, 'deriveSheet clamps a level below 1')
}

// ---- Bug 6: spells gained on level-up -----------------------------------
{
  const sorc = make({ raceKey: 'tiefling', subraceKey: undefined, classKey: 'sorcerer', subclassKey: 'wild-magic', backgroundKey: 'noble',
    classSkills: ['arcana', 'persuasion'], abilities: { method: 'standard', base: { strength: 8, dexterity: 14, constitution: 13, intelligence: 10, wisdom: 12, charisma: 15 } },
    spellSelections: { cantrips: ['Fire Bolt', 'Light', 'Prestidigitation', 'Mage Hand'], spells: ['Magic Missile', 'Shield'] } })
  const plan = levelUpOptions(sorc).spells
  eq(plan.spells, 1, 'sorcerer 1 -> 2 learns 1 spell')
  eq(plan.cantrips, 0, 'sorcerer 1 -> 2 learns no cantrip')
  eq(plan.maxSpellLevel, 1, 'sorcerer level 2 can only learn 1st-level spells')
  const l2 = applyLevelUp(sorc, { hpMode: 'avg', addedSpells: ['Sleep'] })
  same(l2.spellcasting.known, ['Magic Missile', 'Shield', 'Sleep'], 'bug 6: the new spell is added to spells known')
  throws(() => applyLevelUp(sorc, { hpMode: 'avg', addedSpells: ['Sleep', 'Charm Person'] }), /spell/i, 'more spells than the class learns is rejected')
  throws(() => applyLevelUp(sorc, { hpMode: 'avg', addedCantrips: ['Ray of Frost'] }), /cantrip/i, 'a cantrip at a non-cantrip level is rejected')
  const l3 = applyLevelUp(l2, { hpMode: 'avg', addedSpells: ['Scorching Ray'] })
  eq(levelUpOptions(l2).spells.maxSpellLevel, 2, 'sorcerer level 3 can learn 2nd-level spells')
  eq(l3.spellcasting.known.length, 4, 'sorcerer knows 4 spells at level 3')
  const l4plan = levelUpOptions(l3).spells
  eq(l4plan.cantrips, 1, 'sorcerer gains a cantrip at level 4')
  const l4 = applyLevelUp(l3, { hpMode: 'avg', feat: getFeat('alert'), addedSpells: ['Web'], addedCantrips: ['Ray of Frost'] })
  eq(l4.spellcasting.cantrips.length, 5, 'sorcerer knows 5 cantrips at level 4')
}
{
  const wiz = make({ raceKey: 'human', subraceKey: undefined, classKey: 'wizard', backgroundKey: 'sage', classSkills: ['investigation', 'medicine'],
    abilities: { method: 'standard', base: { strength: 8, dexterity: 14, constitution: 13, intelligence: 15, wisdom: 12, charisma: 10 } },
    spellSelections: { cantrips: ['Fire Bolt', 'Light', 'Mage Hand'], spells: ['Magic Missile', 'Shield', 'Sleep', 'Mage Armor', 'Detect Magic', 'Burning Hands'] } })
  eq(levelUpOptions(wiz).spells.spells, 2, 'wizard adds 2 spells to the spellbook each level')
  const l2 = applyLevelUp(wiz, { hpMode: 'avg', subclassKey: 'evocation', addedSpells: ['Thunderwave', 'Identify'] })
  eq(l2.spellcasting.known.length, 8, 'wizard spellbook holds 8 spells at level 2')
  eq(l2.spellcasting.prepareLimit, 5, 'wizard level 2 INT 16 prepares 3 + 2 = 5 spells')
}
{
  const ranger = make({ raceKey: 'elf', subraceKey: 'wood-elf', classKey: 'ranger', backgroundKey: 'outlander', classSkills: ['stealth', 'perception', 'nature'] })
  eq(ranger.spellcasting, null, 'ranger does not cast at level 1')
  const plan = levelUpOptions(ranger).spells
  eq(plan.spells, 2, 'ranger learns 2 spells at level 2')
  eq(plan.cantrips, 0, 'ranger never learns cantrips (2014)')
  const l2 = applyLevelUp(ranger, { hpMode: 'avg', addedSpells: ["Hunter's Mark", 'Cure Wounds'] })
  eq(l2.spellcasting.known.length, 2, 'ranger knows 2 spells at level 2')
  eq(l2.spellcasting.slots['1'].total, 2, 'ranger has 2 first-level slots at level 2')
}
{
  const lock = make({ raceKey: 'tiefling', subraceKey: undefined, classKey: 'warlock', subclassKey: 'fiend', backgroundKey: 'charlatan', classSkills: ['arcana', 'deception'],
    spellSelections: { cantrips: ['Eldritch Blast', 'Mage Hand'], spells: ['Hex', 'Armor of Agathys'] } })
  same(spellSlotMap('pact', 5), { 3: 2 }, 'warlock level 5: two 3rd-level pact slots')
  eq(maxSpellLevel('warlock', 5), 3, 'warlock level 5 learns up to 3rd-level spells')
  eq(maxSpellLevel('warlock', 20), 5, 'pact magic never exceeds 5th level')
  eq(levelUpOptions(lock).spells.spells, 1, 'warlock learns 1 spell at level 2')
  const fighter = make()
  eq(levelUpOptions(fighter).spells, null, 'a fighter has no spell step')
  throws(() => applyLevelUp(fighter, { hpMode: 'avg', addedSpells: ['Fireball'] }), /spell/i, 'a fighter cannot add spells')
}
{
  // Prepared casters: the number they may prepare follows the new level + ability.
  const cleric = make({ raceKey: 'human', subraceKey: undefined, classKey: 'cleric', subclassKey: 'life', backgroundKey: 'acolyte', classSkills: ['medicine', 'history'],
    abilities: { method: 'standard', base: { strength: 13, dexterity: 10, constitution: 14, intelligence: 8, wisdom: 15, charisma: 12 } },
    spellSelections: { cantrips: ['Guidance', 'Light', 'Sacred Flame'], spells: ['Bless', 'Cure Wounds', 'Healing Word', 'Shield of Faith'] } })
  eq(cleric.spellcasting.prepareLimit, 4, 'cleric level 1 WIS 16 prepares 3 + 1 = 4')
  const plan = levelUpOptions(cleric).spells
  eq(plan.spells, 1, 'cleric may prepare 1 more spell at level 2')
  eq(plan.optional, true, 'prepared-caster picks are optional')
  eq(applyLevelUp(cleric, { hpMode: 'avg' }).spellcasting.prepared.length, 4, 'cleric can level without preparing more')
}
{
  // Spent slots and spent hit dice are live state.
  const wiz = make({ raceKey: 'human', subraceKey: undefined, classKey: 'wizard', backgroundKey: 'sage', classSkills: ['investigation', 'medicine'],
    spellSelections: { cantrips: ['Fire Bolt', 'Light', 'Mage Hand'], spells: ['Magic Missile', 'Shield', 'Sleep', 'Mage Armor', 'Detect Magic', 'Burning Hands'] } })
  const spent = { ...wiz, hp: { ...wiz.hp, hitDice: { ...wiz.hp.hitDice, spent: 1 } }, spellcasting: { ...wiz.spellcasting, slots: { 1: { total: 2, used: 2 } } } }
  const l2 = applyLevelUp(spent, { hpMode: 'avg', subclassKey: 'evocation' })
  eq(l2.spellcasting.slots['1'].used, 2, 'spent spell slots stay spent through level-up')
  eq(l2.hp.hitDice.spent, 1, 'spent hit dice stay spent through level-up')
  eq(l2.hp.hitDice.total, 2, 'hit dice total follows level')
}

// ---- Bug 7a: Tough ------------------------------------------------------
{
  const l3 = levelTo(make({ raceKey: 'human', subraceKey: undefined, abilities: { method: 'standard', base: { ...STD, constitution: 13 } } }), 3)
  eq(l3.hp.max, 28, 'baseline 28 HP at level 3')
  const l4 = applyLevelUp(l3, { hpMode: 'avg', feat: getFeat('tough') })
  eq(l4.hp.max, 36 + 8, 'bug 7: Tough adds 2 HP per level (36 + 8 = 44 at level 4)')
  eq(applyLevelUp(l4, { hpMode: 'avg' }).hp.max, 44 + 8 + 2, 'Tough keeps adding 2 HP at each later level')
  ok(l4.features.some((f) => f.name === 'Tough'), 'the feat is listed as a feature')
}
// ---- Feats with a flat ability increase --------------------------------
{
  const l3 = levelTo(make({ raceKey: 'human', subraceKey: undefined }), 3)
  const res = applyLevelUp(l3, { hpMode: 'avg', feat: { ...getFeat('resilient'), ability: 'wisdom' } })
  eq(res.abilities.scores.wisdom, 14, 'Resilient (Wisdom) adds +1 WIS: 13 -> 14')
  ok(res.proficiencies.saves.includes('wisdom'), 'Resilient (Wisdom) grants WIS save proficiency')
  throws(() => applyLevelUp(l3, { hpMode: 'avg', feat: getFeat('resilient') }), /abilit/i, 'Resilient without an ability is rejected')
  throws(() => applyLevelUp(l3, { hpMode: 'avg', feat: { ...getFeat('observant'), ability: 'strength' } }), /abilit/i, 'Observant only allows INT or WIS')
  const mobile = applyLevelUp(l3, { hpMode: 'avg', feat: getFeat('mobile') })
  eq(mobile.speed, 40, 'Mobile adds 10 ft of speed')
}

// ---- Bug 7b: ability scores cannot silently pass 20 ---------------------
{
  // Mountain dwarf STR 15 + 2 = 17.
  const l3 = levelTo(make(), 3)
  const l4 = applyLevelUp(l3, { hpMode: 'avg', asi: { changes: { strength: 2 } } })
  eq(l4.abilities.scores.strength, 19, 'STR 17 + 2 = 19')
  const l5 = levelTo(l4, 5)
  throws(() => applyLevelUp(l5, { hpMode: 'avg', asi: { changes: { strength: 2 } } }), /20/, 'bug 7: +2 to STR 19 is rejected instead of silently losing a point')
  const l6 = applyLevelUp(l5, { hpMode: 'avg', asi: { changes: { strength: 1, constitution: 1 } } })
  eq(l6.abilities.scores.strength, 20, 'STR 19 + 1 = 20')
  eq(levelUpOptions(l6).abilityRoom.strength, 0, 'levelUpOptions reports no room left in STR')
  eq(levelUpOptions(l6).abilityRoom.dexterity, 7, 'levelUpOptions reports room left in DEX (13 -> 20)')
  throws(() => applyLevelUp(l3, { hpMode: 'avg', asi: { changes: { strength: 3 } } }), /two points|\+2|\+1/i, 'an ASI must total exactly 2 points')
  throws(() => applyLevelUp(l3, { hpMode: 'avg', asi: { changes: { strength: 2 } }, feat: getFeat('alert') }), /either|both/i, 'ASI and feat together are rejected')
  const withAlert = levelTo(applyLevelUp(l3, { hpMode: 'avg', feat: getFeat('alert') }), 5)
  throws(() => applyLevelUp(withAlert, { hpMode: 'avg', feat: getFeat('alert') }), /already/i, 'the same feat cannot be taken twice')
  ok(!levelUpOptions(withAlert).feats.some((f) => f.key === 'alert'), 'levelUpOptions hides feats already taken')
  ok(FEATS.length === levelUpOptions(l3).feats.length, 'levelUpOptions offers every feat to a character with none')
  throws(() => applyLevelUp(make(), { hpMode: 'avg', asi: { changes: { strength: 2 } } }), /level/i, 'an ASI at a non-ASI level is rejected')
  eq(levelUpOptions(l3).asi, true, 'fighter level 4 is an ASI level')
  eq(levelUpOptions(make()).asi, false, 'fighter level 2 is not an ASI level')
}

// ---- Live state survives level-up --------------------------------------
{
  const l1 = make()
  const live = { ...l1,
    proficiencies: { ...l1.proficiencies, skills: { ...l1.proficiencies.skills, stealth: 'prof', athletics: 'expertise' } },
    currency: { cp: 1, sp: 2, ep: 3, gp: 4, pp: 5 },
    combatState: { conditions: ['poisoned'], exhaustion: 1, deathSaves: { successes: 0, failures: 0 } },
    meta: { createdAt: '2020-01-01T00:00:00.000Z', schemaVersion: 1 },
    notes: 'keep me' }
  const l2 = applyLevelUp(live, { hpMode: 'avg' })
  eq(l2.proficiencies.skills.stealth, 'prof', 'a skill toggled on the sheet survives level-up')
  eq(l2.proficiencies.skills.athletics, 'expertise', 'expertise set on the sheet survives level-up')
  eq(l2.currency.gp, 4, 'currency survives level-up')
  eq(l2.combatState.exhaustion, 1, 'combat state survives level-up')
  eq(l2.meta.createdAt, '2020-01-01T00:00:00.000Z', 'creation date survives level-up')
  eq(l2.notes, 'keep me', 'unknown sheet fields survive level-up')
  eq(live.level, 1, 'applyLevelUp does not mutate its input')
}

// ---- One AC formula for both engines ------------------------------------
{
  const CASES = [
    ['none', null, false], ['none', null, true],
    ['leather', { base: 11, dexCap: null }, false], ['scale-mail', { base: 14, dexCap: 2 }, true],
    ['chain-mail', { base: 16, dexCap: 0 }, false], ['chain-mail', { base: 16, dexCap: 0 }, true],
  ]
  const scoreSets = [
    { strength: 10, dexterity: 18, constitution: 14, intelligence: 10, wisdom: 16, charisma: 10 },
    { strength: 10, dexterity: 8, constitution: 9, intelligence: 10, wisdom: 7, charisma: 10 },
  ]
  let agree = true
  for (const klass of CLASSES) for (const scores of scoreSets) for (const [key, body, shield] of CASES) {
    const shared = armorClassFor({ classKey: klass.key, scores, body, shield })
    const sheet2014 = { identity: { classKey: klass.key }, abilities: { scores },
      inventory: [...(body ? [{ id: 'b', equipped: true, armor: getArmor(key) }] : []), ...(shield ? [{ id: 's', equipped: true, armor: getArmor('shield') }] : [])] }
    const sheet2024 = { identity: { classKey: klass.key }, abilities: { scores },
      inventory: [...(body ? [{ id: key, equipped: true }] : []), ...(shield ? [{ id: 'shield', equipped: true }] : [])] }
    if (computeAC(sheet2014) !== shared || armorClass(sheet2024) !== shared) {
      agree = false
      console.log(`   mismatch ${klass.key} ${key} shield=${shield}: 2014=${computeAC(sheet2014)} 2024=${armorClass(sheet2024)} shared=${shared}`)
    }
  }
  ok(agree, 'computeAC (2014) and armorClass (2024) agree with the shared formula for every class, armor type and shield')
  const s = scoreSets[0] // DEX +4, CON +2, WIS +3
  eq(armorClassFor({ classKey: 'fighter', scores: s, body: null, shield: false }), 14, 'unarmored = 10 + DEX')
  eq(armorClassFor({ classKey: 'fighter', scores: s, body: { base: 11, dexCap: null }, shield: false }), 15, 'light armor adds full DEX')
  eq(armorClassFor({ classKey: 'fighter', scores: s, body: { base: 14, dexCap: 2 }, shield: true }), 18, 'medium armor caps DEX at +2, shield +2')
  eq(armorClassFor({ classKey: 'fighter', scores: s, body: { base: 18, dexCap: 0 }, shield: false }), 18, 'heavy armor ignores DEX')
  eq(armorClassFor({ classKey: 'fighter', scores: scoreSets[1], body: { base: 14, dexCap: 2 }, shield: false }), 13, 'a negative DEX modifier still applies to medium armor')
  eq(armorClassFor({ classKey: 'fighter', scores: scoreSets[1], body: { base: 16, dexCap: 0 }, shield: false }), 16, 'a negative DEX modifier does not apply to heavy armor')
  eq(armorClassFor({ classKey: 'barbarian', scores: s, body: null, shield: true }), 18, 'barbarian: 10 + DEX + CON + shield')
  eq(armorClassFor({ classKey: 'monk', scores: s, body: null, shield: false }), 17, 'monk: 10 + DEX + WIS')
  eq(armorClassFor({ classKey: 'monk', scores: s, body: null, shield: true }), 16, 'monk with shield: 10 + DEX + 2')
  eq(armorClassFor({ classKey: 'sorcerer', subclassKey: 'draconic', scores: s, body: null, shield: false }), 17, 'Draconic Resilience: 13 + DEX unarmored')
  eq(armorClassFor({ classKey: 'sorcerer', subclassKey: 'draconic', scores: s, body: { base: 11, dexCap: null }, shield: false }), 15, 'Draconic Resilience does not apply in armor')
  // 2024 model behaviour unchanged.
  const hero = starterHero('monk', 'Li')
  const sheet = buildStarterSheet(hero, '5e-2024')
  eq(sheet.ac, 10 + abilityModifier(sheet.abilities.scores.dexterity) + abilityModifier(sheet.abilities.scores.wisdom), '2024 monk starter AC = 10 + DEX + WIS')
  const withShield = { ...sheet, inventory: [...sheet.inventory, { id: 'shield', name: 'Shield' }] }
  eq(equipItem(withShield, 'shield', true).ac, 10 + abilityModifier(sheet.abilities.scores.dexterity) + 2, '2024 monk with a shield loses WIS')
}

// ---- Draconic sorcerer (SRD subclass) -----------------------------------
{
  const base = { raceKey: 'half-orc', subraceKey: undefined, classKey: 'sorcerer', backgroundKey: 'noble', classSkills: ['arcana', 'persuasion'],
    abilities: { method: 'standard', base: { strength: 8, dexterity: 14, constitution: 12, intelligence: 10, wisdom: 12, charisma: 15 } },
    spellSelections: { cantrips: ['Fire Bolt', 'Light', 'Prestidigitation', 'Mage Hand'], spells: ['Magic Missile', 'Shield'] } }
  const wild = make({ ...base, subclassKey: 'wild-magic' })
  const drac = make({ ...base, subclassKey: 'draconic' })
  // half-orc CON 12 + 1 = 13 (+1); DEX 14 (+2)
  eq(wild.hp.max, 7, 'wild sorcerer level 1 = 6 + 1')
  eq(drac.hp.max, 8, 'Draconic Resilience: +1 HP per sorcerer level')
  eq(wild.ac, 12, 'wild sorcerer AC = 10 + DEX')
  eq(drac.ac, 15, 'Draconic Resilience: AC = 13 + DEX')
  const drac2 = applyLevelUp(drac, { hpMode: 'avg', addedSpells: ['Sleep'] })
  eq(drac2.hp.max, 8 + 4 + 1 + 1, 'draconic sorcerer level 2 = 8 + (4 + 1 CON + 1)')
  eq(drac2.ac, 15, 'draconic AC survives level-up')
}

// ---- Barbarian capstone -------------------------------------------------
{
  const barb = levelTo(make({ raceKey: 'half-orc', subraceKey: undefined, classKey: 'barbarian', classSkills: ['athletics', 'survival'] }), 20, (lvl) => ({
    ...(lvl === 3 ? { subclassKey: 'berserker' } : {}),
    ...(lvl === 4 ? { asi: { changes: { strength: 2 } } } : {}),
    ...(lvl === 8 ? { asi: { changes: { strength: 1, constitution: 1 } } } : {}),
    ...([12, 16, 19].includes(lvl) ? { feat: SIMPLE_FEATS[[12, 16, 19].indexOf(lvl)] } : {}),
  }))
  // half-orc STR 15 + 2 = 17, +3 from ASIs = 20; CON 14 + 1 + 1 = 16.
  eq(barb.abilities.scores.strength, 24, 'Primal Champion: STR 20 + 4 = 24 at barbarian 20')
  eq(barb.abilities.scores.constitution, 20, 'Primal Champion: CON 16 + 4 = 20')
  eq(barb.hp.max, 12 + 19 * 7 + 20 * 5, 'Primal Champion CON is retroactive: 12 + 19x7 + 20x5 = 245')
}

// ---- Shared tables: point buy, modifiers, proficiency -------------------
{
  same([1, 3, 8, 9, 10, 11, 15, 20, 30].map(abilityModifier), [-5, -4, -1, -1, 0, 0, 2, 5, 10], 'ability modifiers')
  same([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(proficiencyBonus), [2, 2, 3, 3, 4, 4, 5, 5, 6, 6], 'proficiency bonus by level')
  same(POINT_BUY_COST, { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 }, 'point-buy cost table')
  ok(!isValidPointBuy({ a: 8.5, b: 8, c: 8, d: 8, e: 8, f: 8 }), 'a fractional score is not a valid point buy')
  ok(!isValidPointBuy({ a: '15', b: 8, c: 8, d: 8, e: 8, f: 8 }), 'a non-numeric score is not a valid point buy')
  // The 2024 builder accepts exactly what the shared table accepts.
  const hero = { ...starterHero('fighter', 'Mira'), abilityMethod: 'pointbuy' }
  const spreads = [
    [15, 15, 15, 8, 8, 8], [15, 14, 13, 12, 10, 8], [13, 13, 13, 12, 12, 12], [15, 15, 15, 9, 8, 8],
    [16, 8, 8, 8, 8, 8], [7, 15, 15, 15, 8, 8], [8, 8, 8, 8, 8, 8], [14, 14, 14, 10, 10, 9], [8.5, 8, 8, 8, 8, 8],
  ]
  const keys = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']
  let agree = true
  for (const spread of spreads) {
    const abilities = Object.fromEntries(keys.map((k, i) => [k, spread[i]]))
    if ((validateHero({ ...hero, abilities }, '5e-2024') === '') !== isValidPointBuy(abilities)) agree = false
  }
  ok(agree, 'model.js point buy and pointbuy.js accept and reject the same spreads')
  same([...STANDARD_ARRAY].sort((a, b) => a - b), [8, 10, 12, 13, 14, 15], 'standard array')
  same(Object.values(starterHero('wizard').abilities).sort((a, b) => a - b), [8, 10, 12, 13, 14, 15], 'starter hero uses the standard array')
}

// ---- Skills: proficiency, expertise, Jack of All Trades -----------------
{
  eq(skillBonus(14, 1, null), 2, 'untrained skill = ability modifier')
  eq(skillBonus(14, 1, 'prof'), 4, 'proficient skill adds the proficiency bonus')
  eq(skillBonus(14, 1, true), 4, 'legacy boolean proficiency is honoured')
  eq(skillBonus(14, 5, 'expertise'), 8, 'expertise doubles the proficiency bonus (+2 +6)')
  eq(skillBonus(14, 2, null, { jackOfAllTrades: true }), 3, 'Jack of All Trades adds half proficiency, rounded down')
  eq(skillBonus(14, 9, null, { jackOfAllTrades: true }), 4, 'Jack of All Trades at +4 proficiency adds 2')
  eq(skillBonus(14, 9, 'prof', { jackOfAllTrades: true }), 6, 'Jack of All Trades does not stack with proficiency')
}

// ---- Spellcasting numbers ----------------------------------------------
{
  const sc = buildSpellcasting('wizard', 5, 18, { cantrips: [], spells: [] })
  eq(sc.dc, 15, 'spell save DC = 8 + 3 + 4')
  eq(sc.attack, 7, 'spell attack = 3 + 4')
  same(Object.entries(sc.slots).map(([l, v]) => [Number(l), v.total]), [[1, 4], [2, 3], [3, 2]], 'full caster level 5 slots 4/3/2')
  same(spellSlotMap('half', 5), { 1: 4, 2: 2 }, 'half caster level 5 slots 4/2')
  same(spellSlotMap('half', 1), {}, 'half caster has no slots at level 1')
  same(spellSlotMap('full', 20), { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1 }, 'full caster level 20 slots')
  same(spellSlotMap('pact', 11), { 5: 3 }, 'warlock level 11: three 5th-level slots')
  same(spellSlotMap('pact', 17), { 5: 4 }, 'warlock level 17: four 5th-level slots')
  eq(maxSpellLevel('wizard', 17), 9, 'wizard reaches 9th-level spells at 17')
  eq(maxSpellLevel('paladin', 1), 0, 'paladin has no spells at level 1')
  eq(maxSpellLevel('paladin', 17), 5, 'paladin tops out at 5th-level spells')
  eq(spellsToChoose('paladin', 5, 16), 5, 'paladin prepares CHA mod + half level (3 + 2)')
  eq(spellsToChoose('cleric', 1, 8), 1, 'a prepared caster always prepares at least 1')
  eq(spellsKnown('bard', 10), 14, 'bard knows 14 spells at level 10')
  eq(cantripsKnown('sorcerer', 10), 6, 'sorcerer knows 6 cantrips at level 10')
  same(levelUpSpellPicks('bard', 9, 10, 18, { cantrips: ['a', 'b', 'c'], spells: Array(12).fill('x') }),
    { cantrips: 1, spells: 2, maxSpellLevel: 5, prepType: 'known', optional: false }, 'bard 9 -> 10 gains 1 cantrip and 2 spells (Magical Secrets)')
  eq(levelUpSpellPicks('fighter', 1, 2, 10, null), null, 'non-casters get no spell picks')
}

// ---- Saving throws granted by class features ---------------------------
{
  const at = (classKey, level, classSkills) => deriveSheet({ ...make({ raceKey: 'human', subraceKey: undefined, classKey, classSkills }).build, level }).proficiencies.saves
  same(at('rogue', 14, ['stealth', 'acrobatics', 'deception', 'insight']), ['dexterity', 'intelligence'], 'rogue 14 saves: DEX, INT')
  same(at('rogue', 15, ['stealth', 'acrobatics', 'deception', 'insight']), ['dexterity', 'intelligence', 'wisdom'], 'rogue 15 Slippery Mind adds WIS')
  eq(at('monk', 13, ['acrobatics', 'stealth']).length, 2, 'monk 13 has two save proficiencies')
  eq(at('monk', 14, ['acrobatics', 'stealth']).length, 6, 'monk 14 Diamond Soul: proficient in all saves')
}

// ---- A build above level 1 with no HP history uses the average ----------
{
  const l5 = deriveSheet({ ...make({ raceKey: 'human', subraceKey: undefined, abilities: { method: 'standard', base: { ...STD, constitution: 13 } } }).build, level: 5 })
  eq(l5.hp.max, 12 + 4 * 8, 'level 5 fighter without progression = 12 + 4 x (6 + 2) = 44')
  eq(l5.hp.hitDice.total, 5, 'and has 5 hit dice')
}

// ---- 2024 starter model -------------------------------------------------
{
  const dwarf = buildStarterSheet({ ...starterHero('fighter', 'Dain'), species: 'Dwarf' }, '5e-2024')
  // Soldier: STR 15 + 2, CON 13 + 1 = 14 (+2). d10 + 2 + 1 (Dwarven Toughness).
  eq(dwarf.hp.max, 13, '2024 dwarf fighter: 10 + 2 + 1')
  eq(dwarf.abilities.scores.strength, 17, '2024 background +2 applied')
  eq(dwarf.abilities.scores.constitution, 14, '2024 background +1 applied')
  const wiz = buildStarterSheet({ ...starterHero('wizard', 'Mira'), background: 'Sage', boost2: 'intelligence', boost1: 'constitution' }, '5e-2024')
  eq(wiz.spellcasting.dc, 13, '2024 wizard INT 17: DC 8 + 2 + 3')
  eq(wiz.spellcasting.attack, 5, '2024 wizard INT 17: attack +5')
  eq(wiz.spellcasting.slots[1].total, 2, '2024 wizard has two level-1 slots')
  eq(buildStarterSheet(starterHero('warlock', 'Vex'), '5e-2024').spellcasting.slots[1].total, 1, '2024 warlock has one pact slot')
  ok(validateHero({ ...starterHero('fighter', 'A'), boost2: 'charisma' }, '5e-2024') !== '', 'a background cannot boost an ability it does not list')
  const greedy = buildStarterSheet({ ...starterHero('fighter', 'A'), classSkills: ['acrobatics', 'history', 'insight', 'perception'] }, '5e-2024')
  eq(greedy.skills.length, 4, '2024 fighter keeps only 2 class skills on top of 2 background skills')
}

// ---- effectiveAbilities stays a pure cap-at-20 sum ----------------------
{
  const ab = effectiveAbilities({ strength: 19 }, 'dwarf', 'mountain-dwarf')
  eq(ab.strength, 20, 'effectiveAbilities still caps at 20')
  eq(ab.charisma, 10, 'missing base scores default to 10')
}

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)

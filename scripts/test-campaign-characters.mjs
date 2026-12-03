import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makePremade, premades } from '../src/data/companion-premades.js'
import { advanceCampaignSheet, campaignSheetFromHero, applyCampaignSheets } from '../src/dm/campaign-characters.js'
import { partyMemberFromSheet, updatePartyState } from '../src/dm/party.js'
import { startCombat } from '../src/dm/combat.js'

const original = () => makePremade(premades.find(({ id }) => id === 'fighter-1'))

test('a campaign copy takes session vitals and can update the matching combat row by ID', () => {
  const sheet = original()
  const first = partyMemberFromSheet({ sheet })
  const other = partyMemberFromSheet({ sheet })
  const party = [first, other]
  const shared = campaignSheetFromHero({ ...first, hp: 3 })
  assert.equal(shared.hp.current, 3)
  assert.notEqual(sheet.hp.current, 3)
  const state = updatePartyState({ party, combat: startCombat({ party }) }, {
    campaignSheets: [{ hero_id: first.id, sheet: shared }],
  })
  assert.equal(state.party[0].hp, 3)
  assert.equal(state.combat.combatants[0].hp, 3)
  assert.equal(state.combat.combatants[1].hp, sheet.hp.current)
  assert.equal(applyCampaignSheets(state.party, [])[0], state.party[0])
})

test('campaign advancement keeps identity and existing choices and caps a sheet at level 20', () => {
  const sheet = original()
  const advanced = advanceCampaignSheet(sheet, { hpRoll: 6, features: 'Action Surge|Take an extra action.', skills: 'History' })
  assert.equal(advanced.level, 2)
  assert.equal(advanced.premadeId, sheet.premadeId)
  assert.equal(advanced.hp.max, sheet.hp.max + 6 + Math.floor((sheet.abilities.scores.constitution - 10) / 2))
  assert.ok(advanced.skills.includes('History'))
  assert.ok(advanced.features.some(({ name }) => name === 'Action Surge'))
  assert.equal(sheet.level, 1)
  assert.throws(() => advanceCampaignSheet({ ...sheet, level: 20 }, {}), /level 20/i)
})

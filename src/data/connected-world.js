import { localCampaigns } from './local-campaigns.js'

export const worldStart = 'delian-tomb'

// Every built-in adventure is a place on the painted world map (src/assets/world/realm.webp).
// `spot` is the place on the painting in its own units (1200 x 805); `label` is the side of the
// marker its name sits on. Without a `lead`, the card shows the adventure's overview.
const places = {
  'delian-tomb': { place: 'Mabbet Farm', spot: [368, 283], imageScene: 'home',
    lead: 'A storm sends the caravan to Mabbet Farm, where Peter’s disappearance gives the party its first quest.' },
  'dues-for-the-dead': { place: 'Valhingen Cemetery, Phlan', spot: [1015, 285], imageScene: 'briefing',
    lead: 'The clergy of Kelemvor need someone to investigate disturbances beneath the cemetery.' },
  'the-scroll-thief': { place: 'Scholar’s Square, Phlan', spot: [868, 288], label: 'left', imageScene: 'cracked-crown',
    lead: 'Knight Aleyd Burral asks the party to meet at the Cracked Crown about a string of stolen books.' },
  'tyranny-in-phlan': { place: 'Valjevo Castle, Phlan', spot: [922, 248], label: 'above' },
  'death-house': { place: 'Village of Barovia', spot: [1045, 178], label: 'right' },
  'temple-of-the-dragonknights': { place: 'Northcrest', spot: [790, 105] },
  'barber-of-silverymoon': { place: 'Silverymoon', spot: [690, 195] },
  'winters-crest': { place: 'The High Inn', spot: [420, 92] },
  'winters-splendor': { place: 'Waterdeep', spot: [262, 405] },
  'forest-of-forgotten-dragons': { place: 'Edgewood', spot: [490, 360] },
  'the-hangover': { place: 'Palisade', spot: [665, 470] },
  'hoard-dragon-queen-encounters': { place: 'Greenest', spot: [510, 545] },
  'tournament-of-tokens': { place: 'Brightbank', spot: [350, 610] },
  'talisman-of-the-dark-sorrow': { place: 'Easting, on the Trader’s Road', spot: [650, 610] },
  'crypts-of-kelemvor': { place: 'Ebon Downs', spot: [805, 548] },
  'frog-idol': { place: 'The Black Mire', spot: [1000, 620] },
  'clam-island': { place: 'Silverpearl, Clam Island', spot: [160, 615] },
  'gribbits-detective-agency': { place: 'Beggar King’s City', spot: [630, 735], label: 'above' },
}

export const worldStops = localCampaigns.filter(({ id }) => places[id]).map((campaign) => ({
  id: campaign.id, campaign, label: 'below', imageScene: campaign.scenes[0].id, lead: campaign.overview, ...places[campaign.id],
})).sort((a, b) => (b.id === worldStart) - (a.id === worldStart) ||
  a.campaign.level_min - b.campaign.level_min || a.campaign.level_max - b.campaign.level_max)

const isStop = (campaignId) => worldStops.some(({ id }) => id === campaignId)

export function worldHistory(run) {
  return Array.isArray(run?.worldHistory) ? run.worldHistory.filter((entry) => isStop(entry?.campaignId)) : []
}

export function isWorldRun(run) {
  return isStop(run?.campaignId)
}

// The party may travel to any adventure it has not played yet.
export function worldDestinations(run) {
  if (!isWorldRun(run)) return []
  const completed = new Set(worldHistory(run).map(({ campaignId }) => campaignId))
  return worldStops.filter(({ id }) => id !== run.campaignId && !completed.has(id))
}

// Whether every hero is inside the adventure's recommended levels.
export function fitsParty({ campaign }, party) {
  return Array.isArray(party) && party.length > 0 &&
    party.every(({ level }) => level >= campaign.level_min && level <= campaign.level_max)
}

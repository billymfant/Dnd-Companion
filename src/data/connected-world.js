import { findLocalCampaign } from './local-campaigns.js'

export const worldStart = 'delian-tomb'

export const worldStops = [
  { place: 'Mabbet Farm', imageScene: 'home', id: worldStart, lead: 'A storm sends the caravan to Mabbet Farm, where Peter’s disappearance gives the party its first quest.' },
  { place: 'Valhingen Cemetery, Phlan', imageScene: 'briefing', id: 'dues-for-the-dead', lead: 'The clergy of Kelemvor need someone to investigate disturbances beneath the cemetery.' },
  { place: 'Scholar’s Square, Phlan', imageScene: 'cracked-crown', id: 'the-scroll-thief', lead: 'Knight Aleyd Burral asks the party to meet at the Cracked Crown about a string of stolen books.' },
].map((stop) => ({ ...stop, campaign: findLocalCampaign(stop.id) }))

export function worldHistory(run) {
  return Array.isArray(run?.worldHistory) ? run.worldHistory.filter((entry) =>
    worldStops.some(({ id }) => id === entry?.campaignId)) : []
}

export function isWorldRun(run) {
  return run?.campaignId === worldStart || (worldStops.some(({ id }) => id === run?.campaignId) &&
    worldHistory(run).some(({ campaignId }) => campaignId === worldStart))
}

export function worldDestinations(run) {
  if (!isWorldRun(run)) return []
  const completed = new Set(worldHistory(run).map(({ campaignId }) => campaignId))
  return worldStops.filter(({ id }) => id !== worldStart && id !== run.campaignId && !completed.has(id))
}

import { wintersCrest } from './winters-crest.js'
import { duesForTheDead } from './dues-for-the-dead.js'
import { deathHouse } from './death-house.js'
import { frogIdol } from './frog-idol.js'
import { clamIsland } from './clam-island.js'

export const localCampaigns = [wintersCrest, duesForTheDead, deathHouse, frogIdol, clamIsland]
export const findLocalCampaign = (id) => localCampaigns.find((campaign) => campaign.id === id)

import { wintersCrest } from './winters-crest.js'
import { duesForTheDead } from './dues-for-the-dead.js'
import { deathHouse } from './death-house.js'
import { frogIdol } from './frog-idol.js'
import { clamIsland } from './clam-island.js'
import { delianTomb } from './delian-tomb.js'
import { templeOfTheDragonknights } from './temple-of-the-dragonknights.js'
import { gribbitsDetectiveAgency } from './gribbits-detective-agency.js'
import { talismanOfTheDarkSorrow } from './talisman-of-the-dark-sorrow.js'
import { forestOfForgottenDragons } from './forest-of-forgotten-dragons.js'
import { theHangover } from './the-hangover.js'
import { tournamentOfTokens } from './tournament-of-tokens.js'
import { theScrollThief } from './the-scroll-thief.js'
import { hoardDragonQueenEncounters } from './hoard-dragon-queen-encounters.js'
import { wintersSplendor } from './winters-splendor.js'
import { cryptsOfKelemvor } from './crypts-of-kelemvor.js'
import { barberOfSilverymoon } from './barber-of-silverymoon.js'
import { tyrannyInPhlan } from './tyranny-in-phlan.js'
import { legendsOfFaleroun } from './legends-of-faleroun.js'

// The first five shipped with the app. The rest were converted from the owner's adventure PDFs
// (kept in the gitignored campaigns/ folder) and are listed from lowest to highest level.
// The last one is the owner's own story, written in Greek, with no PDF behind it.
export const localCampaigns = [
  wintersCrest, duesForTheDead, deathHouse, frogIdol, clamIsland,
  delianTomb, templeOfTheDragonknights, gribbitsDetectiveAgency, talismanOfTheDarkSorrow,
  forestOfForgottenDragons, theHangover, tournamentOfTokens, theScrollThief,
  hoardDragonQueenEncounters, wintersSplendor, cryptsOfKelemvor, barberOfSilverymoon, tyrannyInPhlan,
  legendsOfFaleroun,
]
export const findLocalCampaign = (id) => localCampaigns.find((campaign) => campaign.id === id)

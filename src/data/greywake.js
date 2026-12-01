export const storyLayers = ['Castle Greywake', 'The Drowned Stair', 'The Hollow Below', 'The Ninth Bell']

export const storyLocations = [
  { id: 'hall', name: 'Threshold Hall', layer: 0, at: [2, 1],
    read: 'The fifth stroke rattles every cup in Castle Greywake. Muddy fingerprints appear on solid stone. “Brann? It’s Mira. I can hear the bell down here.” Then the stones go dry.',
    notes: [
      'Ask each hero whose name they brought to the archive opening and why they accepted Mira’s invitation. Captain Brann rubs his keyring when worried. He gives them the keys, evacuates the household, and stays above to keep the threshold clear.',
      'A wall bears four sockets showing a root, flame, wing, and bell, in that order from floor to shoulder. The inscription reads “Begin beneath the hearth. Rise with the flame. Follow the wing. End on the tongue.”',
      'The Kitchen and Archive sit on the ground floor, the Chapel across the courtyard, and the Watchtower up the stairs. Visit them in any order. Give each clue when the party investigates its hiding place. Rolls determine cost or safety.',
      'When the party places Root → Flame → Wing → Clapper, the wall rings the sixth stroke and opens. Incorrect tokens spring back and the correct socket lights. The tokens remain in the wall. The lower landing is safe to regroup.',
    ] },
  { id: 'kitchen', name: 'Old Kitchen', layer: 0, at: [1, 2], flag: 'root', reward: 'Brass Root',
    read: 'Steam rises through the ash of a cold hearth. You can see a copper ring set into the hearthstone.',
    notes: ['Lift the hearthstone with a lever or DC 12 Athletics. On failure the lifter takes 2 bludgeoning damage and still finds the root. The valve below reads WATER RECEIVED FROM THE HOLLOW.', 'Clue to give players — “First below all. I drank before the ovens burned.”'] },
  { id: 'chapel', name: 'Chapel', layer: 0, at: [2, 2], flag: 'flame', reward: 'Glass Flame',
    read: 'A single candle burns on the shrine. Behind it, soot has blackened a shallow recess.',
    notes: ['Bring any light to the recess to reveal a sliding catch. Behind it are the red glass flame and a Sip of Hearthwater. As an action, drink it or administer it to restore 2d4 + 2 HP.', 'Clue to give players — “Second above root. The hearth was lit for both shores.”'] },
  { id: 'tower', name: 'Watchtower', layer: 0, at: [3, 2], flag: 'wing', reward: 'Bronze Wing',
    read: 'The old pennants stream inward through a broken window. A piece of bronze flashes on the bell rope beyond the ledge.',
    notes: ['Hook the wing, use a secured line, or roll DC 12 Acrobatics. On failure the climber drops onto a maintenance ledge, takes 1d6 bludgeoning, and climbs back with the token. A sketch shows two routes around the missing stair span.', 'Clue to give players — “Third on the road that crosses air.”'] },
  { id: 'archive', name: 'Sealed Archive', layer: 0, at: [2, 3], flag: 'clapper', reward: 'Iron Clapper',
    read: 'Mira’s chair is overturned. An open folio has a rectangular impression where a nameplate once lay. Fresh scratches lead to the shelf beneath.',
    notes: ['Slide the loose shelf to reveal the clapper and keeper’s nameplate. Its reverse reads EMERGENCY COMMAND — HOLD FAST.', 'Clue to give players — “Last to speak. The keeper was Sera Vale.”'] },
  { id: 'stair', name: 'Portal & Drowned Stair', layer: 1, at: [2, 4],
    read: 'Cold air pours through a doorway where solid stone stood a breath ago. Descending steps hang over a cavern so vast that its lanterns look like stars.',
    notes: [
      'Ten minutes below the portal, wet footprints and Mira’s sleeve lead to a 15-foot break. Describe the suspended keeper’s cage and drain ledge together.',
      'Cage: replace the frayed cord with rope or free the crank with DC 13 Strength or Dexterity using thieves’ tools. On failure it still crosses in two trips. Each rider drops a held item onto the far ledge or takes 2 bludgeoning.',
      'Drain ledge: follow the maintenance rungs and the chalk arrow. Study a full water cycle with a secured rope or roll DC 12 Survival. On failure the guide takes 1d6 cold and gets everyone through. A fall into the catch basin deals 1d6 bludgeoning, with rungs leading to the far side. Flight, teleportation, or a bridge can bypass the hazard.',
      'At the far landing, find a satchel with 50 feet of rope, chalk, and Mira’s note: “The bell controls a floodgate. Something is pulling my wrist toward the rope. There are houses down here. Find whoever lives in them.”',
    ] },
  { id: 'quay', name: 'Lantern Quay', layer: 2, at: [2, 5],
    read: 'The seventh stroke ripples across a lake of houses on pilings. Their lamps briefly reflect a shoreline crowded with families carrying bundles uphill. A woman in a patched ferry coat asks, “You came down from the castle. Tell me whether you came to help.”',
    notes: ['Nessa Wick saw a bronze-masked figure drag Mira along the bell causeway. She lends a skiff, offers a second Sip of Hearthwater, and can evacuate neighbors while the party takes a safe short rest in the storehouse.', 'The Gardens, Registry, and Causeway are each ten minutes away. The party can head directly for the finale. With the skiff they can also paddle to the Causeway from either side location.'] },
  { id: 'gardens', name: 'Silt Gardens', layer: 2, at: [1, 6], flag: 'ivo', reward: 'Ivo rescued and pump shut down',
    read: 'Bright fungus surrounds a pressure pump. Ivo Wick clings to the upper platform while three pale eels circle the ladder.',
    notes: ['The eels follow vibrations. Throw a distraction, use a rope, or approach quietly by skiff. The planter row is waist-deep. For a risky plan, roll one DC 13 check using the appropriate skill. On failure Ivo reaches the party’s side and the eels attack. Nessa and two locals can mount the rescue if asked.', 'Silt Eels ×3. AC 12, HP 13 each, initiative +2, speed 10 ft., swim 30 ft. Bite +4 to hit, 5 ft., 1d6 + 2 piercing. The last eel flees when the second is defeated. They stay within the gardens.', 'Ivo shuts down the pump, delaying the first rise of water in the chamber to round 3 and keeping the upper homes safe if the ninth stroke sounds. He knows the handwheels can operate while the bell rings.'] },
  { id: 'registry', name: 'Sunken Registry', layer: 2, at: [3, 6], flag: 'ledger', reward: 'Signed ledger recovered',
    read: 'Floating drawers knock against the ceiling. Three steps lead out of the water to a stone clerk’s desk.',
    notes: ['The desk’s top drawer holds a waxed ledger: “On the order of Lady Greywake, close the lower road and draw water to the castle. Strike the Hollow households from the rolls before morning.” A second entry says Sera Vale stayed at the wheel until the stair was clear.', 'A maintenance slip says locking both handwheels isolates the bell from the reservoir. It records the full emergency command, “Sera Vale, hold fast.”', 'DC 12 Investigation finds a silver whistle and 40 gp in the emergency fund drawer. Nessa asks for a copy of the ledger.'] },
  { id: 'causeway', name: 'Bell Causeway', layer: 2, at: [2, 6],
    read: 'A relief shows a woman bracing both feet against a wheel. Its inscription reads “Name the keeper. Speak her order. The bell must listen.”',
    notes: ['At the chamber door, Mira asks what happens after she rings. The Warden replies, “The upper gate opens for Greywake.” When told there are people downstream, it says the register records no households.', 'If the party needs the emergency words, Mira calls out “Hold fast.” Showing the ledger makes the guardian ask for the keeper’s name. It still tries to carry out its orders. Let any clever approach determine the party’s starting positions.'] },
  { id: 'chamber', name: 'Bell Chamber', layer: 3, at: [2, 7],
    read: 'The eighth stroke sounds. Mira stands beneath the bell, a band of black iron around her wrist. A bronze-masked figure unfolds from the floor. Two brass wheels begin to spin. “By Greywake blood, the upper gate shall open.”',
    notes: [
      'Draw a 60 × 50 ft. room. Party at the south door, Warden 25 ft. north, Mira and the bell against the north wall. Put one wheel on each side 35 ft. from the door, two pillars for cover, and a central 20 × 20 ft. basin. Point out the tether, both wheels, and bell before initiative.',
      'Hollow Warden. Large construct, AC 15, HP 115, speed 30 ft., initiative +1. STR 18, DEX 12, CON 16, INT 8, WIS 12, CHA 10. Saves Str +6, Con +5, Wis +3. Immune to poison damage and the charmed and poisoned conditions. Use 85 HP and one hook per turn for four level-3 characters or a depleted group. Use 135 HP for six fresh level-5 characters.',
      'Multiattack: two Bellhooks, +6 to hit, 10 ft. reach, 1d8 + 4 bludgeoning. Once per turn on a hit it may pull the target 5 ft. into an open space. It blocks the way to Mira and targets conscious opponents heading for objectives.',
      'Bronze Sweep, once per fight: at 55 HP or fewer, telegraph steam venting. On its next turn with at least two heroes within 10 ft., replace Multiattack with a DC 13 Dex save for each chosen creature within 10 ft. Failure takes 2d6 thunder and is pushed 5 ft. Success takes half and stays put.',
      'Wheels: adjacent action, DC 13 Athletics or Dexterity with thieves’ tools. Failure moves it halfway and the next attempt automatically succeeds. Two locked wheels stop rising water and drain the basin at the next initiative count 20.',
      'Tether: adjacent action, DC 13 Athletics or Dexterity with thieves’ tools. Failure loosens it and the next attempt automatically succeeds. It can also be broken (AC 13, 12 HP, immune to poison and psychic). Freed Mira moves to cover by the south door at the next initiative count 20.',
      'Command: within 15 ft. of the bell, use an action to say “Sera Vale, hold fast.” Once per fight, lock either wheel and remove the Warden’s reaction. On its next turn it may make one hook attack or attempt to ring and cannot sweep.',
      'Jam: adjacent action to wedge a sturdy object in the clapper, or hold it in place with a free hand. The Warden must use a separate action to clear the jam before it can ring.',
      'Round 1: show the basin trembling. Round 2 at initiative 20 (round 3 if Ivo stopped the pump): if either wheel is open, the basin becomes difficult terrain and creatures standing in it make a one-time DC 12 Str save or slide 5 ft. south.',
      'Round 3 onward: warn the party as the Warden reaches for Mira. If within 5 ft. of her with Mira tethered, the bell clear, and either wheel open, it can spend its action ringing the ninth stroke. In the basin, DC 13 Dex save for 2d6 bludgeoning, half on success. Nessa gets residents to high ground but lower homes flood. The party can still lock the wheels and stop further damage.',
      'Victory: reduce the Warden to 0 HP, or lock both wheels and free Mira, then repeat the keeper command as an action adjacent to the bell. The Warden kneels and asks “Who is on the lower shore?” Retreat remains possible along the causeway.',
    ] },
  { id: 'ending', name: 'The Morning After', layer: 3, at: [2, 8],
    read: 'At dawn, Mira finds the blank page where the Hollow households should have been. She writes the first name herself, then passes the pen to Nessa. For the first time all night, the bell is quiet.',
    notes: ['The control housing offers two settings. Restore the portal as a shared road: either shore can close it, both must agree to reopen it. Or bring Mira above first and let Nessa seal the portal from below. The physical stair can be repaired later.', 'If the ninth stroke was stopped, the Quay celebrates with lanterns. If it rang, lanterns mark the flooded homes while neighbors organize repairs. With the ledger, Brann reads the names aloud. Without it, Mira testifies from memory.', 'Brann pays 200 gp to the party for bringing Mira home. Nessa gives the Quay Lantern. It needs no oil underground. Once per long rest, use an action to learn the direction of the bearer’s last personally used passage within 120 ft. on the same plane. For a continuing campaign, advance to level 5.'] },
]

export const clueIds = ['root', 'flame', 'wing', 'clapper']
const flagIds = [...clueIds, 'ivo', 'ledger', 'west', 'east', 'mira', 'command', 'sweep', 'ninth', 'warden']
const locationIds = storyLocations.map(({ id }) => id)

export function getStoryProgress(saved) {
  let data
  try { data = JSON.parse(saved) } catch { data = null }
  const visited = Array.isArray(data?.visited) ? data.visited : []
  return {
    location: locationIds.includes(data?.location) ? data.location : 'hall',
    visited: ['hall', ...new Set(visited.filter((id) => id !== 'hall' && locationIds.includes(id)))],
    flags: Object.fromEntries(flagIds.filter((id) => data?.flags?.[id] === true).map((id) => [id, true])),
  }
}

export function isStoryLocationOpen(id, progress) {
  if (progress.visited.includes(id)) return true
  if (id === 'stair') return clueIds.every((clue) => progress.flags[clue])
  if (id === 'quay') return progress.visited.includes('stair')
  if (['gardens', 'registry', 'causeway'].includes(id)) return progress.visited.includes('quay')
  if (id === 'chamber') return progress.visited.includes('causeway')
  if (id === 'ending') return !!progress.flags.warden
  return storyLocations.some((location) => location.id === id && location.layer === 0)
}

export function moveStory(progress, id) {
  if (!isStoryLocationOpen(id, progress)) return progress
  const visited = progress.visited.includes(id) ? progress.visited : [...progress.visited, id]
  return { ...progress, location: id, visited }
}

export function setStoryFlag(progress, id, value) {
  if (!flagIds.includes(id)) return progress
  const flags = { ...progress.flags }
  if (value) flags[id] = true
  else delete flags[id]
  return { ...progress, flags }
}

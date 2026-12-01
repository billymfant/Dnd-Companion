// Scene prompts in original wording, based on the adventure by Fred Love.
// Locations are schematic staging aids, with no fixed distances.
export const forestWorkspaces = {
  outer: {
    alt: 'A narrow track leading into an ancient cedar forest.',
    terrain: 'trail',
    people: [
      ['Trail guide · player character', 'Ask who leads and what signs they’re following. A guide’s choice determines how a wrong turning looks to the party.'],
      ['Altheda · distant glimpse', 'On a successful first navigation check, the party can glimpse a pale shape leaving the trail. Reveal her identity only when they see her clearly.'],
    ],
    cues: [
      ['If they ask why they’re here', 'Offer a concrete reason to meet Turlang. The party might carry a message for the Emerald Enclave or seek its help, and one character should have a personal reason to press on.'],
      ['If they study the way in', 'The canopy swallows the daylight quickly. Ask who is keeping the route and whether anyone marks the trail behind them.'],
      ['If they follow the main trail', 'Call for a DC 15 Wisdom (Survival) check for the first leg. On success, give them a glimpse of Altheda. The party can follow her or keep going. Aim for two successful outer-forest checks before they reach the deep forest.'],
      ['If they lose the route', 'Describe a landmark that looks disconcertingly familiar. Use the module’s 2d6 wandering encounter table, then give them a chance to regain their bearings.'],
      ['If night is coming on', 'Mention the fading light and ask whether they stop or press on. Midnight Camp is conditional on the party camping.'],
    ],
    locations: [
      ['Forest edge', 19, 79, 'Party entry from the border road. Ask for marching order here.'],
      ['Main trail', 47, 53, 'Call for the first navigation check along this stretch.'],
      ['Brush line', 78, 70, 'A pale creature can slip out of sight here on a successful first check.'],
      ['Deeper woods', 70, 23, 'Continue toward the deep forest once the outer route is established.'],
    ],
  },
  unicorn: {
    alt: 'A pale unicorn in a moonlit woodland clearing, ringed by vine-covered stones.',
    terrain: 'ring',
    people: [
      ['Altheda · unicorn', 'Grieving and protective. She wants to be left with Florian’s horn. Her first warning is to stand between the party and the altar.'],
      ['Lolantha · pixie', 'Quiet and watchful. She wants visitors to keep their distance. Speak softly and she’ll explain what’s happening.'],
    ],
    cues: [
      ['If they wait quietly', 'The hoofbeats stop. From somewhere in the vines comes a small voice: “You can leave it here, Altheda. I’ll stay with you.”'],
      ['If they call out', 'Lolantha answers from the brush and asks them to stay beneath the trees. She’ll explain that Altheda is mourning her mate Florian if they listen and keep their distance.'],
      ['If they study the stones', 'The gaps between the five stones frame the clearing. At a certain angle the stars look much closer. The stones mark a crossing into the Feywild.'],
      ['If they approach the altar', 'Altheda stops pacing and shifts between the party and the altar. They can now see Florian’s horn resting on the stone. Offer a moment to stop or speak before anyone reaches for it.'],
      ['If they try to take the horn', 'Altheda attacks. If a character steals it, a curse leaves an enduring bloodstain on their hands. Remove Curse lifts it. Until then, fey react with hostility and the Emerald Enclave treats the theft as a crime.'],
      ['If they give her space', 'Lolantha thanks them quietly. The party can return to the forest trail or make camp. They can leave the clearing without a fight.'],
    ],
    locations: [
      ['Tree line', 18, 79, 'The party arrives here. The path back leads to the forest trail.'],
      ['Standing stones', 28, 38, 'Five stones ring the glade and mark a Feywild crossing.'],
      ['Altar', 55, 53, 'Altheda paces around the altar. Keep the horn private until the party can see it.'],
      ['Vines', 80, 31, 'Lolantha watches from the brush. She speaks up if the party calls out or approaches.'],
    ],
  },
  camp: {
    alt: 'A small camp under towering trees at midnight, with embers and a distant pale figure.',
    terrain: 'camp',
    people: [
      ['The watcher · player character', 'Choose someone awake when the apparition passes. Give them the first decision about waking the others or following.'],
      ['Uthgardt spirits', 'The spirits are restless because hags occupy their sacred caves. They have little to say and avoid violence unless provoked.'],
    ],
    cues: [
      ['If they set a watch', 'Start a little after midnight. Let the watcher notice the forest’s usual sounds fade just before the figure passes.'],
      ['If they follow the figure', 'Beyond the camp, reveal 1d10 more spirits wandering among the trees. They seem aimless. Keep the trail back to camp clear.'],
      ['If they speak to a spirit', 'Offer a whispered plea for help before it dissolves. You can use this as a future lead if the party wants to investigate the caves.'],
      ['If they attack', 'The spirits can react to provocation. Check their stat blocks before beginning combat and let the sleeping party respond as the situation allows.'],
      ['If they keep their distance', 'The figure passes and the night settles again. Continue to the deep forest in the morning.'],
    ],
    locations: [
      ['Bedrolls', 23, 74, 'Sleeping party members begin here.'],
      ['Embers', 48, 61, 'A little warmth and light. The watcher can see the first figure at the edge of the glow.'],
      ['Watch post', 77, 70, 'Ask who is awake and what they do when the figure passes.'],
      ['Ghost trail', 65, 24, 'A short follow reveals other restless spirits.'],
    ],
  },
  deep: {
    alt: 'A shrub blocks a dim path between closely spaced ancient trees.',
    terrain: 'trail',
    people: [
      ['Silvia · awakened shrub', 'Whispers too loudly and wants to know whether the party saw her move. The party can reassure her by explaining why they’re here.'],
      ['Banyan and Linden · awakened trees', 'Patient Emerald Enclave guardians. They screen visitors, avoid fighting unless provoked, and let peaceful visitors through.'],
    ],
    cues: [
      ['If they try to find the trail', 'For the deep-forest navigation leg, the module calls for DC 15 Wisdom (Nature) with Disadvantage. On a failure, use a wandering encounter. On success, reveal the shifting shrub.'],
      ['If they listen', 'Let them hear the whisper before they see exactly who spoke. Two heavier voices can ask Silvia to keep still.'],
      ['If they explain their intentions', 'The guardians ask whom the party seeks and why. A peaceful reason to meet Turlang gives them a reason to clear the path.'],
      ['If they force their way through', 'Show roots and branches shifting across the path. Give the party a chance to reconsider before the guardians defend themselves.'],
    ],
    locations: [
      ['Last landmark', 20, 79, 'A reference point for the guide when the trail appears to disappear.'],
      ['Silvia', 48, 55, 'The shrub crosses here to conceal the trail.'],
      ['Guarding trees', 77, 58, 'Banyan and Linden can speak to the party from this side.'],
      ['Hidden path', 64, 21, 'The route to Shadowtop Cathedral becomes clear when the guardians let them pass.'],
    ],
  },
  cathedral: {
    alt: 'Massive tree trunks form a vaulted woodland sanctuary above a quiet glade.',
    terrain: 'brook',
    people: [
      ['Greenwhistle · satyr', 'The panpipes announce him before the party sees him. He welcomes peaceful visitors, then admits Turlang has been missing for days.'],
      ['Tharra Shyndle · druid', 'Arrives hurt and alarmed. Her priority is to warn everyone that Aerglas is coming and get them ready to defend the sanctuary.'],
    ],
    cues: [
      ['If they pause at the entrance', 'Describe a brook down the middle of the sanctuary and warm lanterns among the branches. Give them a beat to take it in before Greenwhistle greets them.'],
      ['If they ask for Turlang', 'Greenwhistle says he hasn’t returned. Let the party ask a follow-up before Tharra arrives with new information.'],
      ['If they tend to Tharra', 'She has 10 HP when she arrives. She reports that Aerglas defeated Turlang and intends to destroy the cathedral. Note any healing for the next encounter.'],
      ['If they prepare for the attack', 'Ask where each hero stands. Point out trunks that can give cover and an open approach where a charging enemy might appear.'],
    ],
    locations: [
      ['Entry trail', 18, 78, 'The path from the awakened guardians reaches the sanctuary here.'],
      ['Brook', 50, 59, 'A central landmark. Decide whether crossing it costs movement based on your table map.'],
      ['Panpipes', 79, 45, 'Greenwhistle greets visitors from the side of the glade.'],
      ['North approach', 56, 20, 'The direction of the incoming danger. Ask where the party wants to stand.'],
    ],
  },
  battle: {
    alt: 'Owlbears burst into a forest glade with a cloaked rider above the pack.',
    terrain: 'brook',
    people: [
      ['Aerglas · rogue druid', 'Starts mounted and presses the attack. If dismounted, he tries to use foliage for cover. Use the adventure’s stat block.'],
      ['Owlbear pack', 'The module calls for 1d6 + 1 owlbears, including the mount. Roll before initiative and mark the mounted one.'],
      ['Tharra and Greenwhistle', 'Tharra may hold the line. Start her at 10 HP unless the party healed her. Greenwhistle leaves to warn others.'],
    ],
    cues: [
      ['Before you roll initiative', 'Place the players where they chose to stand. Show where the rider emerges, where the brush provides cover, and which way Greenwhistle runs.'],
      ['If they bring down the mount', 'Describe Aerglas looking for cover in the brush. Let players get similar cover when terrain and their position justify it.'],
      ['If they ask what he wants', 'During a pause or shouted taunt, he names Slarkrethel. He wants to break the sanctuary’s resistance. Keep any deeper explanation for a later conversation.'],
      ['Once the fight ends', 'Give the party a moment to recover, then point out the broad track of broken vegetation. It leads toward the place where Turlang fell.'],
    ],
    locations: [
      ['Party line', 25, 77, 'Adjust the starting line to match where the players actually chose to stand.'],
      ['Open aisle', 49, 52, 'The rider charges along the open approach.'],
      ['Dense foliage', 79, 67, 'Potential half cover. Check actual positions and sight lines.'],
      ['Pack entry', 64, 22, 'Mark the first owlbears and Aerglas’s mount here.'],
    ],
  },
  rescue: {
    alt: 'Broken branches surround a fallen treant in a muddy woodland hollow.',
    terrain: 'fall',
    people: [
      ['Turlang · treant', 'Stable at 0 HP when found. On waking he’s angry about the betrayal, grateful for the rescue, and willing to talk about the Emerald Enclave.'],
      ['Tharra Shyndle · druid', 'Can accompany the party on from the cathedral. When she parts ways, she can offer silver berries as thanks.'],
    ],
    cues: [
      ['If they follow the tracks', 'The owlbears left enough damage to follow without a check. Announce the change in the forest as the party reaches the hollow.'],
      ['If they check whether Turlang is alive', 'His bark shifts slightly with each breath. He is stable and naturally wakes in 1d4 hours. Healing can wake him sooner.'],
      ['If they ask about the Enclave', 'Turlang can offer initiation and suggest that Tharra and the awakened guardians accompany the party. Let your players decide what they accept.'],
      ['When you close the story', 'If Tharra gives the reward, roll 1d4 + 4 silver berries. Each works like a potion of invisibility when eaten. Ask what the party does with its allies before you end the session.'],
    ],
    locations: [
      ['Broken trail', 20, 78, 'The owlbears’ tracks lead here from the cathedral.'],
      ['Muddy hollow', 48, 64, 'Show signs of the fight. Turlang’s position is now visible.'],
      ['Turlang', 68, 34, 'Stable at 0 HP. Healing or time is enough to wake him.'],
      ['Clear path', 81, 80, 'A route out of the hollow after the party helps Turlang.'],
    ],
  },
}

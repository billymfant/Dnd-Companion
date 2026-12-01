# D&D app and DM Helper implementation plan

## Product structure

One home screen with three independent entries.

| Entry | Route | Purpose |
|---|---|---|
| Spirit of the Realm | `/academy` | Learn D&D with beginner lessons and guided examples. |
| Companion | `/companion` | Create, save, reopen, and edit characters. |
| DM Helper | `/dm-helper` | Prepare adventures and run live tabletop sessions. |

Use the existing React and Vite project. Preserve working character saves, legacy campaign links, and existing realm records through the navigation transition. Default to an Academy and Companion that can open without DM credentials. Use the existing character sheet and rules engine. Treat the current Greywake map as an internal test adventure for the DM interface.

## 1. Separate the three areas and establish local sign-in

- Update `src/App.jsx` and the landing/menu in `src/realm/Landing.jsx`. Make all three destinations visible on the home screen and map existing routes before changing redirects. Test direct navigation, reload, and the back button.
- Reuse the Beginner Guide and education material for the Academy. Add a lesson index, an initial path through dice, ability checks, character sheets, and combat, and completion tracking. Link the character creation exercise to the Companion. Keep the existing AI realm routes accessible through their existing URLs while deciding where they belong in the new navigation.
- Give the Companion a character library and a direct entry to the existing creation flow. Verify two saved characters can be reopened and edited independently. Keep the existing player and campaign-code flow available for groups that use it.
- Extend the existing same-origin preview setup in `scripts/preview-spirit.mjs` and `scripts/lib/spirit-preview.mjs` for DM Helper. Check the exact requested temporary credentials, username `admin` and password `admin`, on the local server. Inject the password through local runtime configuration. Issue a local session cookie and enforce the role on DM data endpoints. Verify wrong credentials, refresh, sign-out, and direct access while signed out. Keep hosted sign-in out of this phase.

## 2. Build the campaign runner with Lost in the High Forest

- Review the PDF in `F:/APPS/dnd campaign maker/assets/LOST_IN_THE_FORREST` page by page. Cross-check the existing Codex import in `scripts/import-lhf.mjs`. Inventory scenes, map locations, encounters, clues, NPCs, handouts, and source page references. Confirm which maps are embedded. If the PDF has no usable map for a scene, use a DM-facing schematic with an accessible location list. Use supplied material for private table play and check redistribution terms before any hosted or shareable asset release.
- Define a campaign package with stable IDs for scenes, transitions, maps, pins, encounters, NPCs, handouts, and rewards. Validate missing IDs, broken transitions, dangling references, and missing assets at import time. Keep the package separate from session progress so corrections can be made without replacing a saved run.
- Add the DM dashboard entry and campaign library. Support selecting a campaign, starting a run, and resuming it after a browser and local server restart. Save each run separately with a schema version. Show write failures and keep the last confirmed state available.
- Build the running view around a location map, a scene panel with read-aloud text and private notes, and quick access to encounters. Provide a text-based location list alongside map pins. Add navigation for optional branches and a DM override when the party goes off-script.
- Reuse initiative, turns, HP, dice, and notes where they can operate against the new session data. Load encounter participants from the campaign package. Track discovered clues, NPC outcomes, loot, and which scene is active. Keep player handouts in an explicitly revealed view if a player-facing display is added.
- Playtest the first campaign from opening through ending using the VS Code integrated preview and a phone-sized viewport. Verify map navigation, an optional branch, encounter loading, independent saves, a refresh during combat, and DM-only content protection. Reconcile authored scenes and encounters against the source before calling the campaign ready.

## 3. Give new players 24 ready-to-play characters

- Ship two original characters for each of the 12 classes in `src/data/srd/classes.js`: Barbarian, Bard, Cleric, Druid, Fighter, Monk, Paladin, Ranger, Rogue, Sorcerer, Warlock, and Wizard. Build them at level 6 for Lost in the High Forest, subject to confirming the recommended level in the supplied PDF. Follow the Companion's existing rules and character schema.
- Give each class one straightforward build and a second with a different tactical role or play style. Complete every sheet with ability scores, skills, proficiencies, ancestry, background, subclass, gear, HP, AC, attacks, and spells or features as applicable. Include a short backstory, a hook for joining the expedition, and a quick-reference guide to a typical turn and key resources.
- Let a new player preview a premade build and copy it into their Companion library. Let the DM add a copy to the campaign roster and hand the player a printable sheet with the quick reference. Keep every copy independent so edits, spent spell slots, and damage never change the template or another player's character.
- Verify exactly two usable sheets per supported class. Check derived stats and level-appropriate choices, and test that two copies of the same premade can track HP and resources independently.

## 4. Add Winter’s Crest after the first campaign passes

- Import the second adventure using the same package structure. Use supplied floor maps where present, and add location pins and transitions between floors. Extend the schema only where the second adventure exposes a capability that the first did not need.
- Regression-test the first campaign after each shared change. Start both campaigns and verify that notes, combat, and progress stay scoped to their respective runs.
- Run `npm.cmd test` and `npm.cmd run build`. Complete a final smoke test of all three home-screen options and both complete campaign runs.

## Deferred player map decision

Build the DM map first. Keep player-safe map art and visible labels separate from private pins, notes, and unrevealed locations. Decide how to present the map to players after trying the DM view at the table.

## DM workflow from character selection to live play

1. **Make a party.** Add each player's character to a reusable roster. Players can choose a premade or use a saved Companion character. Allow the DM to make the selections from one device. Save the roster independently of any campaign.
2. **Choose a campaign.** Show the recommended level and expected party size where the module specifies it. If the roster has a level mismatch, explain it before starting. Let the DM swap in a level-appropriate preset or explicitly continue. Keep the existing level-6 premades planned for Lost in the High Forest. For Winter’s Crest provide level-5 variants using validated level-5 choices. Never change a player's original sheet automatically.
3. **Start a run.** Copy the roster and starting resources into a new session. Keep each campaign run, restart, and party snapshot separate. Provide a clear Resume button beside each active run.
4. **Run the table.** Open to the current scene with a map or location list, read-aloud text, private notes, NPC reactions, and available scene transitions. Give the DM actions to record a choice, advance a scene, reveal a handout, or load an encounter. The DM decides when consequences apply and can jump to another scene if the party improvises. Save progress after each change and resume at the same scene.

### Winter’s Crest running view

- Start in the High Inn taproom with the ground-floor map and the opening narration ready. Keep the top floor and basement a click away. Place locations and encounter triggers using the supplied module and its maps.
- Give the DM a manual siege timeline with the current event, its trigger, upcoming events, and the next relevant consequence. Keep dawn visible as the survival objective. The timeline advances when the DM confirms an event or elapsed time, so real-world pauses do not advance the siege.
- Prepare an encounter from the module with one action. Open initiative and snapshot the participants. Keep the scene and siege timeline available during combat so the DM can narrate and track changes without having to reconstruct where the group was.
- Use 5.5e (SRD 5.2.1, checked against official errata) for shared play and character mechanics. Keep adventure-specific stat blocks, triggers, and exceptions in the campaign package. Record any conversion separately so it can be checked against the source.
- Acceptance walkthrough: choose a party, select Winter’s Crest, resolve a level mismatch, start in the taproom, move between floors, load an encounter, advance a siege event, reload and resume, then reach the dawn outcome. Reopen Lost in the High Forest and verify its roster, encounters, and progress stayed independent.

# Play Questbound with an AI Dungeon Master

Questbound now runs inside D&D Companion. You and up to seven friends can play characters while the AI narrates the adventure. The host manages invitations and pauses; the host also gets to play.

## Start a game on this computer

Use Node.js 22.13 or newer (this implementation was verified on Node 24). In PowerShell:

```powershell
Set-Location 'D:\apps\DnD Companion'
npm.cmd install
npm.cmd run build
npm.cmd start
```

Open **http://localhost:8787/ai**. The root page also opens the AI experience when you are not already signed into the classic companion. The older human-DM app is at **/classic**.

The lobby and character builder work without an AI key. To start a real adventure, edit the existing `.env` in the project folder and add:

```dotenv
OPENAI_API_KEY=your-api-key
OPENAI_MODEL=your-supported-model-id
AI_STORAGE=local
```

Choose an API model available to your account that supports the Responses API and strict structured outputs. The adapter follows the [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) and [structured-output documentation](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses). Model IDs are deliberately configurable rather than pinned to a model that may be retired. Never prefix the API key with `VITE_`; those variables enter browser bundles. Restart `npm.cmd start` after editing `.env`.

API requests use your provider account and may incur usage charges. Campaign world choices, boundaries, character details, recent actions and private campaign summaries are sent to that provider. Keep personal information out of game text.

## Invite your friends

1. Create a campaign with your player name.
2. Find this computer's Wi-Fi IPv4 address with `ipconfig`.
3. Friends on the same network open `http://YOUR-IP:8787/ai`, choose **Join a campaign**, and enter your campaign code. `localhost` works only on the hosting computer.
4. Everyone completes **Create your character**. The host answers the ten world questions, including content boundaries the party agrees on.
5. When all characters and world choices are ready, the host selects **Begin adventure**.

Keep the server running during play. Windows may ask to allow Node on your private network. This setup is for your LAN; remote internet hosting needs a Node-capable host and HTTPS. A static Vite deployment alone cannot run the AI server. Set `PUBLIC_ORIGIN=https://your-host.example` when using a custom hostname/reverse proxy. The server accepts local interface addresses by default. Do not expose the older open-access Supabase companion as a secure public account system.

Each browser remembers its membership, including the host role. Return through **Your saved tables**. Joining with a duplicate name does not recover that identity: the membership capability saved by the original browser does. Clearing browser storage loses that browser's access. Account recovery, transferring host and cross-device identity recovery are future work.

## Playing

Type actions freely, talk to NPCs and explore. The AI receives the current party state, recent events and a persistent private summary. Public world details and quests appear in the journal. Refreshes fetch the saved campaign again; clients update roughly every 1.5 seconds.

When the DM requests a check, the named player's **Roll** button resolves a server-generated d20 with their actual ability modifier and skill proficiency. In combat, initiative determines the active character. **Attack** executes one basic starter attack; **End turn** advances initiative. Enemy turns run automatically. Dice, HP and reward changes are staged and committed together with the narration.

If an AI request fails, the game keeps the unresolved turn and its already rolled results. The acting player or host can **Retry turn**; the host can cancel a failed turn. A crashed/abandoned model request becomes retryable after 90 seconds. Retrying never trusts a late response from an older attempt. The host can pause between resolutions or take a recovery rest outside combat.

## Current mechanics and limits

- AI campaigns use **2014** data and level-one character creation. Standard Array and Point Buy are supported. Character sheets are read-only during AI play; rewards and combat update them through the server.
- Basic attacks use simplified starter profiles: barbarian STR/d12; fighter and paladin STR/d8; rogue and ranger DEX/d8; monk DEX/d6; other classes STR/d6. All have level-one +2 attack proficiency. These are explicit starter mechanics, not a complete equipment or spell simulator. Starting armor remains unequipped, so sheets use the existing engine's unarmored AC.
- Initial enemies are bandits, goblins, wolves and skeletons, with up to four per encounter. Enemy targeting is automatic. Full range, movement, spell effects, class features, resistances, advantage/disadvantage and tactical rules are not automated yet.
- At zero HP a character skips turns. Full death-save rules are not implemented. If everyone is down the encounter ends in defeat. The host's recovery rest restores party HP and advances narrative time; it is a simplified recovery mechanic.
- Item and gold rewards and visible quests are supported. Automatic XP, leveling, persistent conditions and equipment changes are later work.
- Voice, maps, artwork generation, PDFs/adventure imports, 2024 rules and historical Questbound ZIP save imports are not included.
- The recent public feed shows the last 200 events; the complete events remain in the server save. The AI sees the last 24 plus its compact private memory and authoritative state. Very long campaigns may eventually need a new chapter; the server currently caps operations at 10,000.

## Save files and backups

Default saves are JSON files in **`.questbound-data`** under the project folder. They are ignored by git and include private AI memory and hashed membership tokens. Browser membership tokens are separate. Stop the server and back up the save directory periodically; keep the same browser profile to resume your character. Do not share save files publicly.

Only one server process may use a local save directory. A process lock prevents accidental double starts. On restart a dead process's lock is reclaimed. `AI_DATA_DIR` can select a different directory; do not point multiple independent server processes at one directory. Atomic file replacement protects normal server restarts, but power-failure durability has not been tested.

## Optional hosted Supabase storage

Local mode needs no Supabase migration and never inserts AI characters into the legacy open-RLS character tables. To use a hosted database:

1. Run **`supabase/ai-campaigns.sql`** in your Supabase SQL editor.
2. Set these **server-only** environment values:

```dotenv
AI_STORAGE=supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-server-service-role-key
```

The new table has no public read/write policies. The server authorizes membership, projects public state and uses conditional revision updates. Private memory is not published to browser subscriptions. Existing local saves do not move automatically; keep `AI_STORAGE=local` to continue those campaigns. The Supabase adapter has contract tests but has not been verified against your hosted database.

## Development and verification

Run `npm.cmd run server` and `npm.cmd run dev` in separate terminals. Open the Vite address on port 5173; `/api` proxies to the Node server on 8787. For phone play prefer the single-server production build on 8787 so membership storage stays on one origin.

```powershell
npm.cmd test
node scripts/test-rules.mjs
node scripts/test-education.mjs
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:browser
```

The browser check launches an isolated test-only server, uses an injected fixture provider, and exercises two independent clients, both character wizards, world setup, adventure actions, a check, refresh/resume, combat and mobile layout. It never calls a paid AI API. Production has no fake-provider setting. Desktop/mobile screenshots are written to ignored `.ai-test-artifacts`.

For an already installed compatible Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path. To check live AI, configure real credentials, create a fresh party and begin an adventure; the lobby's configured indicator alone does not verify provider connectivity or billing. No real-provider smoke check was possible during implementation.

The pre-existing dependency audit reports 9 dev-chain advisories. Build warnings about broad Tailwind content scanning and a large bundle also predate this feature. They were not automatically upgraded as part of the AI gameplay change.

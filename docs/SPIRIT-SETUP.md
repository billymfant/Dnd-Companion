# Spirit of the Realm: run and deploy

## Local playtest login

Run `npm run preview:test` and open `http://localhost:5174/account`.
Test ID: `admin`. Test password: `admin`.

### Campaigns on another computer

The authored DM Helper campaigns are included in the repository. Copy your
local `public/campaign-maps/` folder to the same location in the new checkout
to bring the original map images with you. If rebuilding the folder from your
source files, use these filenames. Page numbers refer to the PDF viewer.

| Folder under `public/campaign-maps/` | Files |
| --- | --- |
| `winters-crest` | `ground.jpg`, `upper.jpg`, and `basement.jpg` |
| `dues-for-the-dead` | `24.png` and `25.png` |
| `death-house` | `8.png` |
| `frog-idol` | `8.png`, `14.png`, and `16.png` |

Scene routes and DM notes work without the original images. To bring live
session progress across, use **Export session**, then **Restore a session backup**
in the new computer’s DM Helper.

This starts a separate localhost-only preview backend and frontend, with an
example adventure and an unwritten realm. It never bypasses production Auth or
connects to the hosted database. Narration is explicitly labeled scripted until
you connect a real AI provider in `/ai-settings`. Saves are stored in gitignored
`artifacts/spirit-preview.json`. The account is a sample realm creator, not a
production administrator. Registration is disabled in this preview.

### Use real AI now

The playtest supports two API providers:

- **OpenAI API:** choose OpenAI in AI settings and enter a key privately. Test &
  connect makes one small real API call and only enables live play on success.
  The key stays in server memory, never in browser storage, logs or campaign saves.
  API usage is billed by the provider. Restarting clears the key entered in the UI.
- **Local Qwen API:** on this computer, the launcher uses the existing ComfyUI
  Python runtime and `Qwen3-VL-2B-Instruct` model. Choose Local Qwen and connect.
  No download, API key or paid request is needed. The model runs on the GPU via a
  private loopback API, with an ephemeral internal token. Stopping the playtest
  stops its model process. The launcher redirects runtime caches into `artifacts/`.

The local paths are configured in `scripts/local-model-server.py` and
`scripts/start-local-model.mjs`; machines without that installation can use OpenAI.
The banner shows the actual provider. A failed live request never silently becomes
a scripted answer. The small local model is useful for trying the loop but can
make D&D rule or continuity mistakes; use a stronger hosted model for more complex
campaigns. Local context is bounded, with saved rolling summaries and recent
events. The full transcript remains in the Story journal.

The guided Adventure view shows the current scene, suggested choices and inline
beginner guidance. Character creation guides standard-array or 27-point-buy
choices and includes a customizable banner/portrait. My character shows equipment,
inventory, explained stats, spells, features, currency and biography. Equipping
armor and shields recomputes AC; equipment respects hand occupancy. Using an item
asks the Spirit to resolve its effect. Appearance and loadout edits are scoped to
the signed-in account's own character.

If a restart invalidates the local session, the app returns to sign-in. Use the
same credentials above. Saved realms and characters are preserved.

The application now opens with Spirit of the Realm. The original PIN-based
companion is still available at `/companion`. These use separate data models;
existing campaign records are not migrated into account-based realms.

## Run locally

1. Run `npm install` (`npm.cmd install` in PowerShell if execution policy blocks npm.ps1).
2. Copy `.env.example` to `.env` if needed and set the Supabase URL and public
   publishable/anon key. Never put a service-role key or AI key in `VITE_*` variables.
3. Apply the migration below and deploy the AI function.
4. Run `npm run dev`, then open the URL printed by Vite.

## Database

In the Supabase SQL Editor for your project, run:

`supabase/migrations/202611160001_spirit_realms.sql`

Then run `supabase/migrations/202611160002_hero_customization.sql` for scoped
appearance and equipment changes, then `supabase/migrations/202611160003_character_images.sql`
for portrait and banner uploads. All three migrations can be re-run.

Alternatively, link the project with the Supabase CLI and use `supabase db push`.
The migration is additive and can be re-run. It creates `realms`, `realm_members`,
`realm_heroes`, `realm_events`, `realm_private`, `realm_ai_requests` and their RPCs.
It does not change the legacy companion's open PIN-era policies.

Realms, memberships, heroes and events are readable only by authenticated members.
Writes use scoped RPCs; direct client writes are denied. Private memory and request
leases are accessible only to the server. The database serializes joins, checks
capacity, serializes AI requests, and atomically saves completed turns. Resource
updates ignore absent characters. Failed AI calls do not append partial turns.

## Accounts

In Supabase Authentication:

- Enable the Email provider and configure email confirmation as desired.
- Set Site URL to your frontend origin.
- Add local and deployed `/account` URLs to the redirect allowlist, for example
  `http://localhost:5173/account` and `https://your-host/account`.
- Configure email delivery for confirmation and password-reset emails before
  opening registration publicly. The app supports both flows.

An account owns one hero per realm. Invite codes grant membership, not an account
session. Realms have 1–8 places, including the creator. Players joining a draft
realm see a waiting room and the questions, and proceed when generation completes.

## AI dungeon master

Use the Supabase CLI from the repository root (after `supabase login` and
`supabase link --project-ref YOUR_PROJECT_REF`):

```text
supabase secrets set --env-file .env.spirit.local
supabase functions deploy spirit
```

Create the gitignored `.env.spirit.local` on your own machine with:

```dotenv
OPENAI_API_KEY=your-server-side-api-key
OPENAI_MODEL=gpt-4.1-mini
```

Choose a model supporting Responses structured outputs. The default is
`gpt-4.1-mini`. Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
inside deployed functions. Do not add them to the frontend. The function verifies
every caller with `auth.getUser`, then verifies realm membership in a service-only
RPC. `verify_jwt=false` in config.toml disables the legacy gateway check, not the
function's own authentication. Anonymous requests return 401.

Generation and turns use validated JSON schemas. The Spirit gets recent events,
the rolling public recap, full world state, private memory, active party and sheets.
Character assistance receives only public world data and the requesting player's
build; it never receives the private memory. Dice rolls are generated server-side.
There is a per-account hourly request limit, including failed retries.

The frontend never fabricates AI responses if setup is missing. It shows an error
and lets the player retry. Completed request IDs prevent duplicate turns after a
lost response. A crashed request lease expires after 150 seconds.

## Frontend hosting

Run `npm run build` and deploy `dist/` to a static web host. Configure history
fallback so `/account`, `/realms`, `/realm/:id`, and legacy routes serve index.html.
Set the two public Supabase environment variables during the build. The AI endpoint
is the `spirit` Edge Function in that same Supabase project. Use HTTPS in production.

## Rules support and current limits

- **2014 5e:** existing detailed twelve-class builder with races, backgrounds,
  ability methods, skills, subclasses and spells. Draft choices are cached on the
  current device; the completed sheet is stored in the account's realm.
- **2024 5e:** separate level-one SRD starter with twelve classes, nine SRD species,
  four SRD backgrounds, guided standard-array or 27-point-buy abilities and
  background +2/+1 boosts. Includes class skills, recorded spell selections,
  spell-slot totals, suggested equipment and uploaded portraits and banners. HP and
  equipment AC are derived. Species lineages, origin-feat spell selections and
  advanced class features still need review with the Spirit. Spell names are
  recorded rather than exhaustively validated. This is not a complete 2024 engine.
- **Story Mode:** concept, strengths, weakness and backstory; no 5e stat requirements.
- The Spirit updates HP, inventory and conditions on sheets and keeps quests,
  NPCs, shared inventory and combat notes in structured campaign state. Spell-slot
  spending, tactical initiative and level-up for the new realm system are not
  automated yet. Equipment changes do recompute AC, use canonical SRD armor
  values, and respect one/two-handed occupancy. Legacy companion tools still have
  their own progression rules.
- Presence is approximate (heartbeat every 35 seconds, expires after two minutes).
  Closing a disconnected tab may briefly leave it marked present. Inactive heroes
  are excluded from AI resource changes once presence expires.
- Draft questionnaire answers save when advancing, going back, or clicking Save
  progress. Unsaved typing is not synced. Character drafts are device-local until
  completion. Completed characters and all completed turns are stored in Supabase.
- The group discusses on Discord. There is no voice capture or Discord integration.
- No paid books or all published character options are bundled.

SRD references: [2014 SRD 5.1](https://www.dndbeyond.com/srd) and
[SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf).
API implementation follows [Supabase auth guidance](https://supabase.com/docs/guides/functions/auth-legacy-jwt)
and [Responses structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs).

## Verification

```text
npm test
npm run build
npm run dev
npm run test:ui
```

`test-realm-db.mjs` runs the actual SQL migration twice inside ephemeral PGlite
Postgres and verifies RLS, capacity, leases, retry behavior, atomic saves and absent
player protection. It never connects to a hosted database. `test:ui` uses Playwright
with all Supabase requests intercepted, so it creates no accounts and incurs no AI
charges. It uses installed Chrome by default; set `PLAYWRIGHT_CHANNEL=msedge` to use
Edge. Screenshots go to gitignored `artifacts/spirit/`.

`test-spirit-service.mjs` executes the actual Edge handler with intercepted
transports and verifies authentication, request limits, generation, server dice,
secret isolation during assistance, lease propagation and error recovery. The
database tests also fence off expired workers after a retry with the same request
ID. Long build text and portraits are removed from browser assistance requests.

`test-character.mjs` covers point buy, immutable presentation changes, canonical
equipment and both customization RPCs in Postgres. `test-preview-live-ai.mjs`
covers provider connection, bounded context, private memory, boundary-aware
assistance, concurrency and failed-call atomicity with mocked model responses.

With the playtest running, `node scripts/test-preview-ui.mjs` verifies the real
local API, scene suggestions, saved appearance/equipment and mobile layout.
`node scripts/test-stale-preview-session.mjs` checks session recovery. The opt-in
`node scripts/test-local-ai-ui.mjs` performs actual local Qwen inference, saves a
turn in the sample campaign and verifies reload continuity. It makes no paid calls.

Passing local checks does not verify cloud deployment. After deployment, create two
real test accounts, create and join one realm, complete all ten questions, generate,
build each hero, and confirm a turn is visible in both browsers. Sign out and back
in to verify continuity. Confirm the browser's network responses never include
`realm_private.memory` or the AI key. Do not publish seeded test data as a real game.

# Optimization analysis · 2 December 2026

Scope: the whole repository at commit `55d586d`, checked out at
`D:\apps\DND_ULTIMATE\Dnd-Companion`. Nothing in the app was changed.

How this was produced:

- **Run on this machine:** `npm ci`, `npm run build`, `npm test`, `npm audit`,
  and the rules bugs marked "ran" in section 4.
- **Read from the code, not run:** everything else. Three read-only audits
  covered backend and security, frontend, and UX/accessibility. The live
  Supabase project was not queried and nothing was opened in a browser.

---

## 1. The short version

The app is four products in one repository, built in successive pivots, and
they do not share a character model, a login, or a visual system. Most of the
problems below are consequences of that.

| Product | Route | State |
|---|---|---|
| Legacy realtime Companion (PIN login, DM dashboard, combat) | `/campaign-login`, `/dm`, `/player`, `/create` | Works, but has no link from the home screen, and its database is open to the internet |
| Spirit of the Realm (AI dungeon master) | `/realms`, `/realm/:id` | Best-engineered backend; reachable only through an unstyled text link; never deployed to the cloud |
| Academy | `/academy` | Local only, works |
| Companion library + DM Helper | `/companion`, `/dm-helper` | Local only (localStorage / IndexedDB) |

Three things matter most:

1. **The legacy Supabase tables are world-readable and world-writable.** This
   is live today if the hosted project is still up. Fix or shut it off first.
2. **The product needs one spine.** Pick the AI dungeon master as the core, with
   one character model, one builder, one sheet, one login and one design
   system. The Academy and the DM tools become modes of it.
3. **The AI turn loop is the product, and it is the weakest part to play.**
   A turn is one blocking request of up to 110 seconds with no streaming, the
   model rewrites all memory every turn, and the model invents the mechanics.

---

## 2. Baseline measurements

| Check | Result |
|---|---|
| `npm run build` | Passes. Main chunk 398 kB (116 kB gzip); `index.css` 68.5 kB |
| Scene images | 5.7 MB in 7 files, including a 2.9 MB PNG |
| `npm test` | **Fails on this machine** at `scripts/test-spirit-service.mjs`. The 33 node tests and both database suites before it pass |
| `test-rules.mjs`, `test-education.mjs` (run separately) | 48 and 72 pass |
| `npm audit` | 9 advisories (6 high, 3 moderate), including react-router; `npm audit fix` is offered without `--force` |
| Git | 4,359 tracked files, of which 4,128 are `.claude/skills` |

Why the test fails: the checkout has CRLF line endings (`core.autocrlf=true`,
no `.gitattributes`). The test strips imports with `/^import .*\n/gm`, and `.`
does not match `\r`, so the imports survive and esbuild turns them into
`require()`. Because the `npm test` script chains with `&&`, the two suites
after it never run. Fix: add `.gitattributes` with `* text=auto eol=lf`, and
make the regex tolerate `\r?\n`.

---

## 3. Security and data (do first)

### Critical

- **Legacy tables are open to anyone.** `supabase/schema.sql:112-123` grants
  `for all to anon using (true)` on `sessions`, `characters`, `combat`,
  `dice_rolls`, `notes` and `lore_entries`. The project URL and publishable key
  are committed in `docs/PROJECT-MAP.md` and `docs/PROJECT-STATUS.md`. Anyone
  can read every DM PIN, join code and character PIN in plain text, read
  DM-only notes and unrevealed lore, and delete whole campaigns.
- **The `avatars` storage bucket** lets anonymous users upload, overwrite,
  delete and list any file (`schema.sql:158-161`), with no type or size limit.

### High

- Legacy login runs in the browser. `src/lib/auth.js` selects the full session
  row, so every player's browser receives `dm_pin` and stores it in
  localStorage. The DM role is a localStorage value.
- In the AI backend, hero sheets are sent to the model whole. A member can save
  up to 400 kB of arbitrary JSON in a sheet, which then rides along on every
  turn anyone in the realm takes: a cost and prompt-injection route. The local
  preview backend already has the fix (`compactHero` in
  `scripts/lib/live-ai.mjs`); the Edge Function does not use it.
- Sheets are client-authoritative. The server accepts any level, AC, ability
  scores and up to 1000 max HP.
- No per-realm or global AI budget. Sign-ups are open and each user can own 20
  realms at 120 requests an hour.

### Medium

- A third-party adventure ("Lost in the High Forest", text plus six page
  scans) is committed under `scripts/` to a GitHub repository. The project's
  own plan says to check redistribution terms first. Confirm the licence or
  remove it from history.
- `vite.config.js` sets `host: true` and proxies `/__preview` with the Origin
  header stripped. If the preview backend is running, anyone on the same Wi-Fi
  can sign in with `admin` / `admin` and spend the connected API key.
- A signed-in Spirit account probably breaks the legacy Companion, because the
  legacy policies cover only the `anon` role and both share one client. This is
  inferred from the policies, not reproduced.

What is sound: Edge Function authorization, realm membership RLS, private DM
memory isolation, and the turn lock (lease with fencing token, atomic commit,
idempotent retries).

---

## 4. Correctness bugs

### Data loss

- **HP reverts.** Damage and healing write only the flat `current_hp` column
  (`src/pages/PlayerView.jsx:45`, `src/lib/combat.js:88`). The next inventory,
  condition or coin change writes the stale `sheet.hp.current` back over it
  (`src/lib/characters.js:28,43,81`).
- **Whole-sheet overwrites.** Every sheet edit writes the full JSON from the
  browser's cached copy, so a DM and a player editing at once lose one side.
  The combat tracker does the same with the combatants array.
- **Realtime channel collision.** `useRealtimeList` and `useRealtimeRow` use
  fixed channel names. Switching DM tabs from Party to Combat reuses a channel
  that is still closing, so the new tab can stop receiving live updates. This
  comes from reading realtime-js 2.108.1, not from reproducing it.

### Rules engine (`src/lib/rules.js`, 2014 path)

| Bug | Evidence |
|---|---|
| Level-up resets AC to unarmored: chain mail 16 becomes 11 | ran |
| Level-up wipes the subclass just chosen | ran |
| Constitution increases are not retroactive: fighter at level 4 gets 37 HP, should be 40 | ran |
| Monk Unarmored Defense applies while holding a shield | read |
| No level cap; level 21 and above is allowed | read |
| Level-up never offers new spells | read |

Proficiency bonus, point buy, standard array, slot tables and the 2024 level-1
maths were checked and are correct.

### Other

- `CreateCharacter.jsx:137-148` calls `navigate()` during render and returns
  before two hooks.
- Legacy components swallow errors: a network failure shows "This character no
  longer exists", and notes can stay on "Loading…" forever.
- A 2024-shape sheet from the Companion library is inserted into the legacy
  table with no adapter, so the player view shows a sheet with no skills,
  inventory or level-up.

---

## 5. Architecture

Parallel implementations that should each become one:

| Concern | Today |
|---|---|
| Character builders | 3 live (`CreateCharacter`, `GuidedBuilder`, `CharacterForm`) and 1 dead (`StarterBuilder`) |
| Sheet models | 3 incompatible shapes (`rules.js`, `realm/model.js`, flat columns) |
| Sheet views | 3 (`PlayerView`, `HeroWorkbench`, `CompanionSheetPages`) |
| Rules code | 2 AC functions, 2 point-buy tables, ability modifier inlined in 6+ files; equip rules also duplicated in plpgsql |
| Login | Supabase Auth and browser-side PIN |
| AI backend | Edge Function and local preview server, sharing only the schemas. Prompt, context building and commit logic have drifted |
| Storage | Supabase, localStorage and IndexedDB, depending on the area |

Dead or orphaned: `src/realm/Adventure.jsx`, `src/realm/StarterBuilder.jsx`,
`GateArt` and the `.sr-menu` / `.sr-splash` styles, and the routes
`/campaign-login` and `/companion/character/:id/join` (no inbound links, so the
combat tracker, dice, codex and Greywake map are reachable only by typed URL).

Maintainability:

- `src/realm` packs whole components into single lines of 3–6 kB. Diffs and
  blame are unusable.
- No ESLint, Prettier or type checking. No component or hook tests. Sixteen
  Playwright scripts are not in CI.
- `CLAUDE.md` still describes the June product and an `F:\` path.
- 4,128 of 4,359 tracked files are skills (53 MB). Almost none apply to this
  app, and they slow every clone.

---

## 6. The AI dungeon master

How a turn works now: the browser sends the action, the server locks the realm,
loads everything, optionally rolls one d20, makes one non-streaming call
(default `gpt-4.1-mini`, strict JSON schema, 6000 output tokens), validates the
result and commits it atomically.

What holds it back:

| Problem | Effect |
|---|---|
| No streaming; one static "Writing the next moment…" line | 5–55 s of dead air; other players see nothing pending |
| The model re-emits the full summary, private memory and world state every turn | Slow and expensive; memory drifts; hitting the output cap fails the turn |
| Context is a raw dump (answers sent twice, 40 unclipped events, whole hero rows) | Cost grows with every session |
| The player ticks a box to roll; one d20 per turn; the model invents damage | Mechanics are not trustworthy, against the project's own rule that code owns mechanics |
| No state history | A bad or injected turn cannot be rolled back |
| No turn order | Whoever sends first acts |
| Build questions take the same lock as turns | Asking for help blocks play |
| No AI provider is configured; the local 2B model takes about 55 s | Nobody can play the real product today |

Target design:

1. **Two-step turn.** A fast, small call classifies the action and decides
   whether a check is needed (ability, DC, advantage). The server rolls and
   resolves with the rules engine. A second, streamed call narrates the known
   outcome.
2. **Tools instead of full-state rewrite.** The model calls bounded operations
   (`damage`, `give_item`, `add_condition`, `advance_quest`, `move_scene`,
   `remember`). State becomes a versioned event log that can be undone.
3. **Layered memory.** Fixed world bible, per-session summaries written at
   session end, append-only private facts, and the last few turns verbatim. Put
   the stable parts first so provider prompt caching applies.
4. **Provider adapter.** One interface in `supabase/functions/_shared`, used by
   both backends, so the model is a configuration choice. Choose the hosted
   model by playtesting narration quality and latency.
5. **Shared pending state.** Broadcast "Mira acted, the Spirit is writing" to
   the whole table over Realtime, and use Realtime Presence instead of the
   35-second heartbeat that currently makes every member refetch everything.

---

## 7. Performance

| Item | Now | Fix |
|---|---|---|
| Main chunk | 398 kB; supabase-js loads on the home page | Dynamic-import the client; split vendor chunks |
| Global CSS | `spirit.css` + `guided.css` on every route | Route-split after the token merge |
| Scene images | 5.7 MB, no dimensions, no lazy loading | AVIF/WebP at about 1600 px, roughly 150 kB each |
| Font | Render-blocking Google Fonts request | Self-host and preload Cinzel |
| Realm refresh | 4 queries with `select *` on every event and every 35 s, including base64 portraits (up to ~270 kB per hero) | Images to Storage; apply realtime payloads; Presence |
| Legacy replication | `replica identity full` sends the whole sheet on every HP tick | Narrow the payload |
| Indexes | None on `session_id` in five tables | Add them, plus unique `session_id` on `combat` and `notes` |
| Offline | No manifest or service worker; 2014 casters need the Open5e API to finish creation | PWA shell; bundle SRD spells |

---

## 8. UX, design and accessibility

### Design system

There are four palettes: evergreen/copper (`sr-*`), blue-black/gold/blood
(Tailwind theme), purple-brown (story map) and a second green (forest scenes).
`DESIGN.md` describes only the first.

- The home screen is three identical tiles under "D&D Companion", which
  `PRODUCT.md` rules out. The designed opening gate exists but is never
  rendered.
- The default ruleset (5e 2014) drops the player from the evergreen realm into
  the gold-and-black legacy wizard.
- The unlayered `.sr-app` rules override Tailwind utilities, which is why the
  "AI realms" link, the main entry to the core product, renders as plain text.
- 97 font-size declarations are 11 px or smaller, including 13 at 7 px.
- Contrast failures: error text in blood red (2.3–2.5:1), the Heal button
  (2.8:1), input and button borders (1.1–1.4:1).

### First run

A beginner needs about 24–26 screens and two AI waits before the first turn:
find the text link, create an account, create a realm, answer ten mandatory
questions, wait for generation, then complete an 8–11 step builder. Friends who
join see a passive waiting page.

Naming collides: "Spirit of the Realm" is the brand, the Academy card and the
AI DM. "Companion" is the app title and the character library. Realm, campaign,
session and run are used interchangeably.

### Accessibility

- `Modal` has no dialog role, focus trap or focus restore.
- `focus:outline-none` with no replacement in 13 files; legacy routes have no
  visible focus.
- Touch targets under 44 px: info tips (16 px), combat buttons (28 px), map
  pins (34 px), suggestion chips (37 px).
- Tabs are `aria-pressed` buttons; no skip link; emoji used as icons.
- On phones the adventure hides the current objective and party presence.
- Destructive actions use `window.confirm` or nothing; saved characters cannot
  be deleted at all.

---

## 9. Recommended build order

### Phase 0 · Stop the bleeding (about a day)

1. Close anonymous access to the legacy tables and the avatars bucket. If the
   legacy Companion is being retired (recommended), revoke access outright
   instead of rewriting its login.
2. Rotate the join codes and PINs that were exposed.
3. Add `.gitattributes`, fix the test regex, run `npm audit fix`.
4. Resolve the adventure module's licence or remove it.
5. Remove `host: true` from the preview configuration, or bind the proxy to
   loopback.

### Phase 1 · One spine

1. One canonical character model in a `core/` package: schema, derive function,
   one AC / modifier / point-buy implementation, adapters for old saves. Fix
   the six rules bugs here, test first.
2. One builder (the guided one, for all rulesets) and one sheet view.
3. One login (Supabase Auth). Companion library and DM Helper stay usable
   offline and sync when signed in.
4. Delete dead code. Port the legacy pieces worth keeping (combat tracker, dice
   log, codex reveal) onto the realm model as DM tools.
5. ESLint, Prettier, reformat `src/realm`, add TypeScript checking to `core/`
   first, put every test in CI.

### Phase 2 · The AI turn loop

Section 6, in that order: shared backend module, compact context, deterministic
checks, tool-based state, streaming, layered memory, budgets.

### Phase 3 · Experience

1. One token set in `@theme`, with `sr-*` in a layer below utilities. Type
   scale with a 12 px floor and 16 px body on phones.
2. Home becomes the gate: one primary action ("Play" or "Continue <realm>") and
   three plain rows for Learn, Characters and Run a table.
3. Quick start: three questions or "let the Spirit decide", with a default
   beginner ruleset. First turn within about five minutes.
4. Realm dashboard, sheet and scene-first adventure from the November handoff,
   with a sticky composer and bottom tabs on phones.
5. Accessible primitives: Dialog, Tabs, Popover, inline confirm with undo, an
   SVG icon set.

### Phase 4 · Ship

Hosted deployment (migrations, Edge Function, Auth redirects), images in
Storage, PWA shell, error monitoring, and a real two-browser end-to-end test in
CI against a local Supabase.

---

## 10. Skills from `D:\apps\YLIKO`

The folder holds three collections. Two are already installed in this Claude
Code setup; the third is a link list.

| Collection | Use here |
|---|---|
| `superpowers-main` | `brainstorming` and `writing-plans` before each phase; `test-driven-development` for the rules engine and the AI turn contract; `systematic-debugging` for the HP revert and realtime collision; `verification-before-completion` before every "done"; `subagent-driven-development` for the Phase 1 refactor |
| `ui-ux-pro-max-skill-main` | `ui-ux-pro-max` and `design-system` for the token merge, type scale and accessible primitives in Phase 3. Its "Gaming" palette (neon purple) and glass styles contradict `DESIGN.md` and should be ignored; its dark-mode and reading-app guidance fits |
| `awesome-claude-skills-main` | A README of links only. Nothing to install from it |

The repository's own `.claude/skills` folder (313 skills, 4,128 files) should
be cut to the handful this project uses, or moved out of the repository.

---

## 11. Decision and Phase 0 status (updated 2 December, later the same day)

**Decision from the owner:** the DM Helper is a required core of the app. The
owner is a new DM running games for friends. They want to give the app premade
campaigns and have the AI break each one down, analyse it and help scene by
scene at the table. This is the human-DM direction, with the AI as the DM's
assistant; the AI-as-dungeon-master mode is no longer the assumed centre.

What that changes in this document:

- Section 6's turn loop becomes secondary. The primary AI work is a campaign
  ingestion pipeline (source file → scenes, NPCs, encounters, clues, handouts,
  with page references) and a per-scene assistant for the DM.
- Phase 1's single character model and login still apply. The legacy combat
  tracker, dice log and codex are now worth keeping, rebuilt on that model.
- DM-only content must never reach player devices, so the campaign package
  needs a public/private split from the start.

**Phase 0 done:**

- The hosted Supabase project `zpdqpwouzebsazfzubge` no longer resolves in DNS,
  so the open tables are not currently exposed and there are no codes to
  rotate. `supabase/schema.sql` now carries a warning not to apply it as it
  stands.
- `scripts/test-spirit-service.mjs` tolerates CRLF; `.gitattributes` added.
  `npm test` now runs to the end and passes.
- `npm audit fix` applied: 9 advisories down to 4. The remaining four need
  breaking upgrades (Vite 8, React Router 7) and are left for Phase 1.
- The `/__preview` dev proxy now answers only this computer; phones on the
  Wi-Fi can still load the app itself.

**Phase 0 still open:** the licence of the committed "Lost in the High Forest"
module (owner's decision), and these changes are not committed yet.

The original options, kept for reference:

- **Recommended: the AI dungeon master is the product.** Academy becomes its
  onboarding, the character library its roster, and the DM tools an optional
  "human DM" mode on the same model. The legacy PIN Companion is retired.
- **Alternative: a human-DM table companion is the product,** with the AI as an
  assistant. Then the legacy realtime features are the core and must be rebuilt
  on Supabase Auth, and the AI work in section 6 shrinks.

## 12. Build pass, 2 December 2026

Done and verified (`npm run build`, `npm test`, three browser walk-throughs):

- **Design:** one palette in `src/index.css`; realm styles in `@layer sr`; contrast and 12px type floor; global focus ring; new home screen; accessible Modal, InfoTip and NumberStepper; scene images 5.7 MB to 1.3 MB; Cinzel self-hosted; main bundle 398 kB to 196 kB.
- **Rules engine:** the seven level-up bugs in section 3 fixed with 178 checks (`scripts/test-rules-levelup.mjs`); one armor-class formula and one point-buy table.
- **Run a game:** dice tray, initiative tracker started from an encounter, clue and reward checklists, party from saved characters.
- **Characters:** delete, duplicate, import/export, table tracker, repaired drafts, 24 premades checked through the engine.
- **Learn to play:** 13 player lessons, 7 Dungeon Master lessons, interactive exercises.

Still open:

- First real Claude import (needs `ANTHROPIC_API_KEY` in `.env`); OpenAI is not wired into the DM Helper.
- Premades are level 1 only; the 2024 model does not go higher. The built-in High Forest example expects level 6.
- Builder sheets have no attack line or languages; some feature text still mentions "the Spirit".
- Legacy realtime pages and AI realms are untested without a cloud project; `src/lib/characters.js` data-loss bugs (section 3) remain there.
- No ESLint/Prettier; Vite 8 and React Router 7 upgrades; no offline install (PWA).
- Licence of the bundled "Lost in the High Forest" text and art.

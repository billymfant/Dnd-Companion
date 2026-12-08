# Spirit of the Realm — Project Guide (read this first)

A D&D app for one new Dungeon Master running in-person games for friends. It runs on the owner's
computer and saves in the browser. Three areas:

- **Run a game** (`/dm-helper`) — the core. Import an adventure PDF, get an AI breakdown per scene,
  run sessions with dice, an initiative tracker, clue checklists and an "ask the helper" box.
- **Characters** (`/companion`) — library, guided builder, 24 premades, table tracker, print, import/export.
- **Learn to play** (`/academy`) — player lessons and a Dungeon Master track.

Current state and history: `docs/OPTIMIZATION-ANALYSIS-2026-12-02.md`, `docs/DM-HELPER-AI.md`.
Design intent: `PRODUCT.md`, `DESIGN.md`. Repo: https://github.com/billymfant/Dnd-Companion

## Rules
- **Keep all artifacts in-app:** every plan/spec/doc goes in this repo's `docs\`, never in
  `C:\Users\...\.claude`. The owner works from Windows Explorer and can't see out-of-tree files.
- **Secrets:** never use or commit a secret key; never ask for a key in chat. Keys go in `.env`
  (gitignored): `ANTHROPIC_API_KEY` for the DM Helper, optional `VITE_SUPABASE_*` for the cloud parts.
- **No generated appearance controls** for characters (hair, skin, clothing, palette). Uploaded
  portrait/banner only.
- **Deterministic code owns mechanics;** AI interprets and narrates within validated state.
- Do not apply `supabase/schema.sql` to an internet-facing project as-is (see its header).

## Run & test
```
npm install
npm run dev      # http://localhost:5173  (or double-click "Start Spirit of the Realm.cmd")
npm run build
npm test         # all node tests; no network, no paid calls
node scripts/e2e-dm-campaigns.mjs       # browser walk-through, own server, fake AI
node scripts/test-academy-e2e.mjs       # needs the dev server running
node scripts/test-companion-e2e.mjs     # needs the dev server running
```
Playwright: `npx playwright install chromium` once. Shell is PowerShell; Git Bash also works.

## Stack
React 18 · Vite 5 · Tailwind v4 · React Router 6 · Zustand 4 · `@anthropic-ai/sdk` (server side
only) · `@supabase/supabase-js` (optional, lazy-loaded).

## Map
- `server/dm/` — local API mounted into Vite (`/api/dm/*`, loopback only): PDF store in
  `campaign-library/` (gitignored), two-pass breakdown, Claude client, schemas and prompts.
- `src/dm/` — DM Helper UI and logic: campaign library, imported runs, dice, combat tracker, party
  import from saved characters. Table rooms (needs Supabase): `rooms.js` (calls and pure helpers),
  `useTableRoom.js` (the DM's room polling), `RoomPanel.jsx` (Party tab: invite, members, offers).
  A run may carry `roomId`, the table room it plays with.
- `src/pages/TableRoom.jsx` — the player side of a table room: `/tables`, `/tables/join#<token>`,
  `/tables/:id` (lobby, my hero, table view).
- `src/pages/` — `DMHelper`, `Companion` (+ `companion-library.js`), `Academy`, legacy pages.
- `src/realm/` — home (`Landing.jsx`), shared header, guided builder, 2024 starter model
  (`model.js`, `character.js`), and the optional AI realm screens.
- `src/lib/rules.js` + `src/data/srd/` — 2014 rules engine (creation, level-up). `src/lib/dnd.js`
  holds the single armor-class and modifier formulas.
- `src/data/class-paths/` — the class constellation planner (`/companion/constellation/:classKey`,
  `src/pages/ClassConstellation.jsx`): one 2024-rules data file per class, read through `shape.js`.
  `npm test` checks every class, subclass and level (`scripts/test-class-paths.mjs`).
- `src/index.css` — the one colour/type token source (`@theme`). `src/realm/*.css` sit in
  `@layer sr`, below Tailwind utilities. Use token utilities (`bg-panel`, `text-gold`,
  `border-panel-2`, `text-muted`); never hard-code colours.
- `src/lib/supabase-config.js` — cloud flags without loading the client. Nothing imported
  statically by `src/App.jsx` may import `src/lib/supabase.js`.

## Storage keys (localStorage)
- `dnd-companion:local-characters:v1` — `[{ id, sheet, createdAt?, updatedAt? }]`
- `dm-helper:imported-runs:v1`, `dm-helper:runs:v1:<owner>` — DM sessions

## Optional / legacy
The AI realms (`/realms`) and the realtime PIN companion (`/dm`, `/player`) need a Supabase project;
the original one no longer exists. They are hidden when no cloud is configured.

# Project Status & Resume Guide

**Start here for the next session:** [16 November handoff](HANDOFF-2026-11-16.md).
It records current setup, verification, local-model limitations, image uploads,
and the proposed TableForge-inspired design work for 17 November.

## Spirit of the Realm · 2026-11-16

### Guided play and live local AI update

The Adventure page now focuses on a single illustrated current scene and
contextual choices. Full history lives in Story journal. Beginner guidance explains
the play loop, dice and modifiers, and contextual AI help sees the player's draft
choices and the realm's boundaries. The guided 2024 builder includes point buy,
skills, starter spells/equipment and custom banner/portrait controls. My character
is an inventory workbench with canonical armor AC, hand occupancy, appearance,
currency, features and spells. A second migration adds scoped own-character edits;
a third adds uploaded portraits/banners. Generated appearance controls were removed.

Local playtest `/ai-settings` supports private OpenAI API connection and a real
local Qwen API using the user's existing ComfyUI Qwen3-VL-2B model. Actual local
inference, turn persistence and browser reload were verified; no hosted API was
charged. The launcher owns and stops its model process. API keys entered in the UI
are memory-only. The larger hosted multiplayer deployment remains pending.

Run `npm run preview:test`, open `http://localhost:5174/account`, then use
`admin@spirit.local` / `RealmPreview!2026`. Reconnect an AI provider after a server
restart. Sample saves remain on this computer.

The default app is now the Spirit of the Realm account and AI campaign flow.
The original companion remains at `/companion`. New code includes account forms,
secure realm membership for 1–8 players, ten saved world-building questions,
separate character paths for 2014, 2024 SRD starters and Story Mode, AI assistance,
shared text adventures, server dice, private DM memory and saved public recaps.
Players discuss on Discord; there is no in-app voice.

**Cloud activation is pending.** Apply the new realm SQL migration, deploy the
`spirit` Edge Function with a server AI key, and configure Auth redirect URLs.
See [SPIRIT-SETUP.md](SPIRIT-SETUP.md) for exact steps and automation limits.
Local `npm test`, production build and browser flows are verified. The SQL
suite runs actual Postgres in PGlite, including RLS and nonce-based request leases;
the Edge handler is tested with intercepted transports. A real local Qwen turn
was also verified, taking about 55 seconds. No paid hosted AI calls or new cloud
accounts were created during verification.

The 2024 path currently builds starter stats and finishes advanced choices through
the Spirit. It is not yet a complete automated 2024 rules engine. New realm play
automates HP, inventory and conditions; other progression is recorded narratively.

## Original companion status (archived context)

**Last updated:** 2026-06-14 · **Repo:** https://github.com/billymfant/Dnd-Companion

## Where we are
All planned work is **built and verified**:
- **Phases 1–9** (login, DM dashboard, player sheet, realtime combat, dice, rules lookup, notes, polish).
- **Self-service character lifecycle, stages S1–S7** (see
  `docs/plans/2026-06-14-character-lifecycle-implementation-plan.md`):
  - S1 accounts (join code = password) · S2 creation wizard + rules engine ·
    S3 caster subclass/spells · S4 level-up 2→20 · S5 inventory & combat state ·
    S6 avatars (gallery + upload) · S7 integration & polish.
- **Beginner Education Layer (5e 2014)** + **Campaign Codex** (DM authors private lore → 👁 reveal to
  the read-only player Journal, live via Realtime). Codex migration is applied to the shared Supabase
  project. See `docs/ROADMAP.md`.

**Verification:** `node scripts/test-rules.mjs` = 48 unit checks; the `scripts/e2e-*.mjs`
suite (~88 checks) is green; `npm run build` clean.

## Resuming on another computer
1. `git clone https://github.com/billymfant/Dnd-Companion.git`
   - **Important:** clone/keep it in a folder path **without an `&`** (it breaks npm's Windows
     script runner). On Windows, `cd` into the repo before running npm/node.
2. `npm install`
3. **Create `.env`** (it's gitignored, so it won't be in the clone). Copy `.env.example` → `.env`
   and fill in:
   ```
   VITE_SUPABASE_URL=https://zpdqpwouzebsazfzubge.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_3M72qDzExid-FZI0AQ3YVA_n8O9jH06
   ```
   (The anon/`publishable` key is a public client key — fine to copy around. Never use the secret key.)
4. `npm run dev` → open the printed `http://localhost:5173` (the Network URL is for phones on Wi-Fi).
5. (Optional, for e2e tests) `npm install playwright --no-save && npx playwright install chromium`.

**No database setup needed** on the new machine — both computers talk to the *same* hosted Supabase
project, and its schema/migration is already applied (join_code, `sheet` columns, `avatars` bucket).

## Demo logins
- Player: **Thrain** / `1234` (legacy demo char — basic sheet only).
- DM: blank name / `9999`.
- New full character: any new name + campaign code **`mithral`** → runs the creation wizard.
  (The lifecycle panels — Level Up, Inventory, Combat State, Portrait, Spellbook — only show for
  characters built with the wizard.)

## Daily git workflow
- **Start of session:** `git pull`
- **End of session:** `git add -A && git commit -m "…" && git push`
- CI (`.github/workflows/ci.yml`) runs build + rules unit checks on every push (see the Actions tab).

## Testing
```
node scripts/test-rules.mjs        # pure unit checks (no server/DB needed)
# e2e (need the dev server running + Supabase reachable):
node scripts/e2e-create.mjs        # creation wizard, etc. — see README for the full list
```

## Possible next steps (not yet done)
- Repo **description + topics** (needs `gh auth login`, then I can set them).
- Optional richer seeded demo character (a pre-built caster) so login shows all features without building one.
- Learning **new spells on level-up** for known casters (S4 currently scales slots; spell-picking on
  level-up was deferred — add a spells section to `LevelUpWizard`).
- Gate the player **Level Up** button behind a DM "grant level" action (currently always available).
- Wire player conditions/temp-HP into the DM combat tracker's initiative view.

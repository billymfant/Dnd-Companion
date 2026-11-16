# Execution ledger — docs/plans/2026-11-16-ai-dm-implementation.md

Design approved by user: “lets proceed”.
Execution: inline, continuing authorized implementation without another process approval.
Pre-flight: Tasks 1–4 share the campaign document, capability projection and command API; exact interfaces are recorded in the plan. Provider returns only protocol-validated proposals; mechanics are server-owned.
Ruling: work in the current feature checkout (feat/ruleset-2024), preserving user ZIP/handoff and prior branch changes. No worktree is created; user requested implementation in this workspace and .git is read-only in the managed permissions.
Ruling: default to durable local server storage, with optional Supabase CAS adapter. This permits a usable LAN setup without external database administration; local storage supports one server process and requires backups. AI characters live entirely inside protected campaign documents, avoiding the legacy open-RLS tables.
Ruling: retain existing wizard and derive server-side from choices, force 2014 in AI mode. Character sheets in AI mode are read-only initially; mechanical changes flow through supported game commands.
Baseline: prior turn verified production build, 48 rules checks and 75 education checks. Existing CSS/bundle warnings remain.

Task 1: complete — 3 campaign tests passed, covering disk restart/CAS, capability projection, manipulated builds. AI characters are isolated from legacy tables.
Task 2: complete — 9 engine/provider tests passed, including lease expiry, concurrent actions, no duplicate roll, failed proposal rollback, retry and combat.
Task 3: complete — HTTP boundary test passed (origin/auth/body bounds/static boundary); optional Supabase insert fixture exposed empty 201 response parsing and is being corrected with a RED regression test.
Task 4: complete — production build and two-browser scenario passed. Host/guest created characters through real wizard, saved world questions, shared text/checks/combat and resumed after reload. Desktop/mobile PNGs inspected. No runtime errors or mobile horizontal overflow.
Ruling: first combat slice uses explicit basic starter attack profiles, downed characters skip turns, and host-triggered recovery rests restore HP outside combat. Full spell effects, class-feature automation, death-save rules and leveling remain future work and must be disclosed in UI/launch guide. This trades comprehensive 5e simulation for an immediately playable first adventure.
Validation limits: browser scenario uses only an injected test provider (tests/serve-browser.mjs). Production has no fake-provider switch. Live narration is unverified until a real key/model is configured. Hosted Supabase is tested at the REST contract boundary, not against the user's database.

Task 5: complete — launch guide at docs/AI-DM-SETUP.md; README entry; CI now uses Node 24 and runs AI/education checks. Production server is running on localhost:8787 in local mode, health reports aiConfigured:false. Existing .env was not changed and no shared database was mutated.
Final review: fresh reviewer found 3 Important issues and no Critical issues. All fixed with failing regression tests before changes: replayed completed commands no longer bump revisions; cancellation has a persisted receipt and targets one operation; /classic serves the client shell on direct requests. Further regression verifies a failed retry can be attempted again using the same browser command ID.
Final checks: 17/17 Node tests; 48/48 legacy rules; 75/75 education; production build succeeds; two-browser scenario passes after the review fixes; desktop/mobile entry and adventure screenshots visually inspected; git diff --check clean.
Final: Ruling: review exclusions for live provider, hosted Supabase, filesystem power loss and exhaustive device/accessibility coverage remain explicit validation limits in the setup guide, not claims of verified behavior. Cost if wrong: those environments require their own smoke checks before wider hosting.
Final: minor (deferred): pre-existing broad Tailwind CSS scan warnings and >500 kB JS bundle remain; inherited dev-chain advisories remain. No automated breaking dependency upgrades were applied.
Integration: changes remain reviewable and uncommitted in the current feature checkout; no merge, push or deployment performed. User ZIP and handoff preserved.

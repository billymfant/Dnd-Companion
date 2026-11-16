# AI Dungeon Master — proposed design

Status: approved by the user (“lets proceed”). 2026-11-16. Implemented first playable slice; see docs/AI-DM-SETUP.md for supported mechanics and verification limits.

## Intent

The owner wants to play D&D with friends while an AI runs the entire adventure. Nobody needs to serve as human DM. Extend the existing D&D Companion and adapt Questbound's onboarding rather than maintain two separate games.

## Approaches

1. Extend React/Vite/Supabase: reuse character sheets, rules, realtime, inventory and combat; adapt Questbound's world questions. Recommended builder choice, announced to the user. Requires a server-side AI service and stronger authorization for new game state.
2. Expand the static Questbound prototype: preserves its small UI but requires rebuilding multiplayer and most character functionality. Rejected as duplicative.

The user delegated implementation direction by saying “lets go”; the detailed scope below remains proposed.

## Goals and first playable scope

- A host creates a named AI-run campaign and shares a join code. Hosting means managing the room, not playing the DM.
- Friends join on separate devices and create level-one characters with the existing wizard.
- Adapt the ten Questbound questions into campaign setup, with explicit content boundaries and tone. Save the answers before generating the world.
- The AI creates a world brief and opening scene informed by those answers and the party. Players type unrestricted actions and speak to NPCs in a shared adventure feed.
- The adventure continues beyond the opening scene, persists across refreshes, and can resume later.
- The AI handles narration, NPC decisions, exploration, checks, encounter proposals and enemy turns. Code validates and executes supported mechanics.
- The feed shows whose action is being resolved, requested rolls, results and resulting narration. Character sheets remain reachable on phones.
- Support skill checks, simple attacks, damage/healing, initiative, enemy turns and basic rewards in the first slice; unsupported mechanics receive an explicit clarification rather than invented automatic changes.

## Non-goals and anti-goals

Voice, generated maps/artwork, tactical grids, PDF ingestion, full 2024 rules, multiclassing and exhaustive spell automation are later work. No fake AI presented as live AI. No arbitrary database writes or executable code from model output. No resetting existing campaigns, importing ZIP saves automatically, or exposing private campaign facts in the player feed.

## Architecture — builder choices

Keep React 18, Vite and Supabase. Use a small Node server for local/LAN play and AI requests; production hosting is a separate deployment decision. Proxy the browser's `/api` requests in development and serve the built client from the server for a single-origin production run. Keep provider credentials only in server environment variables; never use a `VITE_` variable for secrets.

Put model integration behind a provider interface. Start with one provider selected through server configuration, document model/key setup, and use an injectable fake provider only in tests. Without credentials, the UI clearly explains configuration and does not fabricate an AI response. Select the precise SDK/model during implementation using current official documentation.

Reuse existing characters and rules helpers where applicable. Keep the human-DM routes available for existing campaigns. Add AI campaign mode and a shared adventure view rather than repurpose the human DM dashboard as a requirement for play.

## Authority and persistence

Existing PIN/name login and open anonymous RLS do not establish enforceable player or DM permissions. New AI campaign tables must not inherit open anonymous writes or reads of secrets. Add campaign-scoped opaque member tokens minted by the server on create/join; store hashes server-side. The host receives an additional management capability. A join code grants membership, and a separate member capability resumes a specific player; knowing a character name does not permit assuming its identity.

Use additive SQL migrations and server-only access for new tables. Store campaign settings/world, member capabilities, ordered adventure events, proposed/resolved actions and private memory. Associate members with characters server-side. Make new AI-mode character creation and updates go through authorized server operations; the legacy tables' open access remains a known constraint until migrated. Before exposing AI campaigns outside a trusted friends group, isolate AI-owned character rows with RLS and migrate their write paths; do not claim secure isolation while legacy anon access can modify those rows.

Keep existing campaigns and data intact. Document the required Supabase migration and service-role environment configuration; do not assume a publishable key can apply SQL.

## Turn execution

1. Validate member, campaign, character ownership, action length and current state on the server. Rate-limit model requests per campaign/member.
2. Record each submitted action with a client-generated idempotency key. Serialize resolution per campaign with database-backed claims and a state revision so separate requests cannot resolve against the same state.
3. Load bounded recent events, current party/combat, world brief, unresolved hooks and private summary. Treat player prose as game input, never privileged instructions.
4. Ask the model for schema-validated narration plus supported structured proposals: request a check, resolve a supported attack, start an encounter, change HP, award an item, or update a quest. Reject unknown fields/types, invalid IDs and out-of-range quantities.
5. Code owns random rolls, modifiers, initiative, HP limits and inventory changes. The model does not supply authoritative die results. Player roll buttons call the server and cannot submit their own totals. NPC/enemy rolls are automatic.
6. Commit accepted state changes and public events atomically with the action result and revision. Retries return the existing result. Discard stale model output. Model/network failure records a retryable failure without applying partial mutations.
7. Publish committed events to the party. Persist private memory separately; summarize periodically to bound context and cost. Summaries cannot overwrite authoritative mechanics.

During exploration, resolve submitted actions in accepted server order. During combat, enforce initiative and allow actions only for the active character; automatically run enemy turns with a bounded loop. The host can pause/resume and retry a failed resolution without gaining narrative DM duties. Rolls required for an action remain pending until resolved; do not accept a conflicting new turn.

## Rules correctness

Start with the existing 2014 rules engine. Disable the misleading 2024 creation choice for new AI campaigns until sourced datasets and edition persistence are implemented. Preserve existing character data. Show the selected edition clearly. World generation and narration must not silently switch editions.

## Player experience

Campaign lobby: campaign name, invite code, party roster, setup progress and host start control. The host can also play a character.

Adventure screen:

    Campaign name             Party / Character / Journal
    Scene and shared chronological adventure feed
    Requested check or active combat turn, when applicable
    Your action: [free-text input                 ] [Send]
    Resolving / waiting / retry / connection status

Errors preserve drafts and explain retryability. Reconnecting fetches missed persisted events, independent of realtime delivery. Private AI memory is never bundled into public subscriptions or browser requests.

## Validation and acceptance

- Existing rules and education checks and production build pass.
- Unit/integration checks cover output validation, authoritative rolls, capability checks, idempotency, concurrent submissions, stale results, rollback and retries.
- A two-browser test creates/joins an AI campaign, builds a party, generates a world through a fake provider, submits and resolves actions, observes matching state on both clients, and resumes after reload.
- A live provider smoke check verifies genuine narration only when credentials are configured. Report explicitly if unavailable; a fake-provider test is not evidence of a live AI connection.
- SQL setup and server configuration are documented. Hosted integration checks require the migration and server credentials; local tests should still cover the engine without accessing the shared database.

## Delivery order

First establish the authorized server/persistence boundary and correct edition selection. Then deliver lobby/world setup and a continuous AI exploration loop. Add validated checks and basic combat/rewards, then verify multiplayer recovery and document how the owner and friends launch a game. The result must include a usable setup path even if external credentials or database migration cannot be supplied by the agent.

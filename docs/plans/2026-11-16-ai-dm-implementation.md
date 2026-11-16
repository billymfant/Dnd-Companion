# AI DM Implementation Plan

> For agentic workers: use superpowers:executing-plans to implement task by task.

**Goal:** Let the owner and friends play a persistent multiplayer adventure run by an AI.
**Architecture:** React client plus a Node HTTP server with capability-based membership and authoritative game mechanics. Atomic campaign documents hold characters, events, private memory and operation claims; local disk works out of the box, or a server-only Supabase table provides compare-and-swap persistence.
**Tech stack:** Existing React/Vite/Supabase packages, Node 22.13+ built-ins, OpenAI Responses API through fetch. No new runtime dependency.
**Spec:** docs/specs/2026-11-16-ai-dm-design.md (approved by user).

## Global constraints

- Keep existing human-DM campaigns and routes intact.
- 2014 rules only in AI mode; no fake AI in production.
- Secrets and private memory never enter the public client state.
- Server owns rolls, state changes, membership and turn ordering.
- Persist accepted mutations atomically; bound request/context sizes and model timeout.
- No deployment or shared database mutation without configured access.

## Review focus

1. Concurrent members or workers must not duplicate turns, rewards or rolls.
2. Restart during model resolution must allow retry without accepting stale output.
3. A player must not impersonate another member, obtain memory or alter stats directly.
4. Malformed model output and network failures must preserve playable state.
5. Missing credentials and stale browser requests must give actionable errors without losing drafts.

## Task 1: Campaign persistence and membership

Files: server/store.mjs, server/campaign.mjs, server/errors.mjs, server/character.mjs, shared/world.mjs, supabase/ai-campaigns.sql; tests/ai-campaign.test.mjs.
Interfaces: store.read(id), store.create(document), store.cas(id, revision, next) => boolean; createCampaign(store,input) => {token,campaignId}; joinCampaign(store,input); authorize(document,token); publicCampaign(document,memberId).
- [x] Write tests for disk persistence, failed CAS, capability isolation, capacity/name validation, and server-derived level-one characters; run `node --test tests/ai-campaign.test.mjs` and observe RED.
- [x] Implement atomic disk store and Supabase conditional PATCH adapter. Store AI characters inside protected documents, entirely separate from legacy open-RLS character rows.
- [x] Implement member tokens hashed at rest, 8-player capacity, setup and public state projection; reuse the existing rules engine to derive character choices.
- [x] Run the task tests; expected all pass.

## Task 2: AI protocol and authoritative engine

Files: server/protocol.mjs, server/provider.mjs, server/mechanics.mjs, server/game.mjs; tests/ai-game.test.mjs, tests/ai-provider.test.mjs.
Interfaces: provider.generate(context) => validated proposal; game.command(id,token,{id,kind,...}) => public campaign; command kinds setup, character, start, action, roll, attack, endTurn, retry, pause.
- [x] Test unauthorized commands, idempotent repeats, concurrent actions, lease expiry/stale completion, roll results, combat, rewards and all-or-nothing proposal rejection; observe RED.
- [x] Define strict bounded JSON output, server-roll checks, fixed supported monster templates/weapon attacks, basic rewards and private summary.
- [x] Implement CAS claim/commit lifecycle, persisted retries, pending checks, host pause/resume, bounded enemy progression, bounded event context and safe provider errors.
- [x] Test the real provider adapter against injected HTTP fixtures (valid/refused/incomplete/error/timeout); implement Responses API adapter with explicit no-key status.
- [x] Run both task suites; expected all pass.

## Task 3: HTTP service and configuration

Files: server/index.mjs, server/http.mjs, package.json, vite.config.js, .env.example, .gitignore; tests/ai-http.test.mjs.
Interfaces: GET /api/health; POST /api/campaigns; POST /api/join; GET /api/campaigns/:id; POST /api/campaigns/:id/commands, with Bearer membership capabilities.
- [x] Write HTTP tests for create/join/authorization, invalid requests, cross-origin mutation rejection, size limits, health redaction and static route handling; observe RED.
- [x] Implement JSON limits, per-IP creation/join limits and member model-call limits, same-origin checks, static client serving and local store process lock.
- [x] Wire `npm run server`, `npm start`, and Vite API proxy. Default local data lives in ignored .questbound-data; hosted mode requires server-only Supabase URL/service role.
- [x] Run HTTP tests; expected all pass.

## Task 4: Shared campaign UI

Files: src/pages/AIAdventure.jsx, src/components/ai/{CampaignEntry,WorldSetup,AdventureFeed,PartyPanel}.jsx, src/lib/ai.js, src/hooks/useAICampaign.js, src/ai.css; modify src/App.jsx, src/pages/Login.jsx, src/pages/CreateCharacter.jsx.
Interfaces: persisted AI membership contains only campaignId/token; polling GET refreshes public state; command IDs survive retry. Reuse character wizard in AI mode with forced 2014 and authorized server submission of choices.
- [x] Write browser scenario covering create/join, setup, two characters, start, actions/checks/combat, reload and resume. Run against missing UI to observe RED.
- [x] Build responsive landing/lobby, ten world questions plus boundaries, shared feed, contextual turn controls, read-only character sheet, inventory and journal. Keep host as a player.
- [x] Handle unavailable server/provider, rejoining, multiple saved memberships, failed commands, reconnecting and host pause. Render model text as text.
- [x] Run browser scenario using test-only provider injected at the server boundary; expected both clients match and resume after reload.

## Task 5: Verification and launch guide

Files: docs/AI-DM-SETUP.md, README.md; update plan/progress ledger.
- [x] Run `npm test`, legacy rules/education checks, production build and two-browser scenario. Inspect the rendered desktop/mobile UI.
- [x] Review the implementation with a fresh reviewer and fix important findings using reproducing tests.
- [x] Document Node/key setup, LAN invitation, persistent saves and backups, Supabase migration option, current supported mechanics and live-provider verification limits.
- [x] Report actual checks and any external configuration still required. Leave changes reviewable in the current workspace; do not publish.

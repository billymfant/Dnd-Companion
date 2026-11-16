# Spirit of the Realm Implementation Plan

**Goal:** Implement the approved browser campaign flow with secure persistence and a server AI DM.

**Architecture:** React routes and Supabase Auth; isolated realm/member/hero/event
tables; transactional RPCs and an authenticated AI Edge Function. Preserve legacy
companion pages at /companion. No external service deployment assumed.

**Tech stack:** React 18, Vite, Supabase Postgres/Auth/Realtime/Edge Functions, OpenAI Responses.

## Tasks

- [x] Test core realm validation: exactly ten answers, selected rules, 1–8 slots,
  character validation and safe AI world/turn parsing. Run `node --test scripts/test-realms.mjs`.
- [x] Add pure shared realm contracts, questions, schema validation, and character
  starter logic in `src/realm/model.js`, with shared AI contracts in `supabase/functions/_shared/realm.mjs`.
- [x] Add secure idempotent schema migration, membership RPCs, draft saves,
  character ownership, presence, paginated events, turn leases and atomic completion.
- [x] Add authenticated `spirit` Edge Function for generation, assistance and turns;
  keep secrets server-side and use structured responses with validation.
- [x] Add account provider, data API and realm hook; handle sign out, session restore,
  network errors, realtime subscription races and saved progress.
- [x] Add responsive splash/menu, account form, realms, questionnaire/lobby,
  character builders, shared adventure, journal, party and character panel.
- [x] Add setup and deployment instructions and update application metadata.
- [x] Run core tests, legacy rules checks, production build and browser flow checks.
  Verify authentication guards, ten questions, mobile overflow and error recovery.

## Verification limits

Cloud integration requires the migration and Edge Function in a Supabase project.
Local tests must not create accounts, charge AI calls or modify the existing
campaign database. Test pure contracts and use explicit mocked network fixtures
for browser integration. Record cloud deployment as pending unless verified.

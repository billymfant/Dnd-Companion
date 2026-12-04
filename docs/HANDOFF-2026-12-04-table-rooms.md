# Handoff — table rooms (2026-12-04)

Read this first if you are picking the work up in a new session.

## What is being built

One invite link per group. Players join a persistent "room", take a hero, and keep it from campaign
to campaign. Design and plan, both approved by the owner on 2026-12-04:

- Design: `docs/superpowers/specs/2026-12-04-table-rooms-design.md`
- Plan (7 tasks, checkboxes show progress): `docs/superpowers/plans/2026-12-04-table-rooms.md`

## How to continue

1. `git status` and `git log --oneline -10`. Work happens on the branch `table-rooms`. If it does
   not exist yet, nothing has been built: start at Task 1 of the plan.
2. Open the plan and continue at the first task whose steps are not ticked. Tick steps as you go.
3. The owner chose the careful method: a fresh subagent builds each task and a fresh reviewer
   checks it before the next task starts (superpowers `subagent-driven-development`).
4. Run `npm test` and `npm run build` before calling any task done.

## Rules that are easy to break

- **Do not push and do not merge to `main`.** A push to `main` republishes the live site on
  Netlify. The two new migrations must be applied by the owner in Supabase first.
- Do not edit the two `supabase/migrations/20261203*.sql` files; they are applied on the live project.
- Never ask for a key or password in chat. The owner runs SQL in the Supabase SQL Editor (in
  Brave) and pastes results back; the assistant's connected browsers are not signed in to Supabase.
- The owner is not a programmer and works from Windows Explorer: plain language, files in `docs\`.

## State of the live Supabase project (checked 2026-12-04)

- Applied: `202612030001_live_table_shares.sql`, `202612030002_campaign_characters.sql`.
- Not applied: the three `20261116*` AI-realm migrations (no realm tables exist; `/realms` is broken).
- The legacy tables `sessions`, `characters`, `combat`, `dice_rolls`, `notes`, `lore_entries` and
  the `avatars` bucket were open to anyone. The owner closed them on 2026-12-04 (policies dropped,
  grants revoked; data kept). The legacy PIN screens (`/campaign-login`, `/dm`, `/player`) therefore
  no longer work on the hosted site and still need removing from the app.
- Unknown: whether "Confirm email" is on in Authentication settings. The design works either way.

## What the owner still has to do when the build is finished

1. Run `202612040001_table_rooms.sql`, then `202612040002_table_room_play.sql`, in the SQL Editor.
2. Agree to publish (merge `table-rooms` into `main`).
3. Walk through the room with a friend on two accounts (checklist at the end of the plan).

## Agreed next pieces, in order, each needing its own design

1. Fully editable character sheet with a change history the DM can see.
2. Security clean-up: remove the legacy PIN screens and their code, fix the `/realms` dead end,
   add security headers in `netlify.toml`.
3. Automatic rule checking of level-ups.

## Decided and not to reopen

- The room is the group of friends, not one campaign.
- Players in a room can read each other's sheets; the DM has a switch to turn that off.
- QR code and copy-paste link; no short spoken code.
- `https://github.com/Yoonmoonsik/bg3dnd` is not a source for data or code (video-game mod, no
  licence, non-official content). Its builder page is layout inspiration only.

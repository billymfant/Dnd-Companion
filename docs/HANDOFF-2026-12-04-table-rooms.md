# Handoff — table rooms (2026-12-04)

Read this first if you are picking the work up in a new session.

## What is being built

One invite link per group. Players join a persistent "room", take a hero, and keep it from campaign
to campaign. Design and plan, both approved by the owner on 2026-12-04:

- Design: `docs/superpowers/specs/2026-12-04-table-rooms-design.md`
- Plan (7 tasks, checkboxes show progress): `docs/superpowers/plans/2026-12-04-table-rooms.md`

## How to continue

Current state (2026-12-04): all seven tasks of the plan are built on the branch `table-rooms`,
each reviewed, then reviewed once more as a whole. The branch is **not pushed** and not merged;
the live site is unchanged. `npm test` and `npm run build` pass on it.
`node scripts/e2e-dm-campaigns.mjs` stops at its scene-heading step, on `main` as well: the
walk-through script is older than the current session screen and needs updating separately.
The two `20261204*` migrations are not applied anywhere yet, so they may still be edited.

What is left, all of it the owner's (see "What the owner still has to do" below):
1. Apply the two migrations in the Supabase SQL Editor, in order (steps in `docs/HOSTING.md`,
   section "Table rooms").
2. Agree to publish: push `table-rooms` and merge it into `main`.
3. The one quick check on the hosted app, then the walk-through with a second account.

If you pick this up: `git status` and `git log --oneline -15` on `table-rooms`, then run
`npm test` and `npm run build` before changing anything.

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

Before step 1, run this check in the SQL Editor and paste the result back:

```sql
select owner_id, run_id, player_id, count(*) from public.campaign_characters where player_id is not null group by 1,2,3;
```

It shows whether any player already claimed characters, and whether anyone holds two in one
campaign: the update keeps one and frees the other for the DM to reassign.

1. Run `202612040001_table_rooms.sql`, then `202612040002_table_room_play.sql`, in the SQL Editor.
2. Agree to publish (merge `table-rooms` into `main`).
3. Walk through the room with a friend on two accounts (checklist at the end of the plan).

## Agreed next pieces, in order, each needing its own design

1. Fully editable character sheet with a change history the DM can see.
2. Security clean-up: remove the legacy PIN screens and their code, fix the `/realms` dead end,
   add security headers in `netlify.toml`.
3. Automatic rule checking of level-ups.

## Known small gaps (found in review, left for later on purpose)

None of these lets anyone read or change what they should not.

- Players in a table can see the other members' account ids (not emails) in the data the page
  receives. Replace with a per-table key before opening the app to the public.
- Every open table page asks the server for fresh data every 2.5 seconds, also in a background
  tab. Watch the Supabase usage page; pause when the tab is hidden if it grows.
- A table can only be managed from a session connected to it. If the DM deletes that session,
  connect a new session to the table to manage it.
- A session can be connected to a second table through `Use an existing table`; nothing stops it.
- If the very first read of a table fails (no network), the scene screen shows no "not connected"
  line; the Party tab shows "Could not reach the table. Retrying…".
- If a player had claimed two characters in one campaign before the update, the update keeps one
  with them and frees the other for the DM to reassign.
- No automatic test uses two database connections at once, so "only one player wins a hero" rests
  on the locking design and a single-connection test.
- `node scripts/e2e-dm-campaigns.mjs` stops at its scene-heading step on `main` too; the script is
  older than the session screen and needs updating.
- The invite link is built from the address the DM is using, so a link made on the home computer
  (`localhost`) only works on that computer. Make links from the hosted site.

## Decided and not to reopen

- The room is the group of friends, not one campaign.
- Players in a room can read each other's sheets; the DM has a switch to turn that off.
- QR code and copy-paste link; no short spoken code.
- `https://github.com/Yoonmoonsik/bg3dnd` is not a source for data or code (video-game mod, no
  licence, non-official content). Its builder page is layout inspiration only.

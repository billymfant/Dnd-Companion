# Handoff — table rooms (2026-12-04)

Read this first if you are picking the work up in a new session.

## What is being built

One invite link per group. Players join a persistent "room", take a hero, and keep it from campaign
to campaign. Design and plan, both approved by the owner on 2026-12-04:

- Design: `docs/superpowers/specs/2026-12-04-table-rooms-design.md`
- Plan (7 tasks, checkboxes show progress): `docs/superpowers/plans/2026-12-04-table-rooms.md`

## Where things stand (end of 2026-12-04)

**Built, reviewed and published.** All seven tasks of the plan, a whole-branch review and its
fixes are on `main` (commit `f7fbf0b` plus this note) and pushed to GitHub; Netlify rebuilds the
live site from `main`. `npm test` and `npm run build` pass.

**Database is up to date.** The owner applied `202612040001_table_rooms.sql` and
`202612040002_table_room_play.sql` in the Supabase SQL Editor on 2026-12-04 (checked with a
read-only query: tables present, newest version of the functions). Before the update nobody had
claimed a character, so nothing needed converting.

**Not done yet: the first try on the live site.** Nothing has been used with real accounts. The
owner left before testing. When they come back, start here:

1. Netlify > Deploys shows a green "Published" for the latest commit.
2. Alone: open the live site, Ctrl+F5, sign in, Run a game, open a session, Party tab,
   `Create a table room`. Expected: an invite link, a QR code, "This link works until ...".
3. With a second account (phone or private window, another email): open the invite link, create
   an account, `Join table`, `Take` a hero, open `My hero`, change hit points. On the DM's
   computer the Party tab shows the player, the hero and the new hit points within seconds.
   `Show to players` on a scene appears in the player's `Table` tab.
4. If the second account cannot get in after signing up: confirm the email, reopen the link.

If a step fails, ask for the step and the exact red message. If the site is badly broken,
Netlify > Deploys > the previous deploy > "Publish deploy" puts the old version back (the old
per-character claim links stay gone; nobody had used them).

If you pick this up to change code: `git status`, `git log --oneline -15`, then `npm test` and
`npm run build` before changing anything. Work on a branch.

## Rules that are easy to break

- **A push to `main` republishes the live site** on Netlify. Ask the owner before every push to
  `main`. (This handoff note was pushed at the owner's request.)
- The four `supabase/migrations/20261203*` and `20261204*` files are applied on the live project.
  Do not edit them; database changes go in a new migration file.
- Never ask for a key or password in chat. The owner runs SQL in the Supabase SQL Editor (in
  Brave) and pastes results back; the assistant's connected browsers are not signed in to Supabase.
- The owner is not a programmer and works from Windows Explorer: plain language, one step at a
  time, files in `docs\`. A query that always returns one row is easier for them to report than
  one that may return "No rows".

## State of the live Supabase project (checked 2026-12-04)

- Applied: `202612030001_live_table_shares.sql`, `202612030002_campaign_characters.sql`,
  `202612040001_table_rooms.sql`, `202612040002_table_room_play.sql`.
- Not applied: the three `20261116*` AI-realm migrations (no realm tables exist; `/realms` is broken).
- The legacy tables `sessions`, `characters`, `combat`, `dice_rolls`, `notes`, `lore_entries` and
  the `avatars` bucket were open to anyone. The owner closed them on 2026-12-04 (policies dropped,
  grants revoked; data kept). The legacy PIN screens (`/campaign-login`, `/dm`, `/player`) therefore
  no longer work on the hosted site and still need removing from the app.
- Unknown: whether "Confirm email" is on in Authentication settings. The design works either way.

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

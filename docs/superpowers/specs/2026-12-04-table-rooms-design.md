# Table rooms — design

Date: 2026-12-04 · Status: approved by the owner on 2026-12-04

## Why

The owner runs in-person games for friends and wants every player to reach their own character
easily, on their own phone, without the DM handing out one link per character. The same group
should be able to finish one campaign and start another with the same heroes, levels and gear.
The app may one day be opened to other groups, so nothing here may rely on "only friends use it".

## What exists today (2026-12-03 work)

- `live_table_shares` — the DM publishes a scene or board; anyone with the 24-hour link reads it
  without signing in (`/table/live#<token>`, `src/dm/table-sharing.js`, `LiveTableShare.jsx`).
- `campaign_characters` — a cloud copy of each party hero, keyed by `(owner_id, run_id, hero_id)`.
  The DM creates a single-use claim link per hero; a signed-in player claims it and both edit the
  same sheet (`src/dm/campaign-characters.js`, `useCampaignParty.js`, `PartyPanel.jsx`,
  `src/pages/CampaignCharacters.jsx`). The DM awards a level; the player records it.
- DM sessions ("runs") live only in the DM's browser (`dm-helper:runs:v1:<owner>`). The cloud
  knows a run only by its id.
- All cloud access goes through `security definer` functions; the tables themselves are closed to
  every role. Sync is polling every 2–2.5 seconds.

The limits of this: a hero is tied to one run, so it ends with the campaign; and each player needs
their own link, created one at a time.

## Goals

1. One invite link per group. A player opens it, signs in, and is in the room.
2. In the room, each player takes one free hero, or the DM assigns heroes. Both ways are the same
   room.
3. A player always finds their hero again from "My tables" after signing in, on any device.
4. The room is the group. Campaigns come and go inside it; heroes keep their sheet, level and gear.
5. A player can keep a personal copy of their hero, and can offer a character of their own to a
   room for the DM to accept.

## Non-goals (separate, later pieces of work)

- A fully editable sheet with change history (equipment, spells, skills at any time). Today's
  editing surface (profile, tracker, DM-awarded level-up) is kept unchanged here.
- Automatic rule checking of level-ups.
- The security clean-up of the legacy PIN screens (`/dm`, `/player`, `supabase/schema.sql`).
- Billing, plans, moderation, public room discovery.
- Chat, voice, or dice shared between players.

## Anti-goals

- A player must never be able to open or change another player's hero, or any room they are not
  a member of — including by calling the database functions directly.
- Nothing a player does may require the DM to copy more than one link.
- The app must keep working fully offline/local for a DM who never signs in. Rooms are an
  addition, hidden when no cloud is configured (same rule as `LiveTableShare`).
- No hero that a player has already claimed in the current system may be lost by the upgrade.

## Constraints

- Follow the existing cloud pattern: tables closed by RLS and `revoke all`; every read and write
  through a `security definer` function with `set search_path = ''` that checks `auth.uid()`.
- `src/App.jsx` must not statically import anything that imports `src/lib/supabase.js`
  (see `CLAUDE.md`); load the client lazily as the current code does.
- Token utilities only for colour; no generated appearance controls for characters.
- New migrations are added as new files in `supabase/migrations/`; the two 2026-12-03 files may
  already be applied on the live project and must not be edited.
- `npm test` stays network-free. Room logic that can be pure (view building, validation, state
  transitions on the client) gets node tests in `scripts/`, like the existing `test-*.mjs`.

## Approaches considered

| | How | Trade-off |
|---|---|---|
| **A. Room is the group** (chosen) | A persistent room holds members and heroes. A run attaches to a room; when the campaign ends, a new run attaches to the same room. | Matches the owner's table. A hero lives in one room. |
| B. Hero belongs to the player | One living sheet the player carries into any room. | The same hero in two games at once conflicts; a second DM cannot trust its level. |
| C. Copy at campaign end | "Continue with these heroes" clones sheets into the new run. | Least work; leaves duplicates and splits history. |

The owner chose A on 2026-12-04. One piece of B is kept as a copy, not a link: a player can save a
copy of their hero to their own library and offer a library character to another room.

## Design

### The pieces

- **Room** — owned by the DM's account. Has a name, an invite token with an expiry, and the id and
  title of the run currently attached (or none).
- **Member** — an account that joined through the invite link, with the display name shown to the
  DM. The owner is not a member row; ownership is the DM role.
- **Hero** — today's `campaign_characters` row, now belonging to a room instead of a run. It is
  free, or held by exactly one member. A member holds at most one hero per room.
- **Offer** — a hero a member brought from their own library, waiting for the DM to accept. Until
  accepted it is not part of the party and only its owner and the DM can see it.

### Player flow

```
open invite link ──► sign in / create account ──► "Join <room name>?" ──► room page
                                                                            │
   My tables (after any sign-in) ───────────────────────────────────────────┘

Room page (player)
  ├─ Lobby: free heroes [Take], my hero, other members' names and hero names
  │         [Bring my own character]  [Leave table]
  ├─ My hero: the existing shared sheet editor
  └─ Table: the scene or board the DM is showing (the existing player view)
```

- The invite link is `/<room route>#<token>`. The token stays in the URL fragment, as the current
  links do, so it is not sent to the host in requests.
- A signed-out visitor is sent to `/account` and returned to the invite link afterwards
  (`Account.jsx` already whitelists return paths; extend that whitelist, do not loosen it).
- A member can open every accepted hero's sheet in their room, read-only. The room has a DM
  switch, "Players can see each other's sheets", on by default; when off, a member sees only
  names, hero names, class and level for heroes they do not hold. Sheets are never visible outside
  the room.
- "Take" fails cleanly if someone else took the hero first; the lobby refreshes by polling.
- A player can give their hero back while the room is in the lobby. Once play has started, only
  the DM frees a hero.
- "Save a copy to my library" writes the current sheet into
  `dnd-companion:local-characters:v1` on that device. It is a copy; later changes do not sync.

### DM flow

```
DM Helper session ─► Party tab ─► [Create a table room]  or  [Use my room: <name>]
                                   │
Room panel (DM)
  ├─ Invite: link, [Copy], [Share] (phone share menu where available), QR code, [Replace link]
  ├─ Members: name · hero · [Assign hero ▾] [Free hero] [Remove]
  ├─ Heroes: the party list, as today, with [Award next level]
  ├─ Offers: character summary · [Accept] [Decline]
  └─ [Start play] / [Back to lobby]
```

- **New room from a running session:** the Party tab of a run with no room offers "Create a table
  room"; that run's party becomes the room's heroes. From then on the cloud copy of a hero exists
  only because a room exists — the automatic seeding of every run a signed-in DM opens
  (`useCampaignParty`) stops.
- **Existing room, next campaign:** the room is chosen on the pre-start screen, where the party is
  built today (`src/pages/DMHelper.jsx`). "Play with my table: <name>" fills the party from the
  room's heroes. The DM may add more heroes there before starting; they join the room. It does not
  replace heroes: a hero already in the room is never dropped by attaching. This is how "same
  heroes, next campaign" works.
- **One attached run at a time.** Attaching a new run replaces the old attachment and never
  deletes heroes. When the DM reopens the old run, it works as a local-only session and shows
  "This table has moved on to <title>" with a "Use this session for the table again" button; it
  never re-attaches silently.
- **Room to run sync adds heroes.** A hero that enters the room after play began (an accepted
  offer) appears in the attached run's party on the next poll. Today's sync only updates heroes
  already in the party (`applyCampaignSheets`); adding is new work. Sync never removes a hero from
  a run. There is no in-session "add hero" button in this piece.
- "Start play" is a room state, lobby or playing. It changes what players may do (above) and what
  their room page opens on (Lobby vs Table). It does not lock the DM out of anything.
- Removing a member frees their hero; the hero and its sheet stay in the room.
- "Replace link" makes the old link stop working immediately. Members already in stay in.
- Deleting a room is a DM action behind a confirmation; it removes members and heroes.

### The table view inside the room

Members see the DM's published view in the room page's Table tab. The room keeps its own copy of
the published view, with the same validation as `manage_live_table`'s `publish`, read through a
member-only function. It does not depend on the 24-hour link: it has no expiry, and starting or
stopping the anonymous link does not change it. "Show to players" and "Show board to players"
write to the room when the run has one, and to the anonymous link when that is running.
The anonymous 24-hour link stays as it is, for a shared screen or a guest without an account.

### Rules the database enforces

- Join: valid unexpired token, signed in, not the owner, room below its member cap.
- Take/assign: hero is in this room, free, accepted; the member holds no other hero here. One
  statement, so two players cannot both win.
- Read hero sheet: the owner, the member holding it, and — while the room's sheet-sharing switch
  is on — any member of that room. With the switch off the listing returns summaries only for
  heroes the caller does not hold. The check is made in the database, not only in the screen.
- Save hero sheet: unchanged from `save_campaign_character` (revision check, level only by award,
  class and premade fixed), with "holder or owner" as the permission.
- Offer: member of the room who holds no hero there; sheet passes the same size and level checks
  as the table constraint; at most one open offer per member per room. On accept the hero joins
  the room held by the member who offered it. It is never left free for someone else to take.
- Everything DM-side: `owner_id = auth.uid()`.
- Caps, so one account cannot fill the database: 20 rooms per owner, 12 members per room, 50
  heroes per room.
- Invite tokens are random UUIDs and expire after 7 days; the DM can issue a new one at any time.

### Upgrade of existing data

Only an existing `(owner_id, run_id)` group with at least one claimed hero becomes a room, named
after its `campaign_title`, attached to that run, in the "playing" state, with all of that group's
heroes. Each claimed hero's player becomes a member holding that hero. Groups nobody claimed were
seeded automatically and are not converted; their rows are left in place and ignored, and the
DM's local copies are untouched. Migrated rooms count toward the cap but the migration itself is
never blocked by it. Unused per-hero claim tokens are cleared. The per-hero claim link UI and its
route are removed; an old claim link shows "ask your DM for the table link".

### Joining when the account is new

Whether the live Supabase project asks new accounts to confirm their email is not visible from
the repo, so the join must work either way. Before sending a signed-out visitor to `/account`,
the invite is remembered in the browser's local storage; after any successful sign-in, a
remembered, still-valid invite takes the player to the join screen and is then forgotten. If the
confirmation email opens in a different browser, the player reopens the invite link there.

## Calls made by the designer (not decided by the owner)

- **Sign-in stays email + password**, as built. A passwordless email link would be easier for
  players but depends on email settings in the Supabase project that are not visible from the
  repo.
- **QR code instead of a short spoken code.** At an in-person table, scanning is easier than
  typing, and a short code would be guessable without rate limiting that the current setup lacks.
- **Players can bring their own character** in this piece (as an offer the DM accepts), because
  the owner asked about characters the group created themselves.
- **Polling stays** at the current 2–2.5 s; no realtime channel is added.
- **The caps** (20 / 12 / 50) and the 7-day invite life.
- **The room is picked before a session starts**, on the screen where the party is built; an old
  session never re-attaches by itself.
- **Only already-claimed groups are upgraded** to rooms.
- **The room's table view is separate** from the 24-hour anonymous link.
- **An offered character goes to the player who offered it**, and only a player without a hero
  can offer one.

## Left to the builder

- Table, column and function names; whether `campaign_characters` is altered or replaced, as long
  as the upgrade rule above holds.
- Route names and whether the player room page reuses `CampaignCharacters.jsx` or replaces it.
- How the QR code is drawn (a small dependency or local code; no external service).
- Component breakdown and where the DM room panel sits inside the Party tab.
- Which pure functions get node tests; the e2e walk-through in `scripts/e2e-dm-campaigns.mjs`
  must keep passing without a cloud.
- Updating `docs/HOSTING.md` (apply the new migration; the new player instructions) and the map in
  `CLAUDE.md`.

## Known limits

- The DM's runs still live in one browser. The room and its heroes survive a change of device;
  the run notes do not, except through the existing session backup and restore.
- Until the editable-sheet piece is built, players change only profile, tracker and awarded
  level-ups.

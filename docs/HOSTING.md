# The online version

The site is hosted on Netlify and rebuilt from GitHub. Nothing is edited on Netlify itself.

## First-time setup (once)
1. Go to https://app.netlify.com and sign up with **Log in with GitHub**.
2. **Add new site → Import an existing project → GitHub**, and choose `Dnd-Companion`.
3. Leave every field as it is: the branch is `main`, and `netlify.toml` in the project already
   sets the build command and folder.
4. Press **Deploy**. After about two minutes Netlify shows the site's address.
5. Optional: **Site configuration → Change site name** for a nicer address.

## Updating the site
Work on the home computer as usual (new campaigns, pictures, fixes). When the work is pushed to
GitHub, Netlify rebuilds by itself and the address shows the new version a few minutes later.

## What differs from the home computer
- **AI import of a PDF and "ask the helper"** only work at home; they need the private key in `.env`.
- **Scanned map pages** from the PDFs are not published (copyright), so the Map tab shows its
  text fallback for those campaigns. Scene pictures, boards and portraits are all there.
- **Sessions live in the browser of each device.** Use the session backup download and restore to
  move a session from one device to another.
- **The same-device player screen** is for a second window of the same browser on the same device.
- The address is not password protected: anyone who has it can open the site.

## Live player links

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Netlify for the
frontend build, or keep the existing values if accounts already work there.
Apply the Supabase migration `202612030001_live_table_shares.sql` before
deploying this version. Use the project's public client key for the frontend.

Sign in on the hosted app, then start or resume a session. Click **Share live
table**, then **Copy player link**. Players can open the link without signing in.
Use **Show to players** for a location, or **Show board to players** for a board
with its current token positions. Navigating on the DM screen leaves the players
on the last view you shared. Press the show button again to update their screen.

The link lasts 24 hours. **Stop sharing** closes it early. Anyone with the link
can see the current published view, so pass it only to the group. The shared
view carries only player-facing content. Deployable scene art and boards can be
shown. Local scanned maps and campaign notes remain on the DM side.

## Table rooms

A table room is your group of friends. Players join it once with an invite link and keep their
hero from one campaign to the next.

### Before publishing this version (once)
Do this **before** the new version goes live on Netlify.

A brand-new Supabase project (one that never had live player links) first needs the two older
files, in this order: `202612030001_live_table_shares.sql`, then
`202612030002_campaign_characters.sql`. Run them the same way as below, then continue with step 1.
The current project already has them.

1. Open your project on https://supabase.com and choose **SQL Editor**.
2. Open `supabase/migrations/202612040001_table_rooms.sql` from the project folder, copy all of it
   into the editor and press **Run**.
3. Supabase warns about a **destructive operation**, because the file contains `drop`. This is
   expected: it removes only the old shared-character functions and two unused columns. Your
   characters stay. Confirm and run.
4. Do the same with `supabase/migrations/202612040002_table_room_play.sql`. It shows the same
   warning, for the same reason.
5. Always run the two files in this order. Each file either applies completely or not at all; if
   one shows an error, nothing from that file was changed. Copy the red message and paste it to
   whoever helps you with the app (or into your Claude session), and stop there.
6. Publish the new version. Publishing means the `table-rooms` work is merged into `main`; Netlify
   then republishes the site by itself. You do this together with your helper, not by hand.
7. Check it once: sign in on the hosted app, open a session and go to the **Party** tab.
   - A session that already had shared characters before this update shows
     **This session already has a table**. Press **Connect** there; do not create a new table.
   - Any other session: press **Create a table room**.
   If the invite link appears, everything is in place.

### For the Dungeon Master
1. Sign in on the hosted app and open a session.
2. In the **Party** tab, press **Create a table room**. If it says **This session already has a
   table**, press **Connect** instead.
3. Send the invite link to your players, or let them scan the QR code.
4. When everyone has a hero, press **Start play**.

### For the players
1. Open the link from the DM (or scan the QR code).
2. Sign in, or create an account.
3. Press **Join table**.
4. In the lobby, press **Take** next to a hero. A player can also offer one of their own saved
   characters instead; the DM accepts it.

### The next campaign
1. On the **Run a game** page choose **Start a game**.
2. Under **Play with my table**, pick your table. The same players and heroes come along.

### Levelling up
In the **Party** tab the DM presses **Award next level** on a hero. The player then records the
approved choices on the sheet using their class rules. The form supports levels through 20, applies
HP and proficiency changes, and records the choices. It does not check rules prerequisites or add
class features and spells by itself.

### Limits
- A DM can run up to 20 tables.
- A table holds up to 12 players and up to 50 heroes.
- An invite link lasts 7 days; the panel shows until when. **Replace link** makes a new one and the
  old link stops working at once. Removing a player also replaces the link.
- The old per-character claim links no longer work. Send your players the table link instead.

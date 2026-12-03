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

## Shared campaign characters

Apply `202612030002_campaign_characters.sql` before deploying this feature.
Sign in on Netlify and open a DM Helper session. Its **Party** tab creates a
campaign copy of each full character sheet. Use **Create claim link** for each
player, who signs in and claims the sheet under **My Campaign Characters**.
The links are single-use and expire after seven days. The DM and the assigned
player can edit the same copy. The read-only table link is separate.

The DM can award the character’s next level. The player records the approved
choices on the sheet using their class rules. The form supports levels through
20, applies HP and proficiency changes, and records the choices. It does not
validate rules prerequisites or automatically grant class features and spells.

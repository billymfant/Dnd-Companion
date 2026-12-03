# The online version

The site is hosted on Netlify and rebuilt from GitHub. Nothing is edited on Netlify itself.

## First-time setup (once)
1. Go to https://app.netlify.com and sign up with **Log in with GitHub**.
2. **Add new site → Import an existing project → GitHub**, and choose `Dnd-Companion`.
3. **Branch to deploy:** `best-version-pass`. Leave the other fields as they are
   (`netlify.toml` in the project already sets the build command and folder).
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
- **The players' screen** must be a second window of the same browser on the same device.
- The address is not password protected: anyone who has it can open the site.

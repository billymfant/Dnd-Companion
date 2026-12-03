# Working from another computer

The project lives in two places:

- **GitHub** holds the app: code, campaign texts, and the pictures the app shows.
- **Your Google Drive folder** holds one file, `spirit-materials.zip`, with what GitHub does not
  have: the full-size original pictures, the adventure PDFs, and the scanned map pages.

## Set up another computer (once)
1. Install Node.js (https://nodejs.org, the LTS version) and Git (https://git-scm.com).
2. Download the project: `git clone https://github.com/billymfant/Dnd-Companion.git`
3. Download `spirit-materials.zip` from the Drive folder into your **Downloads** folder.
4. In the project folder, double-click **Get materials.cmd**. It puts everything in place.
5. Double-click **Start Spirit of the Realm.cmd** to run the app.
6. For AI import of PDFs only: copy `.env.example` to `.env` and paste your key into it.
   The key is never uploaded anywhere.

## Keep the Drive copy up to date
After new pictures are made on a computer, double-click **Pack materials.cmd** there. It writes
`artifacts\spirit-materials.zip`. Upload that file to the Drive folder, replacing the old one.

## Get the latest on a computer that is already set up
Run `git pull` in the project folder for the app, and repeat steps 3 and 4 for the materials.

## Not carried over
Game sessions are saved in each browser. Use the session backup download and restore in the app.

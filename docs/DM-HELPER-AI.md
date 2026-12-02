# DM Helper: AI campaign breakdown

Added 2 December 2026. You give the DM Helper an adventure PDF; the AI splits it
into scenes and helps you run each one at the table.

## One-time setup

1. Get a Claude API key at https://platform.claude.com/ (API keys). Usage is
   billed to that account.
2. In the app folder, copy `.env.example` to `.env` if you have no `.env` yet.
3. Add the line `ANTHROPIC_API_KEY=your-key` to `.env`.
4. Start the app: `npm run dev`, then open http://localhost:5173/dm-helper.

No account or sign-in is needed. The key stays in `.env` on this computer and is
used only by the local server; it is never sent to the browser.

## Using it

1. **Your campaigns:** name the campaign, choose the PDF, press *Break down this
   adventure*. A short module takes a minute or two; a full campaign book takes
   several minutes and is done section by section. If it stops (internet drop,
   closed app), press *Retry*; finished sections are not paid for again.
2. **Make a party**, choose the campaign, *Start session*.
3. **Before you play** shows the overview, how the adventure flows, what to
   prepare, where new DMs get stuck, and the characters to know.
4. **Each scene** shows read-aloud text, how to run it, who is there,
   encounters, rolls to call for, clues, rewards, "if the players…" answers and
   where play goes next, with PDF page numbers.
5. **Ask the helper** answers questions about the current scene while you play.
   Tick *Also re-read the original PDF* only when the breakdown is not enough:
   it is slower and costs more.

Session progress and notes save in the browser. Campaign PDFs and breakdowns
save in `campaign-library/` in the app folder, which is not committed to Git.

## What has and has not been verified

- Verified with a fake AI: the whole flow in a real browser
  (`node scripts/e2e-dm-campaigns.mjs`) and the pipeline, storage, resume and
  local API (`scripts/test-dm-campaigns.mjs`, part of `npm test`).
- **Not yet verified: a real call to the Claude API.** No key was available, so
  the request code in `server/dm/anthropic.mjs` is written from the SDK's type
  definitions and has not run against the live service. Expect to check the
  first real import together.
- Breakdown quality depends on the PDF. Scanned books without a text layer are
  read as images and may be less accurate. PDFs over 600 pages are not accepted
  by the API in one file; split them first.

## Limits to know

- The helper works only on the computer running `npm run dev`. Other devices on
  the Wi-Fi are refused.
- Costs are not capped by the app. Each campaign shows how many tokens its
  breakdown used.
- OpenAI is not wired into the DM Helper. The AI calls sit behind one small
  interface (`uploadPdf`, `json`, `ask`), so a second provider can be added.

## Code map

| Path | Role |
|---|---|
| `server/dm/schema.mjs` | Breakdown format, prompts, package assembly |
| `server/dm/analyze.mjs` | Two-pass breakdown with save-after-each-step |
| `server/dm/anthropic.mjs` | Claude API calls |
| `server/dm/store.mjs` | Disk storage in `campaign-library/` |
| `server/dm/plugin.mjs` | Local API mounted into the Vite dev server |
| `src/dm/` | Import screen, session view, run storage |

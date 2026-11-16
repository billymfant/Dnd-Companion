# Spirit of the Realm

Approved in conversation on 2026-11-16. Build one responsive webapp: splash, menu,
email/password accounts, realm selection, ten-question world creation, character
creation, and persistent text adventures. Players use Discord for conversation.

Realms support one to eight account memberships. The creator chooses 2014 5e,
2024 5e, or Story Mode, invites friends by code, and submits answers agreed on
Discord. Generation creates a public world and separately stored private DM lore.
Guests can wait in a draft realm and build characters after generation. Available
players may continue without the full party. Presence expires after two minutes;
absent characters are safe and do not participate. Returning players see a recap.

Use existing React/Vite and Supabase. Keep legacy companion routes available.
New realm tables use Supabase Auth and membership RLS independently of old PIN
tables. Only server functions can read private memory or write DM messages.
An authenticated Edge Function calls OpenAI with a server-side key. Every turn
uses a database lease and revision to prevent overlapping or duplicated turns.
Persist narration, dice, characters, quests, inventory and combat state, plus a
bounded rolling summary and private memory. Never present canned text as live AI.

The 2014 builder reuses the existing detailed rules wizard. 2024 uses a distinct
SRD-based starter builder and edition-specific AI guidance; Story Mode uses free
traits. Clearly describe automation limits and do not advertise licensed books.
All systems start at level one. AI assistance explains choices, not auto-spends.

Deployment needs a database migration, Edge Function deployment, Auth redirect
configuration and OPENAI_API_KEY. These are explicit setup steps, never silently
replace cloud persistence with browser-only campaign data.

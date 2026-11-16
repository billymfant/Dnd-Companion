# Guided adventure and character workbench

User requests a scene-based adventure instead of a chat feed, beginner-friendly
guidance through character creation including point buy, character banners and
appearance, an inventory character sheet, and a usable real AI API connection.
User prefers an API and authorizes inspecting the specified ComfyUI installation
for usable local language models. Do not obtain or reuse unrelated credentials.

## Design

Show one current scene with a location heading, atmospheric illustrated frame,
scene prose, three contextual suggested actions, and a free-form action composer.
Put the complete immutable transcript in a separate Story journal tab. Explain
the play loop, dice, skills and actions inline and offer contextual Spirit help.

Character creation becomes a short stepper: concept, class, origin, abilities,
loadout, appearance, review. Explain each stat in plain language, show exactly
what point-buy costs, swaps, bonuses and remaining points do, and offer a
recommended class-specific spread. Reuse the detailed 2014 wizard and extend
its portrait step with the same appearance controls. Keep Story Mode simpler.

The character workbench has a configurable illustrated banner, portrait or sigil,
appearance and biography, explained stats, equipment slots, inventory table,
spells/features and currency. Equip actions save only the account's own loadout;
using an item asks the DM to resolve it rather than fabricating a resource gain.

The local test server supports a real OpenAI connection configured through an
authenticated local-only settings form. The key stays in server memory or in a
gitignored server .env; never in browser storage or responses. Test connection
before marking ready, show real vs scripted status accurately, and never silently
fall back to scripted text after a live call fails. Persist world/state/private
memory when real AI is active. Keep hosted Edge Function path functional.

## Implementation and checks

- [x] Shared guided rules, scene suggestions and inventory operations with tests.
- [x] Live API transport/settings with intercepted transport tests and local routes.
- [x] Guided builder, shared appearance editor and character sheet.
- [x] Current-scene adventure and separate journal, onboarding and explanations.
- [x] Scoped persistence for appearance/equipment, compatible with existing saves.
- [x] Browser tests for create/equip/customize/guide/scene/journal/API settings.
- [x] Production build, existing rules and DB/security tests, independent review.

Actual offline Qwen3-VL-2B inference was verified through the UI: provider connect,
structured turn, saved narration and reload. OpenAI connection remains available
for a user-supplied API key. No new model downloads or paid API calls were used.

Use the subagent-driven-development skill for bounded independent backend and
domain tasks; main agent owns UI integration and verifies all cross-file contracts.

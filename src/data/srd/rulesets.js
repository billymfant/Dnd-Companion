// Selectable rule editions. Content is resolved per-ruleset in lib/rules.js
// and the srd getters. Characters created before this feature have no
// `ruleset` field — readers fall back to '2014' (the classic edition).
export const RULESETS = [
  { key: '2014', name: 'D&D 5e (2014)', short: 'The classic fifth edition.' },
  { key: '2024', name: 'D&D 5.5e (2024)', short: 'The 2024 "One D&D" revision.' },
]
export const DEFAULT_RULESET = '2024'
export const getRuleset = (key) => RULESETS.find((r) => r.key === key) || null

// Normalize any stored/absent value to a supported ruleset key.
export const resolveRuleset = (key) =>
  RULESETS.some((r) => r.key === key) ? key : '2014'

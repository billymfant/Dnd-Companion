// Scene pictures and battle boards that were made ahead of time for the built-in campaigns.
// The files live in public/campaign-art/<campaign id>/ (pictures) and .../boards/ (boards), named
// after the scene id. scripts/build-art-manifest.mjs lists them into manifest.json each time the
// app starts, so the app only ever asks for pictures that exist.
import { useEffect, useState } from 'react'

// Scenes that reuse another scene's board (same room, later moment).
const SHARED_BOARDS = {
  'delian-tomb': { scythe: 'offering', rescued: 'prayer' },
  'talisman-of-the-dark-sorrow': { tent: 'hills' },
  'the-hangover': { frontier: 'bandits' },
}

let manifest

export function loadArt() {
  manifest ??= fetch('/campaign-art/manifest.json')
    .then((response) => (response.ok ? response.json() : {}))
    .catch(() => ({}))
  return manifest
}

// Pure lookup, shared by the DM screen and the player screen.
export function findArt(art, campaignId, sceneId) {
  const entry = art?.[campaignId]
  if (!entry) return { picture: null, board: null }
  const boardId = entry.boards?.[sceneId] ? sceneId : SHARED_BOARDS[campaignId]?.[sceneId]
  const base = `/campaign-art/${campaignId}`
  return {
    picture: entry.scenes?.[sceneId] ? `${base}/${entry.scenes[sceneId]}` : null,
    board: boardId && entry.boards?.[boardId] ? { id: boardId, url: `${base}/boards/${entry.boards[boardId]}` } : null,
  }
}

// Portrait of a named character, if one was made: public/campaign-art/<campaign id>/npcs/<npc id>.jpg
export function findPortrait(art, campaignId, npcId) {
  const file = art?.[campaignId]?.npcs?.[npcId]
  return file ? `/campaign-art/${campaignId}/npcs/${file}` : null
}

// How much art a campaign has. A campaign counts as fully built when it has scene pictures.
export function artSummary(art, campaignId) {
  const entry = art?.[campaignId]
  const count = (group) => Object.keys(entry?.[group] ?? {}).length
  const summary = { pictures: count('scenes'), boards: count('boards'), portraits: count('npcs') }
  return { ...summary, built: summary.pictures > 0 }
}

export function useCampaignArt() {
  const [art, setArt] = useState(null)
  useEffect(() => {
    let alive = true
    loadArt().then((data) => { if (alive) setArt(data) })
    return () => { alive = false }
  }, [])
  return art
}

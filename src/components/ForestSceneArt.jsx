// Scene illustrations: WebP, 1600×900, each under 200 kB.
const artwork = import.meta.glob('../assets/scenes/*.webp', { eager: true, import: 'default' })

export function forestSceneArtUrl(sceneId) {
  const filename = sceneId === 'unicorn' ? 'fey-clearing.webp' : `forest-${sceneId}.webp`
  return artwork[`../assets/scenes/${filename}`]
}

// `priority` loads the picture immediately; use it when the art is the first
// thing on the page (the player-facing view). Otherwise it loads lazily.
export default function ForestSceneArt({ sceneId, alt, priority = false }) {
  return <img className="forest-art" src={forestSceneArtUrl(sceneId)} alt={alt}
    width="1600" height="900" loading={priority ? 'eager' : 'lazy'} decoding="async" />
}

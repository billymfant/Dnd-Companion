const artwork = import.meta.glob('../assets/scenes/*.{png,jpg}', { eager: true, import: 'default' })

export default function ForestSceneArt({ sceneId, alt }) {
  const filename = sceneId === 'unicorn' ? 'fey-clearing.png' : `forest-${sceneId}.jpg`
  return <img className="forest-art" src={artwork[`../assets/scenes/${filename}`]} alt={alt} />
}

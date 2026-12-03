// Lists the scene pictures and battle boards in public/campaign-art into manifest.json.
// Runs automatically before `npm run dev` and `npm run build`, so dropping a new image into a
// campaign folder is enough: restart the app and it appears.
//
//   public/campaign-art/<campaign id>/<scene id>.jpg          picture for narrating a scene
//   public/campaign-art/<campaign id>/boards/<scene id>.jpg   top-down board with grid and tokens
//   public/campaign-art/<campaign id>/npcs/<npc id>.jpg       portrait of a named character
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const IMAGE = /\.(jpe?g|png|webp)$/i

export function listArt(root) {
  const manifest = {}
  if (!existsSync(root)) return manifest
  const images = (dir) => Object.fromEntries(!existsSync(dir) ? [] : readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && IMAGE.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry) => [entry.name.replace(IMAGE, ''), entry.name]))
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const scenes = images(join(root, entry.name))
    const boards = images(join(root, entry.name, 'boards'))
    const npcs = images(join(root, entry.name, 'npcs'))
    if (Object.keys(scenes).length || Object.keys(boards).length || Object.keys(npcs).length) manifest[entry.name] = { scenes, boards, npcs }
  }
  return manifest
}

if (process.argv[1]?.endsWith('build-art-manifest.mjs')) {
  const root = join(process.cwd(), 'public', 'campaign-art')
  mkdirSync(root, { recursive: true })
  const manifest = listArt(root)
  writeFileSync(join(root, 'manifest.json'), `${JSON.stringify(manifest, null, 1)}\n`)
  const count = Object.values(manifest).reduce((n, { scenes, boards, npcs }) => n + Object.keys(scenes).length + Object.keys(boards).length + Object.keys(npcs).length, 0)
  console.log(`Campaign art: ${count} image(s) in ${Object.keys(manifest).length} campaign(s).`)
}

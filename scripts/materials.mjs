// Packs and unpacks the materials that are not saved on GitHub, so the whole project can be
// moved to another computer through a cloud drive:
//   campaign-art-originals/   full-size original pictures
//   campaigns/                the adventure PDFs
//   public/campaign-maps/     scanned map pages for the Map tab
//
//   node scripts/materials.mjs pack            -> artifacts/spirit-materials.zip (upload this)
//   node scripts/materials.mjs unpack [zip]    -> puts the folders back into the project
// Without a path, unpack uses the newest spirit-materials*.zip in the project or in Downloads.
// The AI key (.env) is never packed.
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const FOLDERS = ['campaign-art-originals', 'campaigns', 'public/campaign-maps']
const NAME = 'spirit-materials.zip'
const root = process.cwd()
// Windows ships a tar that reads and writes zip files; Git Bash's own tar does not.
const tar = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\Windows', 'System32', 'tar.exe') : 'tar'
const run = (args) => spawnSync(tar, args, { cwd: root, stdio: 'inherit' }).status === 0

function pack() {
  const present = FOLDERS.filter((folder) => existsSync(join(root, folder)))
  if (!present.length) return fail('There are no materials in this project to pack.')
  mkdirSync(join(root, 'artifacts'), { recursive: true })
  const target = join(root, 'artifacts', NAME)
  rmSync(target, { force: true })
  if (!run(['-a', '-c', '-f', target, ...present])) return fail('Packing failed.')
  console.log(`Packed ${present.join(', ')}\n-> ${target} (${Math.round(statSync(target).size / 1e6)} MB)\nUpload this file to your drive.`)
}

function newestZip() {
  const places = [root, join(root, 'artifacts'), join(homedir(), 'Downloads')]
  return places.flatMap((dir) => !existsSync(dir) ? [] : readdirSync(dir)
    .filter((name) => /^spirit-materials.*\.zip$/i.test(name)).map((name) => join(dir, name)))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0]
}

function unpack(given) {
  const zip = given ? resolve(given) : newestZip()
  if (!zip || !existsSync(zip)) return fail(`Could not find ${NAME}. Download it from your drive into the Downloads folder, then run this again.`)
  if (!run(['-x', '-f', zip])) return fail('Unpacking failed.')
  console.log(`Materials restored from ${zip}`)
}

function fail(message) { console.error(message); process.exitCode = 1 }

const [command, path] = process.argv.slice(2)
if (command === 'pack') pack()
else if (command === 'unpack') unpack(path)
else fail('Use: node scripts/materials.mjs pack   or   node scripts/materials.mjs unpack [zip]')

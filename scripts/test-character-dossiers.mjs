import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { characterArt } from '../src/data/character-art.js'
import { makePremade, premades } from '../src/data/companion-premades.js'
import { makeWinterPremade, winterPremades } from '../src/data/winter-party.js'

test('every premade has a full-body illustration, a separate banner, and a sheet palette', () => {
  const styles = readFileSync(new URL('../src/pages/companion-print.css', import.meta.url), 'utf8')
  const distinctPortraits = new Set()
  for (const [entries, build] of [[premades, makePremade], [winterPremades, makeWinterPremade]]) {
    for (const entry of entries) {
      const sheet = build(entry)
      const art = characterArt(sheet.premadeId)
      assert.ok(art, `Missing artwork registration for ${entry.id}`)
      distinctPortraits.add(art.portrait)
      assert.notEqual(art.portrait, art.banner)
      assert.ok(styles.includes(`[data-character-skin="${art.skin}"]`))
      for (const path of [art.portrait, art.banner]) {
        const image = readFileSync(new URL(`../public${path}`, import.meta.url))
        assert.equal(image.toString('ascii', 8, 12), 'WEBP')
      }
    }
  }
  assert.equal(distinctPortraits.size, premades.length, 'only named versions across levels share artwork')
})

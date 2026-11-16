import test from 'node:test'
import assert from 'node:assert/strict'
import { SupabaseStore } from '../server/store.mjs'

test('Supabase adapter accepts empty insert responses and protects revision comparisons', async () => {
  const id = '11111111-1111-4111-8111-111111111111'
  let row
  const store = new SupabaseStore('https://storage.example', 'server-key', async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer server-key')
    if (options.method === 'POST') { row = JSON.parse(options.body); return new Response(null, { status: 201 }) }
    if (options.method === 'PATCH') {
      const expected = Number(new URL(url).searchParams.get('revision').replace('eq.', ''))
      if (row.revision !== expected) return Response.json([])
      row = { ...row, ...JSON.parse(options.body) }
      return Response.json([row])
    }
    return Response.json([row])
  })
  await store.create({ id, codeHash: 'a'.repeat(64), name: 'Road', revision: 0 })
  assert.equal((await store.read(id)).name, 'Road')
  assert.equal(await store.cas(id, 0, { id, name: 'New Road' }), true)
  assert.equal(await store.cas(id, 0, { id, name: 'Stale Road' }), false)
  assert.equal((await store.read(id)).name, 'New Road')
})

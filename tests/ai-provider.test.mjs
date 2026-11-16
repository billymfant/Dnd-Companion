import test from 'node:test'
import assert from 'node:assert/strict'
import { OpenAIProvider } from '../server/provider.mjs'
import { proposal } from './fixtures.mjs'

test('Responses adapter requests strict structured output and extracts output_text', async () => {
  let body
  const provider = new OpenAIProvider({ key: 'test-secret', model: 'configured-model', request: async (_url, init) => {
    body = JSON.parse(init.body)
    return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(proposal()) }] }] })
  } })
  const result = await provider.generate({ kind: 'start', party: [] })
  assert.match(result.narration, /lantern/)
  assert.equal(body.store, false)
  assert.equal(body.text.format.strict, true)
  assert.equal(body.model, 'configured-model')
  assert.equal(body.input.includes('test-secret'), false)
})

test('provider errors, refusals, incomplete responses and timeouts are safe and retryable', async () => {
  const cases = [
    async () => new Response('key-secret details', { status: 401 }),
    async () => Response.json({ status: 'incomplete', output: [] }),
    async () => Response.json({ status: 'completed', output: [{ content: [{ type: 'refusal', refusal: 'No' }] }] }),
    async () => { throw new Error('network secret') },
  ]
  for (const request of cases) {
    const provider = new OpenAIProvider({ key: 'secret', model: 'test', request })
    await assert.rejects(provider.generate({}), error => !error.message.includes('secret') && error.status === 503)
  }
  await assert.rejects(new OpenAIProvider({}).generate({}), /OPENAI_API_KEY/)
})

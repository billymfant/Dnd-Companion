// Claude transport for the DM Helper. Runs only in the local Node server; the
// API key is read from the environment and never reaches the browser.
import Anthropic, { toFile } from '@anthropic-ai/sdk'
import { createReadStream } from 'node:fs'

// If a safety classifier declines a request, let the API retry it on its
// default fallback model inside the same call instead of failing the import.
const FALLBACK = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }

function explain(error) {
  if (error instanceof Anthropic.AuthenticationError) return 'The Claude API key was rejected. Check ANTHROPIC_API_KEY in your .env file.'
  if (error instanceof Anthropic.PermissionDeniedError) return 'This API key is not allowed to use that model or feature.'
  if (error instanceof Anthropic.RateLimitError) return 'Claude is rate-limiting this key right now. Wait a minute and press Retry.'
  if (error instanceof Anthropic.BadRequestError) return `Claude rejected the request: ${error.message}`
  if (error instanceof Anthropic.APIConnectionError) return 'Could not reach the Claude API. Check your internet connection and press Retry.'
  if (error instanceof Anthropic.APIError) return `The Claude API returned an error (${error.status ?? 'unknown'}). Press Retry.`
  return error?.message || 'The AI request failed.'
}

const usageOf = (message) => ({
  input: message.usage?.input_tokens || 0,
  output: message.usage?.output_tokens || 0,
  cacheRead: message.usage?.cache_read_input_tokens || 0,
  cacheWrite: message.usage?.cache_creation_input_tokens || 0,
})

// The PDF goes first and is marked cacheable, so the outline pass and every
// section pass after it reuse the same cached copy of the book.
const pdfBlock = (fileId) => ({
  type: 'document',
  source: { type: 'file', file_id: fileId },
  cache_control: { type: 'ephemeral' },
})

export function createAnthropicAI({ model = 'claude-opus-5-5' } = {}) {
  const client = new Anthropic()

  return {
    model,

    async uploadPdf(path, filename) {
      try {
        const uploaded = await client.files.upload({
          file: await toFile(createReadStream(path), filename || 'adventure.pdf', { type: 'application/pdf' }),
        })
        return uploaded.id
      } catch (error) { throw new Error(explain(error)) }
    },

    async json({ fileId, system, prompt, schema }) {
      let message
      try {
        message = await client.beta.messages.stream({
          model,
          max_tokens: 64000,
          ...FALLBACK,
          system,
          output_config: { effort: 'high', format: { type: 'json_schema', schema } },
          messages: [{ role: 'user', content: [pdfBlock(fileId), { type: 'text', text: prompt }] }],
        }).finalMessage()
      } catch (error) { throw new Error(explain(error)) }
      if (message.stop_reason === 'refusal') throw new Error('The AI declined to process this part of the adventure.')
      if (message.stop_reason === 'max_tokens') throw new Error('This section was too long to break down in one pass.')
      const text = message.content.filter((block) => block.type === 'text').map((block) => block.text).join('')
      try { return { value: JSON.parse(text), usage: usageOf(message) } }
      catch { throw new Error('The AI returned a breakdown that could not be read. Press Retry.') }
    },

    // Yields the answer as it is written so the DM sees it immediately.
    async *ask({ system, campaignContext, question, fileId }) {
      try {
        const stream = client.beta.messages.stream({
          model,
          max_tokens: 8000,
          ...FALLBACK,
          system,
          output_config: { effort: 'low' },
          messages: [{
            role: 'user',
            content: [
              ...(fileId ? [pdfBlock(fileId)] : []),
              { type: 'text', text: `Adventure breakdown:\n${campaignContext}`, cache_control: { type: 'ephemeral' } },
              { type: 'text', text: question },
            ],
          }],
        })
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') yield event.delta.text
        }
        const message = await stream.finalMessage()
        if (message.stop_reason === 'refusal') yield '\n\nThe AI declined to answer that. Try rephrasing the question.'
      } catch (error) { throw new Error(explain(error)) }
    },
  }
}

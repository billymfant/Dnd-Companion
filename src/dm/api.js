// Browser client for the DM Helper's local API (server/dm/plugin.mjs).
// The AI parts (importing a PDF, asking the helper) run on the owner's computer, not on the hosted site.
const OFFLINE = import.meta.env?.PROD
  ? 'This part uses the AI helper, which only runs on your home computer. The built-in campaigns work here without it.'
  : 'The DM Helper server is not running. Start the app with "npm run dev".'

async function call(path, options) {
  let response
  try { response = await fetch(`/api/dm/${path}`, options) }
  catch { throw new Error(OFFLINE) }
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(body?.error || 'The DM Helper could not complete that request.')
  if (!body) throw new Error(OFFLINE)
  return body
}

export const dmStatus = () => call('status')
export const listCampaigns = () => call('campaigns').then((data) => data.campaigns)
export const getCampaign = (id) => call(`campaigns/${id}`)
export const retryCampaign = (id) => call(`campaigns/${id}/retry`, { method: 'POST' })
export const deleteCampaign = (id) => call(`campaigns/${id}`, { method: 'DELETE' })
export const uploadCampaign = (title, file) => call(
  `campaigns?title=${encodeURIComponent(title)}&filename=${encodeURIComponent(file.name)}`,
  { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file },
)

// Streams the helper's answer; onText receives the full answer so far.
export async function askHelper(id, body, onText, signal) {
  let response
  try { response = await fetch(`/api/dm/campaigns/${id}/ask`, { method: 'POST', body: JSON.stringify(body), signal }) }
  catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error(OFFLINE)
  }
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.error || 'The helper could not answer.')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    text += decoder.decode(value, { stream: true })
    onText(text)
  }
  return text
}

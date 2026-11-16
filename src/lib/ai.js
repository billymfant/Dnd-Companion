const SAVES = 'questbound-memberships-v1'
const ACTIVE = 'questbound-active-v1'
// getRandomValues is available on LAN HTTP origins where randomUUID is not.
function commandId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`
}
export function savedMemberships() {
  try { const value = JSON.parse(localStorage.getItem(SAVES) || '[]'); return Array.isArray(value) ? value : [] } catch { return [] }
}
export function activeMembership() {
  return savedMemberships().find(s => s.campaignId === localStorage.getItem(ACTIVE)) || null
}
export function saveMembership(membership) {
  const all = savedMemberships().filter(s => s.campaignId !== membership.campaignId)
  localStorage.setItem(SAVES, JSON.stringify([...all, membership]))
  selectMembership(membership.campaignId)
}
export function selectMembership(id) { id ? localStorage.setItem(ACTIVE, id) : localStorage.removeItem(ACTIVE) }
export async function aiRequest(path, options = {}, membership = activeMembership()) {
  let response
  try {
    response = await fetch(`/api${path}`, { ...options, headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(membership ? { Authorization: `Bearer ${membership.token}` } : {}), ...options.headers,
    } })
  } catch { throw new Error('Cannot reach the game server. Check your connection and that the server is running.') }
  const data = await response.json().catch(() => null)
  if (!data) throw new Error('The AI game server is unavailable. Start it with npm run server, then reconnect.')
  if (!response.ok) throw new Error(data.error || 'The request could not be completed.')
  return data
}
export async function submitCommand(membership, command) {
  const key = `questbound-command-${membership.campaignId}`
  const signature = JSON.stringify(command)
  let previous
  try { previous = JSON.parse(sessionStorage.getItem(key)) } catch {}
  const id = previous?.signature === signature ? previous.id : commandId()
  sessionStorage.setItem(key, JSON.stringify({ signature, id }))
  const result = await aiRequest(`/campaigns/${membership.campaignId}/commands`, { method: 'POST', body: JSON.stringify({ ...command, id }) }, membership)
  sessionStorage.removeItem(key)
  return result
}

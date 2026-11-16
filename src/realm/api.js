import { supabase, isSupabaseConfigured } from '../lib/supabase.js'

export function friendlyError(error) {
  const text = error?.message || String(error || 'Something went wrong. Please try again.')
  if (/schema cache|relation .* does not exist|could not find the (table|function)/i.test(text)) return 'Realm storage is not ready yet. The app host needs to finish the realm setup.'
  if (/failed to fetch|networkerror|load failed/i.test(text)) return 'Could not connect. Check your connection and try again. Your saved progress is safe.'
  return text
}
async function result(promise) {
  if (!isSupabaseConfigured) throw new Error('The app host needs to connect campaign storage before you can play.')
  const { data, error, status } = await promise
  if(error && status===401)await supabase.auth.signOut({scope:'local'})
  if (error) throw new Error(friendlyError(error))
  return data
}
export const listRealms = () => result(supabase.from('realms').select('*,realm_members(user_id)').order('created_at', { ascending: false }))
export const createRealm = (values, displayName) => result(supabase.rpc('create_realm', { p_name: values.name.trim(), p_ruleset: values.ruleset, p_capacity: Number(values.capacity), p_display_name: displayName }))
export const joinRealm = (code, displayName) => result(supabase.rpc('join_realm', { p_code: code.trim(), p_display_name: displayName }))
export const saveAnswers = (id, answers) => result(supabase.rpc('save_realm_answers', { p_realm: id, p_answers: answers }))
export const saveHero = (id, sheet) => result(supabase.rpc('save_realm_hero', { p_realm: id, p_name: sheet.identity.name, p_sheet: sheet }))
export const customizeHero = (id, customization) => result(supabase.rpc('customize_realm_hero', { p_realm:id, p_customization:customization }))
export const equipHeroItem = (id, itemId, equipped) => result(supabase.rpc('equip_realm_item', { p_realm:id, p_item_id:itemId, p_equipped:equipped }))
export const touchRealm = (id, present, read = null) => result(supabase.rpc('touch_realm', { p_realm: id, p_present: present, p_read: read }))
export const olderEvents = (id, before) => result(supabase.from('realm_events').select('*').eq('realm_id', id).lt('id', before).order('id', { ascending: false }).limit(100))
export async function loadRealm(id) {
  const [realm, members, heroes, events] = await Promise.all([
    result(supabase.from('realms').select('*').eq('id', id).single()),
    result(supabase.from('realm_members').select('*').eq('realm_id', id).order('joined_at')),
    result(supabase.from('realm_heroes').select('*').eq('realm_id', id)),
    result(supabase.from('realm_events').select('*').eq('realm_id', id).order('id', { ascending: false }).limit(100)),
  ])
  return { realm, members, heroes, events: events.reverse() }
}
export async function askSpirit(id, mode, values = {}) {
  const { data, error } = await supabase.functions.invoke('spirit', { body: { realm_id: id, mode, request_id: values.request_id || crypto.randomUUID(), ...values } })
  if (error) {
    let message = error.message
    try { const body = await error.context.json(); message = body.error || message } catch { /* Transport failure has no JSON response. */ }
    if (/failed to send|failed to fetch/i.test(message)) message = 'The Spirit is not reachable. Your progress is saved; try again or ask the host to check the AI service.'
    throw new Error(friendlyError({ message }))
  }
  if (data?.error) throw new Error(data.error)
  return data
}

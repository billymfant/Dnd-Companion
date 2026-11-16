import { supabase } from '../lib/supabase.js'

export const isPlaytest=import.meta.env.DEV && import.meta.env.VITE_SPIRIT_PREVIEW==='true'
export async function aiSettingsRequest(path='',body,method){
  if(!isPlaytest)throw new Error('The online realm host configures the AI connection on the server.')
  const {data:{session}}=await supabase.auth.getSession()
  if(!session)throw new Error('Sign in to configure the local AI connection.')
  const response=await fetch(`/__preview/preview-admin/ai/${path||'status'}`,{method:method || (body?'POST':'GET'),headers:{Authorization:`Bearer ${session.access_token}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})})
  const result=await response.json()
  if(!response.ok)throw new Error(result.error || result.message || 'Could not connect the AI service.')
  return result
}
export function notifyAI(){window.dispatchEvent(new Event('spirit-ai-status'))}

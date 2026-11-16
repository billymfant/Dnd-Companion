import { useEffect, useState } from 'react'
import { aiSettingsRequest, isPlaytest } from './aiSettings.js'
import { supabase } from '../lib/supabase.js'

export default function PreviewBar(){
  const [status,setStatus]=useState(null)
  useEffect(()=>{
    if(!isPlaytest)return
    const refresh=()=>aiSettingsRequest().then(setStatus).catch(()=>setStatus(null))
    refresh();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{setTimeout(refresh,0)})
    window.addEventListener('spirit-ai-status',refresh)
    const timer=setInterval(refresh,30000)
    return()=>{subscription.unsubscribe();window.removeEventListener('spirit-ai-status',refresh);clearInterval(timer)}
  },[])
  if(!isPlaytest)return null
  return <div className={`sr-preview-bar ${status?.ready?'is-live':''}`}><span>LOCAL PLAYTEST · {status?.ready?`${status.provider==='local-qwen'?'Experimental local AI':'Live AI'}: ${status.model}`:'Scripted sample narration'} · Saves stay on this computer</span><a href="/ai-settings">{status?.ready?'AI settings':'Connect real AI'} ↗</a></div>
}

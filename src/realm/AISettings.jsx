import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { aiSettingsRequest, isPlaytest, notifyAI } from './aiSettings.js'
import { Busy, Field, Notice, PageHeading, RealmHeader } from './components.jsx'

export default function AISettings(){
  const [status,setStatus]=useState(null),[key,setKey]=useState(''),[model,setModel]=useState('gpt-4.1-mini'),[provider,setProvider]=useState('openai'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
  useEffect(()=>{if(isPlaytest)aiSettingsRequest().then(value=>{setStatus(value);if(value.ready)setProvider(value.provider)}).catch(e=>setError(e.message))},[])
  async function connect(e){
    e.preventDefault();setBusy(true);setError('');setMessage('')
    try{const next=await aiSettingsRequest('connect',{provider,...(provider==='openai'?{api_key:key,model}:{})});setStatus(next);setKey('');notifyAI();setMessage('Connection tested. Your next action will be answered by the live Spirit.')}
    catch(e){setError(e.message)}finally{setBusy(false)}
  }
  async function disconnect(){setBusy(true);setError('');try{await aiSettingsRequest('disconnect',{},'POST');setStatus(await aiSettingsRequest());notifyAI();setMessage('Live AI disconnected. Sample mode is active.')}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <div className="sr-app"><RealmHeader back="/realms"/><main className="sr-main sr-ai-settings">
    <PageHeading eyebrow="BRING THE SPIRIT TO LIFE" title="Connect your dungeon master.">Connect an API for real realm creation, character guidance and gameplay.</PageHeading>
    {isPlaytest?<>
      <section className="sr-connection-status"><span className={`sr-dot ${status?.ready?'is-live':''}`}/><strong>{status?.label||'Checking connection…'}</strong><p>{status?.ready?'Live responses use your chosen model. Your campaign still saves on this computer.':'The playtest uses clearly marked sample narration until you connect a provider.'}</p></section>
      <form onSubmit={connect}>
        <Field label="Provider"><select value={provider} onChange={e=>{setProvider(e.target.value);setError('');setMessage('')}}><option value="openai">OpenAI API</option><option value="local-qwen">Local Qwen API · existing ComfyUI model</option></select></Field>
        {provider==='openai'?<>
          <Field label="API key" hint="Sent only to the local server and OpenAI. Kept in server memory, never in browser storage. Restarting the server clears a key entered here."><input type="password" value={key} onChange={e=>setKey(e.target.value)} autoComplete="off" spellCheck={false} required placeholder="Paste your API key here privately"/></Field>
          <Field label="Model" hint="Use a model with Responses structured output support. The default is gpt-4.1-mini."><input value={model} onChange={e=>setModel(e.target.value)} required maxLength={100}/></Field>
          <p className="sr-footnote">Connecting sends a small test request. Your provider charges API usage to your account. Each generated realm, answer and adventure turn uses the connected API.</p>
        </>:<Notice><strong>Qwen3-VL-2B-Instruct</strong><br/>Uses the model already installed in your ComfyUI folder through a localhost API. No API key or model download is required. It uses your GPU and may be less consistent with complex D&D rules than a larger hosted model. If it is still loading, wait a moment and retry.</Notice>}
        {error&&<Notice error>{error}</Notice>}{message&&<Notice>{message}</Notice>}{busy&&<Busy>Testing the connection…</Busy>}
        <div className="sr-actions"><button className="sr-button" disabled={busy||(provider==='openai'&&!key.trim())}>Test & connect AI ↗</button>{status?.ready&&<button type="button" className="sr-secondary" disabled={busy} onClick={disconnect}>Disconnect</button>}</div>
      </form>
      <details className="sr-help-disclosure"><summary>Where do I get an API key?</summary><p>Create a key in your <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">OpenAI API account ↗</a> and enable API billing. Paste it in the private field above. Keep it out of chat messages and source files.</p><p>Hosted multiplayer uses the Supabase Edge Function’s server secrets. The local Qwen option uses this computer only.</p></details>
    </>:<Notice>Your realm host manages the AI key through server configuration. Keys are never placed in the browser.</Notice>}
    <Link to="/realms" className="sr-back">← Return to your realms</Link>
  </main></div>
}

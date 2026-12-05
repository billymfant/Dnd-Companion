import { useEffect, useRef, useState } from 'react'
import { dmStatus, listCampaigns, uploadCampaign, retryCampaign, deleteCampaign } from './api.js'

const button = 'rounded border border-gold px-3 py-2 text-gold hover:bg-gold-soft disabled:opacity-50'
const field = 'rounded border border-panel-2 bg-ink px-3 py-2 text-parchment'
const panel = 'grid gap-3 rounded-lg border border-panel-2 bg-panel p-4'

function Progress({ entry }) {
  const { done, total, label } = entry.progress
  return <div className="grid gap-1" role="status">
    <span>{label}{total > 0 && ` · section ${Math.min(done + 1, total)} of ${total}`}</span>
    <progress className="w-full" max={total || undefined} value={total ? done : undefined} />
    <span className="text-sm text-muted">Long books take several minutes. You can leave this page; the breakdown keeps going while the app is running.</span>
  </div>
}

// Upload an adventure PDF and watch the AI break it down. `onChange` receives
// the campaign list whenever it changes, so the page can offer ready ones.
export default function CampaignLibrary({ onChange }) {
  const [status, setStatus] = useState(null)
  const [entries, setEntries] = useState([])
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState('')
  const fileRef = useRef(null)
  const analyzing = entries.some((entry) => entry.status === 'analyzing')

  async function refresh() {
    try {
      const rows = await listCampaigns()
      setEntries(rows)
      onChange?.(rows)
    } catch (e) { setError(e.message) }
  }

  useEffect(() => {
    dmStatus().then(setStatus).catch((e) => setError(e.message))
    refresh()
  }, [])

  // Poll only while a breakdown is running.
  useEffect(() => {
    if (!analyzing) return undefined
    const timer = setInterval(refresh, 2500)
    return () => clearInterval(timer)
  }, [analyzing])

  async function add(event) {
    event.preventDefault()
    const file = fileRef.current.files[0]
    if (!title.trim() || !file) return
    if (!/\.pdf$/i.test(file.name)) { setError('Choose a PDF file.'); return }
    setBusy(true); setError('')
    try {
      await uploadCampaign(title.trim(), file)
      setTitle('')
      fileRef.current.value = ''
      await refresh()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function act(action, id) {
    setError('')
    try { await action(id); setConfirming(''); await refresh() } catch (e) { setError(e.message) }
  }

  return <section className={panel} aria-labelledby="dm-library">
    <h2 id="dm-library" className="text-xl text-gold">Your campaigns</h2>
    <p>Add an adventure PDF. The helper reads it and splits it into scenes with read-aloud text, DM notes, characters, encounters and advice for each one.</p>

    {status && !status.configured && <div className="grid gap-1 rounded border border-gold p-3" role="note">
      <strong>One-time setup: add your AI key</strong>
      <span>Open the file <code>.env</code> in the app folder (copy <code>.env.example</code> if it does not exist), add the line <code>ANTHROPIC_API_KEY=your-key</code>, then stop and restart <code>npm run dev</code>. The key stays on this computer.</span>
    </div>}

    <form className="flex flex-wrap items-end gap-3" onSubmit={add}>
      <label className="grid gap-1">Campaign name<input className={field} required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="grid gap-1">Adventure PDF<input className={field} type="file" ref={fileRef} required accept=".pdf,application/pdf" /></label>
      <button className={button} disabled={busy || status?.configured === false} aria-busy={busy}>{busy ? 'Uploading…' : 'Break down this adventure'}</button>
    </form>
    <p className="text-sm text-muted">The breakdown uses your AI account and is billed to it. A short adventure costs little; a full campaign book costs noticeably more. The token count is shown on each campaign afterwards.</p>
    {error && <p role="alert" className="text-parchment">⚠ {error}</p>}

    {entries.length > 0 && <ul className="grid gap-3" aria-label="Imported campaigns">
      {entries.map((entry) => <li key={entry.id} className="grid gap-2 rounded border border-panel-2 p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <strong>{entry.title}</strong>
          <span className="text-sm text-muted">{entry.filename}</span>
        </div>
        {entry.status === 'analyzing' && <Progress entry={entry} />}
        {entry.status === 'failed' && <div className="grid gap-2">
          <p role="alert">The breakdown stopped: {entry.error}</p>
          <div><button className={button} onClick={() => act(retryCampaign, entry.id)}>Retry from where it stopped</button></div>
        </div>}
        {entry.status === 'ready' && <span className="text-sm text-muted">
          Ready · {entry.sceneCount} scenes{entry.levelMin > 0 && ` · levels ${entry.levelMin}${entry.levelMax > entry.levelMin ? `–${entry.levelMax}` : ''}`}
          {` · ${Math.round((entry.usage.input + entry.usage.cacheRead + entry.usage.cacheWrite) / 1000)}k tokens read, ${Math.round(entry.usage.output / 1000)}k written`}
        </span>}
        {entry.status !== 'analyzing' && (confirming === entry.id
          ? <div className="flex flex-wrap items-center gap-2">
            <span>Delete this campaign and its breakdown from this computer?</span>
            <button className={button} onClick={() => act(deleteCampaign, entry.id)}>Delete</button>
            <button className={button} onClick={() => setConfirming('')}>Keep</button>
          </div>
          : <div><button className="sr-text-button" onClick={() => setConfirming(entry.id)}>Delete campaign</button></div>)}
      </li>)}
    </ul>}
  </section>
}

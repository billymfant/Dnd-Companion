import { useEffect, useRef, useState } from 'react'

function requestFiles(mode, operation) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('dnd-campaign-sources', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('campaigns', { keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('campaigns', mode)
      const action = operation(transaction.objectStore('campaigns'))
      transaction.oncomplete = () => { db.close(); resolve(action.result) }
      transaction.onabort = () => { db.close(); reject(transaction.error) }
    }
  })
}

export default function CampaignFiles({ userId }) {
  const [entries, setEntries] = useState([])
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)
  useEffect(() => {
    let active = true
    requestFiles('readonly', (store) => store.getAll()).then((rows) => {
      if (active) setEntries(rows.filter((row) => row.userId === userId))
    }).catch(() => { if (active) setError('Could not open campaign storage on this device.') })
    return () => { active = false }
  }, [userId])

  async function add(event) {
    event.preventDefault()
    const files = Array.from(inputRef.current.files)
    if (!title.trim() || !files.length) return
    if (files.some((file) => !/\.(pdf|jpg|jpeg|png|webp)$/i.test(file.name))) {
      setError('Choose PDFs or JPG, PNG, or WebP maps.')
      return
    }
    setBusy(true)
    setError('')
    const entry = { id: crypto.randomUUID(), userId, title: title.trim(), files }
    try {
      await requestFiles('readwrite', (store) => store.add(entry))
      setEntries((current) => [...current, entry])
      setTitle('')
      inputRef.current.value = ''
    } catch { setError('Could not save these files. Check that browser storage is available and try again.') }
    finally { setBusy(false) }
  }

  function download(file) {
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <details className="space-y-3 rounded-lg border border-panel-2 bg-panel p-4">
    <summary className="cursor-pointer font-semibold text-gold">Add campaign files</summary>
    <p>Save your adventure PDF and maps together on this device. To have a campaign built into the app, attach those files in Codex or give Codex their folder path.</p>
    <form className="grid gap-3" onSubmit={add}>
      <label className="grid gap-1">Campaign name<input required maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} className="rounded border border-panel-2 bg-ink px-3 py-2" /></label>
      <label className="grid gap-1">Adventure PDF and maps<input type="file" ref={inputRef} required multiple accept=".pdf,.jpg,.jpeg,.png,.webp" /></label>
      <button type="submit" className="sr-secondary justify-self-start" disabled={busy}>{busy ? 'Saving files…' : 'Save campaign files'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {entries.length > 0 && <ul className="grid gap-3" aria-label="Saved campaign files">
      {entries.map((entry) => <li key={entry.id}>
        <strong>{entry.title}</strong>
        <span className="ml-2 text-sm text-muted">Files saved · Awaiting adaptation</span>
        <ul>{entry.files.map((file, index) => <li key={index}><button type="button" className="sr-text-button break-all" onClick={() => download(file)}>{file.name} · Download</button></li>)}</ul>
      </li>)}
    </ul>}
  </details>
}

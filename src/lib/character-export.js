// Download a sheet as JSON. The file name comes from the character's name
// (ASCII letters and digits only), or "character" when there is no usable name.
export function exportFilename(sheet) {
  const base = String(sheet?.identity?.name ?? '').normalize('NFKD').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()
  return `${base || 'character'}.json`
}

export function downloadCharacter(sheet) {
  const filename = exportFilename(sheet).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()
  const file = new Blob([JSON.stringify({ version: 1, sheet }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

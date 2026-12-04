import { useMemo } from 'react'
import { qrMatrix } from './qr.js'

const QUIET = 4

export default function QrCode({ value, label }) {
  const { size, path } = useMemo(() => {
    const matrix = qrMatrix(value)
    const cells = matrix.flatMap((row, y) => row.flatMap((dark, x) => dark ? [`M${x + QUIET} ${y + QUIET}h1v1h-1z`] : []))
    return { size: matrix.length + QUIET * 2, path: cells.join('') }
  }, [value])
  return <svg role="img" aria-label={label} className="bg-parchment text-ink h-48 w-48 rounded"
    viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges">
    <path d={path} fill="currentColor" />
  </svg>
}

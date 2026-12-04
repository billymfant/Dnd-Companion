import { useEffect, useRef, useState } from 'react'

export default function DeleteControl({ name, onDelete, buttonClass = 'sr-secondary', className = 'cl-confirm', description, label = 'Delete' }) {
  const [asking, setAsking] = useState(false)
  const keep = useRef(null)
  const trigger = useRef(null)
  const wasAsking = useRef(false)
  useEffect(() => {
    if (asking) keep.current?.focus()
    else if (wasAsking.current) trigger.current?.focus()
    wasAsking.current = asking
  }, [asking])

  if (!asking) return <button ref={trigger} type="button" className={buttonClass}
    aria-label={label === 'Delete' ? `Delete ${name}` : label} onClick={() => setAsking(true)}>{label}</button>
  return <div className={className} role="group" aria-label={`Delete ${name}?`}>
    <p>Delete {name}? {description ?? 'This cannot be undone.'}</p>
    <button type="button" className={buttonClass} onClick={onDelete}>Yes, delete</button>
    <button ref={keep} type="button" className={buttonClass} onClick={() => setAsking(false)}>Keep</button>
  </div>
}

export class GameError extends Error {
  constructor(message, status = 400) { super(message); this.status = status }
}
export function requireThat(condition, message, status = 400) {
  if (!condition) throw new GameError(message, status)
}
export function text(value, label, max = 80) {
  requireThat(typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max, `${label} must be 1–${max} characters.`)
  return value.trim()
}

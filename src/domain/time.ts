// Fechas: ISO 8601 en UTC (formato exacto de Date#toISOString) y zona IANA capturada.

export function nowIso(): string {
  return new Date().toISOString()
}

/** true si el valor es una fecha ISO UTC con el mismo formato que produce toISOString. */
export function isIsoUtc(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toISOString() === value
}

export function isValidTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}

/** Zona IANA del dispositivo; cae a UTC si el entorno no la informa. */
export function detectTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return isValidTimeZone(zone) ? zone : 'UTC'
  } catch {
    return 'UTC'
  }
}

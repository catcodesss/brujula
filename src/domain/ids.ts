// Identificadores: UUID v4 generados con crypto.randomUUID.
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function newId(): string {
  return crypto.randomUUID()
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_V4.test(value)
}

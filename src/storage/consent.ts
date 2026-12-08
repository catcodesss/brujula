// Consentimiento de almacenamiento. Predeterminado: "Usar sin guardar".
// Sin consentimiento no se escriben datos de sesión ni preferencias identificables.
import { isIsoUtc } from '../domain/time'

export const CONSENT_KEY = 'consent'

export type ConsentChoice = 'session-only' | 'save-on-device'

export interface ConsentRecord {
  key: typeof CONSENT_KEY
  schemaVersion: 1
  choice: ConsentChoice
  decidedAt: string
}

/** Sin registro significa que aún no hay decisión: se usa "Usar sin guardar". */
export function effectiveChoice(record: ConsentRecord | null): ConsentChoice {
  return record?.choice === 'save-on-device' ? 'save-on-device' : 'session-only'
}

export function parseConsent(raw: unknown): ConsentRecord | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (r.key !== CONSENT_KEY || r.schemaVersion !== 1) return null
  if (r.choice !== 'session-only' && r.choice !== 'save-on-device') return null
  if (!isIsoUtc(r.decidedAt)) return null
  return { key: CONSENT_KEY, schemaVersion: 1, choice: r.choice, decidedAt: r.decidedAt }
}

export function makeConsent(choice: ConsentChoice, decidedAt: string): ConsentRecord {
  return { key: CONSENT_KEY, schemaVersion: 1, choice, decidedAt }
}

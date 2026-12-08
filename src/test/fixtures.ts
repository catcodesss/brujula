// Datos ficticios para pruebas. Nunca datos reales.
import { createSession } from '../domain/session'
import type { Action, Direction, Rating, Session } from '../domain/types'

export const NOW = '2026-01-10T10:00:00.000Z'
export const LATER = '2026-01-11T10:00:00.000Z'

/** UUID v4 determinista y válido para pruebas. */
export function fakeId(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
}

export function emptySession(): Session {
  return createSession({ id: fakeId(1), now: NOW, timeZone: 'America/Lima' })
}

export function makeDirection(id: string, areaId: string, overrides: Partial<Direction> = {}): Direction {
  return {
    id,
    areaId,
    label: 'Dirección de prueba',
    personalDefinition: '',
    origin: [],
    originNotes: '',
    examples: [],
    situation: '',
    currentBehavior: '',
    privateBarriers: '',
    environmentalBarriers: '',
    resources: '',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function makeAction(id: string, directionId: string, overrides: Partial<Action> = {}): Action {
  return {
    id,
    directionId,
    behavior: 'Acción ficticia',
    context: '',
    when: '',
    barriers: '',
    alternative: '',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function makeRating(id: string, areaId: string, value: number | null): Rating {
  return { id, areaId, value, context: '', recordedAt: NOW }
}

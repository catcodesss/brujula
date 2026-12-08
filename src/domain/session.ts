import { newId } from './ids'
import { detectTimeZone } from './time'
import {
  SCHEMA_VERSION,
  type ClinicalNote,
  type Session,
  type SessionMode,
} from './types'

/** Notas profesionales de una sesión. Sesiones anteriores a la fase 9 no tienen el campo: lista vacía. */
export function notesOf(session: Session): ClinicalNote[] {
  return session.clinicalNotes ?? []
}

export interface CreateSessionInput {
  /** Por defecto, un UUID nuevo. */
  id?: string
  /** Instante de creación en ISO UTC. */
  now: string
  /** Zona IANA; por defecto la del dispositivo. */
  timeZone?: string
  mode?: SessionMode
}

/** Sesión vacía en borrador. Ningún campo de texto opcional recibe datos inventados. */
export function createSession(input: CreateSessionInput): Session {
  return {
    id: input.id ?? newId(),
    schemaVersion: SCHEMA_VERSION,
    revision: 0,
    createdAt: input.now,
    updatedAt: input.now,
    timeZone: input.timeZone ?? detectTimeZone(),
    mode: input.mode ?? 'consultant',
    areas: [],
    selections: [],
    customCards: [],
    groups: [],
    directions: [],
    actions: [],
    ratings: [],
    clinicalNotes: [],
    summary: { generated: '', edited: '', isEdited: false, updatedAt: null },
    status: 'draft',
    step: 0,
  }
}

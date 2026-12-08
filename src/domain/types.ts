// Modelo de dominio de Brújula (Fase 2). Esquema versión 1.
// Todos los textos opcionales se guardan como cadena vacía, nunca se inventan datos.
// Un rating `null` significa "no registrado"; `0` es un valor válido.

export const SCHEMA_VERSION = 1 as const

export const SELECTION_STATUSES = ['kept', 'unsure', 'discarded'] as const
export type SelectionStatus = (typeof SELECTION_STATUSES)[number]

export const DIRECTION_ORIGINS = [
  'chosen',
  'socialExpectation',
  'rule',
  'goal',
  'unsure',
  'other',
] as const
export type DirectionOrigin = (typeof DIRECTION_ORIGINS)[number]

export const SESSION_MODES = ['consultant', 'professional'] as const
export type SessionMode = (typeof SESSION_MODES)[number]

export const SESSION_STATUSES = ['draft', 'completed'] as const
export type SessionStatus = (typeof SESSION_STATUSES)[number]

/** Área vital. `custom` indica si la creó la persona. */
export interface Area {
  id: string
  label: string
  custom: boolean
}

/** Tarjeta de la biblioteca o personalizada. */
export interface Card {
  id: string
  label: string
  description: string
  custom: boolean
}

/** Selección de una tarjeta. No equivale a una dirección definitiva. */
export interface Selection {
  cardId: string
  areaIds: string[]
  status: SelectionStatus
  groupId: string | null
}

export interface Group {
  id: string
  label: string
  cardIds: string[]
}

/** Dirección personal: definición propia dentro de un área. */
export interface Direction {
  id: string
  areaId: string
  label: string
  personalDefinition: string
  origin: DirectionOrigin[]
  originNotes: string
  examples: string[]
  situation: string
  currentBehavior: string
  privateBarriers: string
  environmentalBarriers: string
  resources: string
  createdAt: string
  updatedAt: string
}

/** Acción pequeña vinculada a una dirección existente. */
export interface Action {
  id: string
  directionId: string
  behavior: string
  context: string
  when: string
  barriers: string
  alternative: string
  createdAt: string
  updatedAt: string
}

/** Valoración personal 0–10 por área. `value: null` = no registrada. */
export interface Rating {
  id: string
  areaId: string
  value: number | null
  context: string
  recordedAt: string
}

export interface SessionSummary {
  generated: string
  edited: string
  isEdited: boolean
  updatedAt: string | null
}

export interface Session {
  id: string
  schemaVersion: typeof SCHEMA_VERSION
  revision: number
  createdAt: string
  updatedAt: string
  timeZone: string
  alias?: string
  mode: SessionMode
  areas: Area[]
  selections: Selection[]
  customCards: Card[]
  groups: Group[]
  directions: Direction[]
  actions: Action[]
  ratings: Rating[]
  summary: SessionSummary
  status: SessionStatus
  step: number
  /** Procedencia para copias futuras (duplicar, importar, transferir). */
  sourceApp?: string
  sourceId?: string
  sourceVersion?: number
}

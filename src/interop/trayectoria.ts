// Contrato de transferencia Brújula → Trayectoria (Fase 10). Esquema 1.
// - Solo datos seleccionados por la persona. Alias, notas profesionales y revisiones nunca
//   entran: el contrato no tiene campos para ellos.
// - Transferencia parcial: solo las direcciones elegidas y las acciones de esas direcciones.
// - No hay red: el archivo se descarga y se entrega a mano. No se promete integración real.
// - Deduplicación: la clave es sourceApp + sourceId (ver docs/interoperabilidad.md).
import { isIsoUtc } from '../domain/time'
import { isUuid, newId } from '../domain/ids'
import type { Action, Direction, Session } from '../domain/types'

export const TRAYECTORIA_SCHEMA_VERSION = 1 as const
export const SOURCE_APP = 'brujula' as const
export const TARGET_APP = 'trayectoria' as const

/** Campos opcionales que la persona puede incluir. Por defecto solo se incluye la definición. */
export interface TransferFields {
  personalDefinition: boolean
  areaLabel: boolean
  context: boolean
  when: boolean
  barriers: boolean
  alternative: boolean
}

export const DEFAULT_TRANSFER_FIELDS: TransferFields = {
  personalDefinition: true,
  areaLabel: true,
  context: false,
  when: false,
  barriers: false,
  alternative: false,
}

export interface TrayectoriaDirection {
  sourceId: string
  label: string
  personalDefinition?: string
  areaLabel?: string
}

export interface TrayectoriaAction {
  sourceId: string
  directionSourceId: string
  behavior: string
  context?: string
  when?: string
  barriers?: string
  alternative?: string
}

export interface TrayectoriaExport {
  schemaVersion: typeof TRAYECTORIA_SCHEMA_VERSION
  sourceApp: typeof SOURCE_APP
  targetApp: typeof TARGET_APP
  exportId: string
  exportedAt: string
  sourceSessionId: string
  directions: TrayectoriaDirection[]
  actions: TrayectoriaAction[]
}

export interface BuildTransferOptions {
  /** Direcciones elegidas. Las no elegidas y sus acciones quedan fuera. */
  directionIds: readonly string[]
  fields: TransferFields
  exportedAt: string
  exportId?: string
}

/** Cuántos elementos quedan fuera y por qué (para la vista previa). */
export interface TransferSummary {
  directions: number
  actions: number
  excludedDirections: number
  excludedActions: number
}

function areaLabelOf(session: Session, direction: Direction): string {
  return session.areas.find((a) => a.id === direction.areaId)?.label ?? ''
}

/** Construye el contrato solo con lo seleccionado. No escribe nada. */
export function buildTrayectoriaExport(
  session: Session,
  options: BuildTransferOptions,
): { data: TrayectoriaExport; summary: TransferSummary } {
  const chosen = new Set(options.directionIds)
  const directions: TrayectoriaDirection[] = []
  for (const direction of session.directions) {
    if (!chosen.has(direction.id)) continue
    const item: TrayectoriaDirection = { sourceId: direction.id, label: direction.label }
    if (options.fields.personalDefinition && direction.personalDefinition.trim() !== '') {
      item.personalDefinition = direction.personalDefinition
    }
    if (options.fields.areaLabel) {
      const area = areaLabelOf(session, direction)
      if (area !== '') item.areaLabel = area
    }
    directions.push(item)
  }

  const actions: TrayectoriaAction[] = []
  let excludedActions = 0
  for (const action of session.actions) {
    if (!chosen.has(action.directionId)) {
      excludedActions += 1
      continue
    }
    const item: TrayectoriaAction = {
      sourceId: action.id,
      directionSourceId: action.directionId,
      behavior: action.behavior,
    }
    const fieldMap: Array<[keyof TransferFields, keyof Action]> = [
      ['context', 'context'],
      ['when', 'when'],
      ['barriers', 'barriers'],
      ['alternative', 'alternative'],
    ]
    for (const [flag, key] of fieldMap) {
      const value = action[key]
      if (options.fields[flag] && typeof value === 'string' && value.trim() !== '') {
        ;(item as unknown as Record<string, string>)[key] = value
      }
    }
    actions.push(item)
  }

  const data: TrayectoriaExport = {
    schemaVersion: TRAYECTORIA_SCHEMA_VERSION,
    sourceApp: SOURCE_APP,
    targetApp: TARGET_APP,
    exportId: options.exportId ?? newId(),
    exportedAt: options.exportedAt,
    sourceSessionId: session.id,
    directions,
    actions,
  }
  return {
    data,
    summary: {
      directions: directions.length,
      actions: actions.length,
      excludedDirections: session.directions.length - directions.length,
      excludedActions,
    },
  }
}

export function serializeTrayectoriaExport(data: TrayectoriaExport): string {
  return `${JSON.stringify(data, null, 2)}\n`
}

export type ParseTrayectoriaResult =
  | { ok: true; data: TrayectoriaExport }
  | { ok: false; error: string }

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const nonEmpty = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

/**
 * Valida un contrato recibido. Rechaza versiones desconocidas, orígenes distintos y
 * referencias rotas (acción que apunta a una dirección que no está en el archivo).
 */
export function parseTrayectoriaExport(text: string): ParseTrayectoriaResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es JSON válido.' }
  }
  if (!isObject(data)) return { ok: false, error: 'El contrato debe ser un objeto JSON.' }
  if (data.schemaVersion !== TRAYECTORIA_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Versión de contrato no compatible (${String(data.schemaVersion)}). Esta versión reconoce la ${TRAYECTORIA_SCHEMA_VERSION}.`,
    }
  }
  if (data.sourceApp !== SOURCE_APP || data.targetApp !== TARGET_APP) {
    return { ok: false, error: 'El archivo no es una transferencia de Brújula a Trayectoria.' }
  }
  if (!isUuid(data.exportId) || !isUuid(data.sourceSessionId)) {
    return { ok: false, error: 'Identificadores de exportación o de sesión no válidos.' }
  }
  if (!isIsoUtc(data.exportedAt)) return { ok: false, error: 'La fecha de exportación no es válida.' }
  if (!Array.isArray(data.directions) || !Array.isArray(data.actions)) {
    return { ok: false, error: 'Faltan las listas de direcciones o acciones.' }
  }

  const directionIds = new Set<string>()
  const directions: TrayectoriaDirection[] = []
  for (const raw of data.directions) {
    if (!isObject(raw) || !nonEmpty(raw.sourceId) || !nonEmpty(raw.label)) {
      return { ok: false, error: 'Una dirección no tiene identificador o nombre.' }
    }
    if (directionIds.has(raw.sourceId)) {
      return { ok: false, error: 'Hay direcciones repetidas dentro del mismo archivo.' }
    }
    directionIds.add(raw.sourceId)
    directions.push(raw as unknown as TrayectoriaDirection)
  }

  const actionIds = new Set<string>()
  const actions: TrayectoriaAction[] = []
  for (const raw of data.actions) {
    if (!isObject(raw) || !nonEmpty(raw.sourceId) || !nonEmpty(raw.behavior)) {
      return { ok: false, error: 'Una acción no tiene identificador o conducta.' }
    }
    if (actionIds.has(raw.sourceId)) {
      return { ok: false, error: 'Hay acciones repetidas dentro del mismo archivo.' }
    }
    if (!nonEmpty(raw.directionSourceId) || !directionIds.has(raw.directionSourceId)) {
      return { ok: false, error: 'Una acción apunta a una dirección que no está en el archivo.' }
    }
    actionIds.add(raw.sourceId)
    actions.push(raw as unknown as TrayectoriaAction)
  }

  return {
    ok: true,
    data: {
      schemaVersion: TRAYECTORIA_SCHEMA_VERSION,
      sourceApp: SOURCE_APP,
      targetApp: TARGET_APP,
      exportId: data.exportId as string,
      exportedAt: data.exportedAt as string,
      sourceSessionId: data.sourceSessionId as string,
      directions,
      actions,
    },
  }
}

/** Clave de deduplicación: sourceApp + sourceId. Misma clave = misma copia lógica. */
export function dedupeKey(sourceApp: string, sourceId: string): string {
  return `${sourceApp}:${sourceId}`
}

/**
 * Fusiona un contrato entrante con registros ya conocidos por clave. Una clave existente se
 * actualiza, nunca se duplica. Devuelve la lista resultante y cuántas claves se actualizaron.
 */
export function mergeByKey<T extends { sourceId: string }>(
  existing: readonly T[],
  incoming: readonly T[],
  sourceApp: string,
): { items: T[]; updated: number; added: number } {
  const byKey = new Map<string, T>()
  for (const item of existing) byKey.set(dedupeKey(sourceApp, item.sourceId), item)
  let updated = 0
  let added = 0
  for (const item of incoming) {
    const key = dedupeKey(sourceApp, item.sourceId)
    if (byKey.has(key)) updated += 1
    else added += 1
    byKey.set(key, item)
  }
  return { items: [...byKey.values()], updated, added }
}

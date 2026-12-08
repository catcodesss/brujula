// Validadores de runtime para sesiones (sin dependencias externas).
// Devuelven todas las incidencias encontradas; nunca corrigen ni truncan datos.
import { isUuid } from './ids'
import { LIMITS } from './limits'
import {
  CLINICAL_NOTE_KINDS,
  DIRECTION_ORIGINS,
  SCHEMA_VERSION,
  SELECTION_STATUSES,
  SESSION_MODES,
  SESSION_STATUSES,
  type Session,
} from './types'
import { isIsoUtc, isValidTimeZone } from './time'

export interface ValidateOptions {
  /** Ids de tarjetas de la biblioteca. Si se indica, cada selección debe apuntar a una de ellas o a una tarjeta propia. */
  libraryCardIds?: ReadonlySet<string>
}

export type ValidationResult =
  | { ok: true; session: Session }
  | { ok: false; issues: string[] }

type Obj = Record<string, unknown>

function isObj(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isBool(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

function isNonNegInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function checkText(
  issues: string[],
  path: string,
  value: unknown,
  max: number,
  required = false,
): void {
  if (typeof value !== 'string') {
    issues.push(`${path}: debe ser texto`)
    return
  }
  if (required && value.trim() === '') issues.push(`${path}: es obligatorio`)
  if (value.length > max) issues.push(`${path}: supera ${max} caracteres`)
}

function checkIsoUtc(issues: string[], path: string, value: unknown): void {
  if (!isIsoUtc(value)) issues.push(`${path}: fecha ISO UTC no válida`)
}

function checkArray(issues: string[], path: string, value: unknown): value is unknown[] {
  if (!Array.isArray(value)) {
    issues.push(`${path}: debe ser una lista`)
    return false
  }
  if (value.length > LIMITS.collection) {
    issues.push(`${path}: supera ${LIMITS.collection} elementos`)
  }
  return true
}

function checkUniqueIds(issues: string[], path: string, items: unknown[]): Set<string> {
  const seen = new Set<string>()
  items.forEach((item, index) => {
    const id = isObj(item) ? item.id : undefined
    if (!isUuid(id)) {
      issues.push(`${path}[${index}].id: UUID no válido`)
      return
    }
    if (seen.has(id)) issues.push(`${path}[${index}].id: id duplicado`)
    seen.add(id)
  })
  return seen
}

export function validateSession(input: unknown, options: ValidateOptions = {}): ValidationResult {
  const issues: string[] = []
  if (!isObj(input)) return { ok: false, issues: ['La sesión debe ser un objeto'] }
  const s = input

  if (s.schemaVersion !== SCHEMA_VERSION) issues.push('schemaVersion: versión no soportada')
  if (!isUuid(s.id)) issues.push('id: UUID no válido')
  if (!isNonNegInt(s.revision)) issues.push('revision: entero no negativo')
  checkIsoUtc(issues, 'createdAt', s.createdAt)
  checkIsoUtc(issues, 'updatedAt', s.updatedAt)
  if (!isValidTimeZone(s.timeZone)) issues.push('timeZone: zona IANA no válida')
  if (s.alias !== undefined) checkText(issues, 'alias', s.alias, LIMITS.label)
  if (!SESSION_MODES.includes(s.mode as never)) issues.push('mode: valor no válido')
  if (!SESSION_STATUSES.includes(s.status as never)) issues.push('status: valor no válido')
  if (!isNonNegInt(s.step)) issues.push('step: entero no negativo')
  for (const key of ['sourceApp', 'sourceId'] as const) {
    if (s[key] !== undefined) checkText(issues, key, s[key], LIMITS.label)
  }
  if (s.sourceVersion !== undefined && !isNonNegInt(s.sourceVersion)) {
    issues.push('sourceVersion: entero no negativo')
  }

  const summary = s.summary
  if (!isObj(summary)) {
    issues.push('summary: debe ser un objeto')
  } else {
    checkText(issues, 'summary.generated', summary.generated, LIMITS.text)
    checkText(issues, 'summary.edited', summary.edited, LIMITS.text)
    if (!isBool(summary.isEdited)) issues.push('summary.isEdited: debe ser booleano')
    if (summary.updatedAt !== null) checkIsoUtc(issues, 'summary.updatedAt', summary.updatedAt)
    if (summary.basisRevision !== undefined && !isNonNegInt(summary.basisRevision)) {
      issues.push('summary.basisRevision: entero no negativo')
    }
  }

  const lists = {
    areas: s.areas,
    selections: s.selections,
    customCards: s.customCards,
    groups: s.groups,
    directions: s.directions,
    actions: s.actions,
    ratings: s.ratings,
  }
  for (const [name, value] of Object.entries(lists)) checkArray(issues, name, value)
  if (issues.length > 0) return { ok: false, issues }

  const areas = s.areas as unknown[]
  const selections = s.selections as unknown[]
  const customCards = s.customCards as unknown[]
  const groups = s.groups as unknown[]
  const directions = s.directions as unknown[]
  const actions = s.actions as unknown[]
  const ratings = s.ratings as unknown[]

  const areaIds = checkUniqueIds(issues, 'areas', areas)
  const customCardIds = checkUniqueIds(issues, 'customCards', customCards)
  const groupIds = checkUniqueIds(issues, 'groups', groups)
  const directionIds = checkUniqueIds(issues, 'directions', directions)
  checkUniqueIds(issues, 'actions', actions)
  checkUniqueIds(issues, 'ratings', ratings)
  // Una selección por tarjeta: el cardId no es UUID (puede ser id de biblioteca), solo se exige unicidad.
  const seenCards = new Set<unknown>()
  selections.forEach((sel, i) => {
    const cardId = isObj(sel) ? sel.cardId : undefined
    if (seenCards.has(cardId)) issues.push(`selections[${i}].cardId: tarjeta seleccionada dos veces`)
    seenCards.add(cardId)
  })

  areas.forEach((a, i) => {
    if (!isObj(a)) return issues.push(`areas[${i}]: debe ser un objeto`)
    checkText(issues, `areas[${i}].label`, a.label, LIMITS.label, true)
    if (!isBool(a.custom)) issues.push(`areas[${i}].custom: debe ser booleano`)
  })

  customCards.forEach((c, i) => {
    if (!isObj(c)) return issues.push(`customCards[${i}]: debe ser un objeto`)
    checkText(issues, `customCards[${i}].label`, c.label, LIMITS.label, true)
    checkText(issues, `customCards[${i}].description`, c.description, LIMITS.text)
    if (c.custom !== true) issues.push(`customCards[${i}].custom: debe ser true`)
    if (c.archived !== undefined && !isBool(c.archived)) issues.push(`customCards[${i}].archived: debe ser booleano`)
    if (c.duplicatedFrom !== undefined && typeof c.duplicatedFrom !== "string") issues.push(`customCards[${i}].duplicatedFrom: debe ser texto`)
  })

  selections.forEach((sel, i) => {
    if (!isObj(sel)) return issues.push(`selections[${i}]: debe ser un objeto`)
    const path = `selections[${i}]`
    if (typeof sel.cardId !== 'string' || sel.cardId === '') {
      issues.push(`${path}.cardId: obligatorio`)
    } else {
      const known =
        customCardIds.has(sel.cardId) || (options.libraryCardIds?.has(sel.cardId) ?? true)
      if (!known) issues.push(`${path}.cardId: tarjeta desconocida`)
    }
    if (!SELECTION_STATUSES.includes(sel.status as never)) issues.push(`${path}.status: no válido`)
    if (!checkArray(issues, `${path}.areaIds`, sel.areaIds)) return
    for (const id of sel.areaIds as unknown[]) {
      if (typeof id !== 'string' || !areaIds.has(id)) {
        issues.push(`${path}.areaIds: referencia a área inexistente`)
      }
    }
    if (sel.groupId !== null && (typeof sel.groupId !== 'string' || !groupIds.has(sel.groupId))) {
      issues.push(`${path}.groupId: referencia a grupo inexistente`)
    }
  })

  groups.forEach((g, i) => {
    if (!isObj(g)) return issues.push(`groups[${i}]: debe ser un objeto`)
    checkText(issues, `groups[${i}].label`, g.label, LIMITS.label, true)
    if (!checkArray(issues, `groups[${i}].cardIds`, g.cardIds)) return
    for (const cardId of g.cardIds as unknown[]) {
      const sel = selections.find((x) => isObj(x) && x.cardId === cardId) as Obj | undefined
      if (!sel || sel.groupId !== g.id) {
        issues.push(`groups[${i}].cardIds: tarjeta sin selección coherente`)
      }
    }
  })

  directions.forEach((d, i) => {
    if (!isObj(d)) return issues.push(`directions[${i}]: debe ser un objeto`)
    const path = `directions[${i}]`
    if (typeof d.areaId !== 'string' || !areaIds.has(d.areaId)) {
      issues.push(`${path}.areaId: referencia a área inexistente`)
    }
    checkText(issues, `${path}.label`, d.label, LIMITS.label)
    for (const key of [
      'personalDefinition',
      'originNotes',
      'situation',
      'currentBehavior',
      'privateBarriers',
      'environmentalBarriers',
      'resources',
    ] as const) {
      checkText(issues, `${path}.${key}`, d[key], LIMITS.text)
    }
    if (checkArray(issues, `${path}.origin`, d.origin)) {
      for (const o of d.origin as unknown[]) {
        if (!DIRECTION_ORIGINS.includes(o as never)) issues.push(`${path}.origin: valor no válido`)
      }
    }
    if (checkArray(issues, `${path}.examples`, d.examples)) {
      for (const e of d.examples as unknown[]) checkText(issues, `${path}.examples[]`, e, LIMITS.text)
    }
    checkIsoUtc(issues, `${path}.createdAt`, d.createdAt)
    checkIsoUtc(issues, `${path}.updatedAt`, d.updatedAt)
  })

  actions.forEach((a, i) => {
    if (!isObj(a)) return issues.push(`actions[${i}]: debe ser un objeto`)
    const path = `actions[${i}]`
    if (typeof a.directionId !== 'string' || !directionIds.has(a.directionId)) {
      issues.push(`${path}.directionId: referencia a dirección inexistente`)
    }
    for (const key of ['behavior', 'context', 'when', 'barriers', 'alternative'] as const) {
      checkText(issues, `${path}.${key}`, a[key], LIMITS.text)
    }
    checkIsoUtc(issues, `${path}.createdAt`, a.createdAt)
    checkIsoUtc(issues, `${path}.updatedAt`, a.updatedAt)
  })

  ratings.forEach((r, i) => {
    if (!isObj(r)) return issues.push(`ratings[${i}]: debe ser un objeto`)
    const path = `ratings[${i}]`
    if (typeof r.areaId !== 'string' || !areaIds.has(r.areaId)) {
      issues.push(`${path}.areaId: referencia a área inexistente`)
    }
    if (r.value !== null) {
      const v = r.value
      const valid =
        typeof v === 'number' &&
        Number.isFinite(v) &&
        v >= LIMITS.rating.min &&
        v <= LIMITS.rating.max
      if (!valid) issues.push(`${path}.value: debe ser null o un número de 0 a 10`)
    }
    checkText(issues, `${path}.context`, r.context, LIMITS.text)
    checkIsoUtc(issues, `${path}.recordedAt`, r.recordedAt)
  })

  // Notas profesionales (Fase 9). Campo opcional: ausente equivale a lista vacía.
  if (s.clinicalNotes !== undefined && checkArray(issues, 'clinicalNotes', s.clinicalNotes)) {
    checkUniqueIds(issues, 'clinicalNotes', s.clinicalNotes as unknown[])
    ;(s.clinicalNotes as unknown[]).forEach((n, i) => {
      if (!isObj(n)) return issues.push(`clinicalNotes[${i}]: debe ser un objeto`)
      const path = `clinicalNotes[${i}]`
      if (n.sessionId !== s.id) issues.push(`${path}.sessionId: no pertenece a esta sesión`)
      if (!CLINICAL_NOTE_KINDS.includes(n.kind as never)) issues.push(`${path}.kind: no válido`)
      if (n.directionId !== undefined) {
        if (typeof n.directionId !== 'string' || !directionIds.has(n.directionId)) {
          issues.push(`${path}.directionId: referencia a dirección inexistente`)
        }
      }
      checkText(issues, `${path}.body`, n.body, LIMITS.text, true)
      checkIsoUtc(issues, `${path}.createdAt`, n.createdAt)
      checkIsoUtc(issues, `${path}.updatedAt`, n.updatedAt)
    })
  }

  if (issues.length > 0) return { ok: false, issues }
  return { ok: true, session: input as unknown as Session }
}

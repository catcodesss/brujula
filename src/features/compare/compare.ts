// Comparación temporal (Fase 10). Modelo puro, sin React.
// - Solo compara sesiones que la persona ha elegido explícitamente.
// - Las áreas se emparejan por nombre normalizado, NUNCA por alias de sesión.
// - Solo se comparan áreas presentes en todas las sesiones elegidas; el resto se lista como no comparable.
// - Valoración más reciente por área. Sin interpolar: un hueco es "no registrado".
// - Descriptivo: no hay flechas, porcentajes de mejora, promedios ni causalidad.
import { latestRatings } from '../explore/mapModel'
import { normalizeText } from '../explore/text'
import type { Session } from '../../domain/types'

/** Máximo de series en el mapa superpuesto. */
export const MAX_OVERLAY_SERIES = 2
/** Máximo de sesiones elegidas para la comparación. */
export const MAX_COMPARED_SESSIONS = 6

export interface ComparableSession {
  session: Session
  /** Alias visible solo en la lista de la persona; no se usa para emparejar. */
  alias: string
}

export interface AreaCell {
  value: number | null
  hasRating: boolean
  recordedAt: string | null
}

export interface ComparedArea {
  key: string
  label: string
  /** Una celda por sesión, en el mismo orden que las sesiones elegidas. */
  cells: AreaCell[]
}

export interface NotComparableArea {
  label: string
  missingIn: string[]
}

export interface ComparisonResult {
  sessionIds: string[]
  areas: ComparedArea[]
  notComparable: NotComparableArea[]
}

export function areaKey(label: string): string {
  return normalizeText(label)
}

/** Celdas por área de una sesión, indexadas por clave normalizada. */
function cellsOf(session: Session): Map<string, { label: string; cell: AreaCell }> {
  const latest = latestRatings(session.ratings)
  const out = new Map<string, { label: string; cell: AreaCell }>()
  for (const area of session.areas) {
    const key = areaKey(area.label)
    if (out.has(key)) continue
    const rating = latest.get(area.id)
    out.set(key, {
      label: area.label,
      cell: rating
        ? { value: rating.value, hasRating: true, recordedAt: rating.recordedAt }
        : { value: null, hasRating: false, recordedAt: null },
    })
  }
  return out
}

/** Motivo por el que no se puede comparar, o null si la selección es válida. */
export function comparisonBlocker(selected: readonly ComparableSession[], confirmedSamePerson: boolean): string | null {
  if (selected.length < 2) return 'Elige al menos dos sesiones para comparar.'
  if (selected.length > MAX_COMPARED_SESSIONS) {
    return `Puedes comparar hasta ${MAX_COMPARED_SESSIONS} sesiones a la vez.`
  }
  const ids = new Set(selected.map((s) => s.session.id))
  if (ids.size !== selected.length) return 'Hay sesiones repetidas en la selección.'
  if (!confirmedSamePerson) {
    return 'Confirma que todas las sesiones corresponden a la misma persona antes de comparar.'
  }
  return null
}

/**
 * Compara las sesiones elegidas. Si `areaKeys` es null, compara todas las áreas comunes.
 * Las áreas que no están en todas las sesiones van a `notComparable`.
 */
export function buildComparison(
  selected: readonly ComparableSession[],
  areaKeys: readonly string[] | null = null,
): ComparisonResult {
  const perSession = selected.map((item) => cellsOf(item.session))
  const sessionIds = selected.map((item) => item.session.id)
  if (perSession.length === 0) return { sessionIds, areas: [], notComparable: [] }

  // Claves presentes en la primera sesión, en su orden; la etiqueta sale de esa sesión.
  const order: string[] = []
  const labels = new Map<string, string>()
  for (const [key, entry] of perSession[0]) {
    order.push(key)
    labels.set(key, entry.label)
  }
  // Áreas de otras sesiones que no aparecen en la primera también cuentan como no comparables.
  const allKeys = new Set<string>(order)
  for (const map of perSession) for (const key of map.keys()) allKeys.add(key)

  const areas: ComparedArea[] = []
  const notComparable: NotComparableArea[] = []
  for (const key of allKeys) {
    if (areaKeys !== null && !areaKeys.includes(key)) continue
    const presentIn = perSession.map((map) => map.has(key))
    const label = labels.get(key) ?? perSession.find((map) => map.has(key))?.get(key)?.label ?? key
    if (presentIn.every(Boolean)) {
      areas.push({
        key,
        label,
        cells: perSession.map((map) => map.get(key)!.cell),
      })
    } else {
      notComparable.push({
        label,
        missingIn: selected
          .filter((_, index) => !presentIn[index])
          .map((item) => item.alias || item.session.id),
      })
    }
  }
  return { sessionIds, areas, notComparable }
}

export interface OverlaySeries {
  sessionId: string
  /** Valor por eje, en el orden de `axes`. null = no registrado (no dibuja punto). */
  values: Array<number | null>
}

/** Series para el mapa superpuesto: como mucho dos sesiones y solo áreas comparadas. */
export function overlaySeries(
  result: ComparisonResult,
  sessionIds: readonly string[],
): { axes: ComparedArea[]; series: OverlaySeries[] } | { error: string } {
  if (sessionIds.length > MAX_OVERLAY_SERIES) {
    return { error: `El mapa superpuesto admite como máximo ${MAX_OVERLAY_SERIES} series.` }
  }
  const indexes = sessionIds.map((id) => result.sessionIds.indexOf(id))
  if (indexes.some((i) => i < 0)) return { error: 'Una de las sesiones del mapa no está en la comparación.' }
  return {
    axes: result.areas,
    series: sessionIds.map((sessionId, n) => ({
      sessionId,
      values: result.areas.map((area) => area.cells[indexes[n]].value),
    })),
  }
}

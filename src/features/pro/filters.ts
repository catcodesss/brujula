// Filtros de la lista de sesiones (Fase 9). Funciones puras, probadas sin interfaz.
import type { SessionListItem } from '../../storage/repository'
import type { Session } from '../../domain/types'

export type StatusFilter = 'all' | 'draft' | 'completed'

export interface SessionFilters {
  /** Texto del alias, sin distinguir mayúsculas. Vacío = sin filtro. */
  alias: string
  /** Fecha inicial YYYY-MM-DD (incluida). Vacía = sin límite. */
  from: string
  /** Fecha final YYYY-MM-DD (incluida). Vacía = sin límite. */
  to: string
  status: StatusFilter
}

export const NO_FILTERS: SessionFilters = { alias: '', from: '', to: '', status: 'all' }

/**
 * Filtra por alias, fecha de última actualización y estado.
 * La fecha se compara en UTC (la fecha del propio ISO), así no depende del equipo.
 */
export function filterSessions(items: readonly SessionListItem[], filters: SessionFilters): SessionListItem[] {
  const alias = filters.alias.trim().toLowerCase()
  return items.filter((item) => {
    if (alias !== '' && !item.alias.toLowerCase().includes(alias)) return false
    if (filters.status !== 'all' && item.status !== filters.status) return false
    const day = item.updatedAt.slice(0, 10)
    if (filters.from !== '' && day < filters.from) return false
    if (filters.to !== '' && day > filters.to) return false
    return true
  })
}

/** Elemento de lista a partir de una sesión en memoria (para los casos demo). */
export function toListItem(session: Session): SessionListItem {
  return {
    id: session.id,
    alias: session.alias ?? '',
    mode: session.mode,
    status: session.status,
    revision: session.revision,
    updatedAt: session.updatedAt,
  }
}

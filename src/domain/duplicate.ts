// Duplicar una sesión (Fase 3): copia completa con nuevos IDs y procedencia.
// Las tarjetas de la biblioteca conservan su id; las propias reciben uno nuevo.
import { newId } from './ids'
import type { Session } from './types'

export function duplicateSession(source: Session, now: string): Session {
  const areaIds = new Map(source.areas.map((a) => [a.id, newId()]))
  const cardIds = new Map(source.customCards.map((c) => [c.id, newId()]))
  const groupIds = new Map(source.groups.map((g) => [g.id, newId()]))
  const directionIds = new Map(source.directions.map((d) => [d.id, newId()]))

  const card = (id: string) => cardIds.get(id) ?? id
  const area = (id: string) => areaIds.get(id) ?? id

  return {
    ...source,
    id: newId(),
    revision: 0,
    createdAt: now,
    updatedAt: now,
    status: 'draft',
    step: 0,
    sourceApp: 'brujula',
    sourceId: source.id,
    sourceVersion: source.revision,
    areas: source.areas.map((a) => ({ ...a, id: area(a.id) })),
    customCards: source.customCards.map((c) => ({ ...c, id: card(c.id) })),
    selections: source.selections.map((sel) => ({
      ...sel,
      cardId: card(sel.cardId),
      areaIds: sel.areaIds.map(area),
      groupId: sel.groupId === null ? null : (groupIds.get(sel.groupId) ?? null),
    })),
    groups: source.groups.map((g) => ({
      id: groupIds.get(g.id) ?? g.id,
      label: g.label,
      cardIds: g.cardIds.map(card),
    })),
    directions: source.directions.map((d) => ({
      ...d,
      id: directionIds.get(d.id) ?? d.id,
      areaId: area(d.areaId),
    })),
    actions: source.actions.map((a) => ({
      ...a,
      id: newId(),
      directionId: directionIds.get(a.directionId) ?? a.directionId,
    })),
    ratings: source.ratings.map((r) => ({ ...r, id: newId(), areaId: area(r.areaId) })),
  }
}

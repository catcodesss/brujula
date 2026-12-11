// Reducer puro del estado de sesión (Fase 2).
// Cada comando se aplica a una copia; después la sesión completa se valida.
// Si algo falla, se devuelve un error y la sesión original no cambia.
// Las eliminaciones con dependientes nunca borran datos en silencio.
import { notesOf } from './session'
import { validateSession, type ValidateOptions } from './validate'
import type {
  Action,
  Area,
  Card,
  ClinicalNote,
  Direction,
  Rating,
  Selection,
  Session,
  SelectionStatus,
  SessionStatus,
} from './types'

export type DomainErrorCode = 'invalid' | 'not_found' | 'has_dependents' | 'required' | 'locked'

export interface DomainError {
  code: DomainErrorCode
  message: string
  issues?: string[]
}

export type ReduceResult = { ok: true; session: Session } | { ok: false; error: DomainError }

export type SessionCommand =
  | { type: 'session/setAlias'; alias: string }
  | { type: 'session/setStatus'; status: SessionStatus }
  | { type: 'navigate'; step: number }
  | { type: 'area/add'; area: Area }
  | { type: 'area/rename'; areaId: string; label: string }
  | { type: 'area/remove'; areaId: string; dependents: 'cancel' | 'delete' }
  | { type: 'card/addCustom'; card: Card }
  | { type: 'card/updateCustom'; cardId: string; label: string; description: string }
  | { type: 'card/setArchived'; cardId: string; archived: boolean }
  | { type: 'selection/set'; cardId: string; areaIds: string[]; status: SelectionStatus }
  | { type: 'selection/remove'; cardId: string }
  | { type: 'group/create'; group: { id: string; label: string; cardIds: string[] } }
  | { type: 'group/rename'; groupId: string; label: string }
  | { type: 'group/delete'; groupId: string }
  | { type: 'group/assign'; cardId: string; groupId: string | null }
  | { type: 'direction/add'; direction: Direction }
  | {
      type: 'direction/update'
      directionId: string
      patch: Partial<Omit<Direction, 'id' | 'createdAt' | 'updatedAt'>>
    }
  | { type: 'direction/remove'; directionId: string }
  | { type: 'action/add'; action: Action }
  | {
      type: 'action/update'
      actionId: string
      patch: Partial<Omit<Action, 'id' | 'directionId' | 'createdAt' | 'updatedAt'>>
    }
  | { type: 'action/remove'; actionId: string }
  | { type: 'rating/set'; rating: Rating }
  | { type: 'rating/remove'; ratingId: string }
  // Fase 8: resumen. `generated` se fija al generar; `edited` es la prosa de la persona.
  | { type: 'summary/set'; generated: string; edited: string }
  | { type: 'summary/edit'; edited: string }
  // Fase 9: notas profesionales. No tocan áreas, direcciones, acciones ni valoraciones.
  | { type: 'note/add'; note: ClinicalNote }
  | {
      type: 'note/update'
      noteId: string
      patch: Partial<Pick<ClinicalNote, 'kind' | 'body'>> & { directionId?: string | null }
    }
  | { type: 'note/remove'; noteId: string }

export interface AreaDependents {
  directions: number
  actions: number
  ratings: number
}

/** Cuántos datos dependen de un área. La interfaz lo usa para pedir confirmación. */
export function dependentsOfArea(session: Session, areaId: string): AreaDependents {
  const directions = session.directions.filter((d) => d.areaId === areaId)
  const directionIds = new Set(directions.map((d) => d.id))
  return {
    directions: directions.length,
    actions: session.actions.filter((a) => directionIds.has(a.directionId)).length,
    ratings: session.ratings.filter((r) => r.areaId === areaId).length,
  }
}

type Outcome = Session | DomainError

function isError(outcome: Outcome): outcome is DomainError {
  return 'code' in outcome
}

function notFound(what: string): DomainError {
  return { code: 'not_found', message: `No se encontró ${what}.` }
}

function required(message: string): DomainError {
  return { code: 'required', message }
}

function isBlank(value: string): boolean {
  return value.trim() === ''
}

function bump(session: Session, now: string, changes: Partial<Session>): Session {
  return { ...session, ...changes, revision: session.revision + 1, updatedAt: now }
}

/** Asigna tarjetas a un grupo (o a ninguno), quitándolas antes de cualquier otro grupo. */
function assignGroup(session: Session, cardIds: string[], groupId: string | null): Session {
  const ids = new Set(cardIds)
  return {
    ...session,
    selections: session.selections.map((sel) =>
      ids.has(sel.cardId) ? { ...sel, groupId } : sel,
    ),
    groups: session.groups.map((g) => ({
      ...g,
      cardIds: [
        ...g.cardIds.filter((id) => !ids.has(id)),
        ...(g.id === groupId ? cardIds : []),
      ],
    })),
  }
}

function apply(s: Session, cmd: SessionCommand, now: string): Outcome {
  switch (cmd.type) {
    case 'session/setAlias':
      return bump(s, now, { alias: cmd.alias })

    case 'session/setStatus':
      return bump(s, now, { status: cmd.status })

    case 'navigate':
      // Navegar no borra datos ni cuenta como cambio: solo mueve el paso.
      return { ...s, step: cmd.step }

    case 'area/add':
      if (isBlank(cmd.area.label)) return required('El área necesita un nombre.')
      return bump(s, now, { areas: [...s.areas, cmd.area] })

    case 'area/rename': {
      if (!s.areas.some((a) => a.id === cmd.areaId)) return notFound('el área')
      if (isBlank(cmd.label)) return required('El área necesita un nombre.')
      return bump(s, now, {
        areas: s.areas.map((a) => (a.id === cmd.areaId ? { ...a, label: cmd.label } : a)),
      })
    }

    case 'area/remove': {
      if (!s.areas.some((a) => a.id === cmd.areaId)) return notFound('el área')
      const deps = dependentsOfArea(s, cmd.areaId)
      if (cmd.dependents === 'cancel' && (deps.directions > 0 || deps.ratings > 0)) {
        return {
          code: 'has_dependents',
          message: `Esta área tiene ${deps.directions} dirección(es) y ${deps.ratings} valoración(es). Puedes cancelar o eliminarlas junto con el área.`,
        }
      }
      const removedDirections = new Set(
        s.directions.filter((d) => d.areaId === cmd.areaId).map((d) => d.id),
      )
      return bump(s, now, {
        areas: s.areas.filter((a) => a.id !== cmd.areaId),
        directions: s.directions.filter((d) => d.areaId !== cmd.areaId),
        actions: s.actions.filter((a) => !removedDirections.has(a.directionId)),
        ratings: s.ratings.filter((r) => r.areaId !== cmd.areaId),
        selections: s.selections.map((sel) => ({
          ...sel,
          areaIds: sel.areaIds.filter((id) => id !== cmd.areaId),
        })),
      })
    }

    case 'card/addCustom':
      if (isBlank(cmd.card.label)) return required('La tarjeta necesita un nombre.')
      return bump(s, now, { customCards: [...s.customCards, cmd.card] })

    case 'card/updateCustom': {
      if (!s.customCards.some((c) => c.id === cmd.cardId)) return notFound('la tarjeta')
      if (isBlank(cmd.label)) return required('La tarjeta necesita un nombre.')
      return bump(s, now, {
        customCards: s.customCards.map((c) =>
          c.id === cmd.cardId ? { ...c, label: cmd.label, description: cmd.description } : c,
        ),
      })
    }

    case 'card/setArchived': {
      // Archivar no borra: selecciones y registros existentes siguen apuntando a la tarjeta.
      if (!s.customCards.some((c) => c.id === cmd.cardId)) return notFound('la tarjeta')
      return bump(s, now, {
        customCards: s.customCards.map((c) => (c.id === cmd.cardId ? { ...c, archived: cmd.archived } : c)),
      })
    }

    case 'selection/set': {
      // Una selección no es una dirección definitiva; conserva el grupo si ya existía.
      const existing = s.selections.find((x) => x.cardId === cmd.cardId)
      const next: Selection = {
        cardId: cmd.cardId,
        areaIds: [...new Set(cmd.areaIds)],
        status: cmd.status,
        groupId: existing?.groupId ?? null,
      }
      const selections = existing
        ? s.selections.map((x) => (x.cardId === cmd.cardId ? next : x))
        : [...s.selections, next]
      return bump(s, now, { selections })
    }

    case 'selection/remove': {
      if (!s.selections.some((x) => x.cardId === cmd.cardId)) return notFound('la selección')
      return bump(s, now, {
        selections: s.selections.filter((x) => x.cardId !== cmd.cardId),
        groups: s.groups.map((g) => ({
          ...g,
          cardIds: g.cardIds.filter((id) => id !== cmd.cardId),
        })),
      })
    }

    case 'group/create': {
      if (isBlank(cmd.group.label)) return required('El grupo necesita un nombre.')
      const cardIds = [...new Set(cmd.group.cardIds)]
      if (cardIds.some((id) => !s.selections.some((x) => x.cardId === id))) {
        return notFound('una de las tarjetas a agrupar')
      }
      const withGroup: Session = {
        ...s,
        groups: [...s.groups, { id: cmd.group.id, label: cmd.group.label, cardIds: [] }],
      }
      const linked = assignGroup(withGroup, cardIds, cmd.group.id)
      return bump(s, now, { groups: linked.groups, selections: linked.selections })
    }

    case 'group/rename': {
      if (!s.groups.some((g) => g.id === cmd.groupId)) return notFound('el grupo')
      if (isBlank(cmd.label)) return required('El grupo necesita un nombre.')
      return bump(s, now, {
        groups: s.groups.map((g) => (g.id === cmd.groupId ? { ...g, label: cmd.label } : g)),
      })
    }

    case 'group/delete': {
      if (!s.groups.some((g) => g.id === cmd.groupId)) return notFound('el grupo')
      // Desagrupar: las tarjetas siguen existiendo, solo cambia su grupo.
      return bump(s, now, {
        groups: s.groups.filter((g) => g.id !== cmd.groupId),
        selections: s.selections.map((sel) =>
          sel.groupId === cmd.groupId ? { ...sel, groupId: null } : sel,
        ),
      })
    }

    case 'group/assign': {
      if (!s.selections.some((x) => x.cardId === cmd.cardId)) return notFound('la selección')
      if (cmd.groupId !== null && !s.groups.some((g) => g.id === cmd.groupId)) {
        return notFound('el grupo')
      }
      return bump(s, now, assignGroup(s, [cmd.cardId], cmd.groupId))
    }

    case 'direction/add':
      if (isBlank(cmd.direction.label)) return required('La dirección necesita un nombre.')
      return bump(s, now, { directions: [...s.directions, cmd.direction] })

    case 'direction/update': {
      const current = s.directions.find((d) => d.id === cmd.directionId)
      if (!current) return notFound('la dirección')
      if (cmd.patch.label !== undefined && isBlank(cmd.patch.label)) {
        return required('La dirección necesita un nombre.')
      }
      const updated: Direction = {
        ...current,
        ...cmd.patch,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: now,
      }
      return bump(s, now, {
        directions: s.directions.map((d) => (d.id === cmd.directionId ? updated : d)),
      })
    }

    case 'direction/remove': {
      if (!s.directions.some((d) => d.id === cmd.directionId)) return notFound('la dirección')
      return bump(s, now, {
        directions: s.directions.filter((d) => d.id !== cmd.directionId),
        actions: s.actions.filter((a) => a.directionId !== cmd.directionId),
      })
    }

    case 'action/add':
      if (isBlank(cmd.action.behavior)) return required('Escribe la acción pequeña.')
      return bump(s, now, { actions: [...s.actions, cmd.action] })

    case 'action/update': {
      const current = s.actions.find((a) => a.id === cmd.actionId)
      if (!current) return notFound('la acción')
      if (cmd.patch.behavior !== undefined && isBlank(cmd.patch.behavior)) {
        return required('Escribe la acción pequeña.')
      }
      const updated: Action = {
        ...current,
        ...cmd.patch,
        id: current.id,
        directionId: current.directionId,
        createdAt: current.createdAt,
        updatedAt: now,
      }
      return bump(s, now, {
        actions: s.actions.map((a) => (a.id === cmd.actionId ? updated : a)),
      })
    }

    case 'action/remove': {
      if (!s.actions.some((a) => a.id === cmd.actionId)) return notFound('la acción')
      return bump(s, now, { actions: s.actions.filter((a) => a.id !== cmd.actionId) })
    }

    case 'rating/set': {
      // Upsert por id. `value: null` significa no registrada; 0 es un valor válido.
      const exists = s.ratings.some((r) => r.id === cmd.rating.id)
      const ratings = exists
        ? s.ratings.map((r) => (r.id === cmd.rating.id ? cmd.rating : r))
        : [...s.ratings, cmd.rating]
      return bump(s, now, { ratings })
    }

    case 'rating/remove': {
      if (!s.ratings.some((r) => r.id === cmd.ratingId)) return notFound('la valoración')
      return bump(s, now, { ratings: s.ratings.filter((r) => r.id !== cmd.ratingId) })
    }

    case 'summary/set':
      return withSummary(s, now, { generated: cmd.generated, edited: cmd.edited })

    case 'summary/edit':
      return withSummary(s, now, { generated: s.summary.generated, edited: cmd.edited })

    case 'note/add': {
      if (isBlank(cmd.note.body)) return required('La nota necesita texto.')
      if (cmd.note.directionId !== undefined && !s.directions.some((d) => d.id === cmd.note.directionId)) {
        return notFound('la dirección vinculada')
      }
      return bumpNotes(s, now, { clinicalNotes: [...notesOf(s), cmd.note] })
    }

    case 'note/update': {
      const notes = notesOf(s)
      const current = notes.find((n) => n.id === cmd.noteId)
      if (!current) return notFound('la nota')
      if (cmd.patch.body !== undefined && isBlank(cmd.patch.body)) {
        return required('La nota necesita texto.')
      }
      const { directionId, ...rest } = cmd.patch
      const next: ClinicalNote = { ...current, ...rest, id: current.id, sessionId: current.sessionId, createdAt: current.createdAt, updatedAt: now }
      if (directionId === null) delete next.directionId
      else if (directionId !== undefined) next.directionId = directionId
      if (next.directionId !== undefined && !s.directions.some((d) => d.id === next.directionId)) {
        return notFound('la dirección vinculada')
      }
      return bumpNotes(s, now, {
        clinicalNotes: notes.map((n) => (n.id === cmd.noteId ? next : n)),
      })
    }

    case 'note/remove': {
      const notes = notesOf(s)
      if (!notes.some((n) => n.id === cmd.noteId)) return notFound('la nota')
      return bumpNotes(s, now, { clinicalNotes: notes.filter((n) => n.id !== cmd.noteId) })
    }
  }
}

/**
 * Cambios en notas profesionales. No son datos del resumen: si el resumen estaba al día,
 * sigue al día después del cambio.
 */
function bumpNotes(s: Session, now: string, changes: Partial<Session>): Session {
  const next = bump(s, now, changes)
  const wasCurrent = s.summary.basisRevision === s.revision
  return wasCurrent ? { ...next, summary: { ...next.summary, basisRevision: next.revision } } : next
}

/**
 * Cambia el resumen y actualiza `basisRevision` a la nueva revisión: el resumen queda al día
 * con los datos actuales. Cualquier cambio posterior en datos lo deja desactualizado.
 */
function withSummary(
  s: Session,
  now: string,
  parts: { generated: string; edited: string },
): Session {
  const next = bump(s, now, {
    summary: {
      generated: parts.generated,
      edited: parts.edited,
      isEdited: parts.edited.trim() !== '',
      updatedAt: now,
      basisRevision: s.revision + 1,
    },
  })
  return next
}

/** Una sesión finalizada solo admite reabrirla, navegar y las notas profesionales. */
function isAllowedWhenCompleted(command: SessionCommand): boolean {
  return (
    command.type === 'session/setStatus' ||
    command.type === 'navigate' ||
    command.type.startsWith('note/')
  )
}

export function reduceSession(
  session: Session,
  command: SessionCommand,
  now: string,
  options: ValidateOptions = {},
): ReduceResult {
  if (session.status === 'completed' && !isAllowedWhenCompleted(command)) {
    return {
      ok: false,
      error: {
        code: 'locked',
        message: 'La sesión está finalizada y no se puede editar. Reábrela para hacer cambios.',
      },
    }
  }
  const outcome = apply(session, command, now)
  if (isError(outcome)) return { ok: false, error: outcome }

  const checked = validateSession(outcome, options)
  if (!checked.ok) {
    return {
      ok: false,
      error: {
        code: 'invalid',
        message: 'Los datos no cumplen el modelo. No se aplicó el cambio.',
        issues: checked.issues,
      },
    }
  }
  return { ok: true, session: checked.session }
}

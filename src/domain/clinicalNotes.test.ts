// Fase 9 (dominio): notas profesionales separadas del autorreporte, y
// migración compatible de sesiones anteriores. Datos ficticios.
import { describe, expect, it } from 'vitest'
import { emptySession, fakeId, LATER, makeAction, makeDirection, makeRating, NOW } from '../test/fixtures'
import { notesOf } from './session'
import { reduceSession, type SessionCommand } from './reducer'
import { validateSession } from './validate'
import { isSummaryStale } from '../export/summary'
import type { ClinicalNote, Session } from './types'

function run(session: Session, command: SessionCommand, now = LATER): Session {
  const result = reduceSession(session, command, now)
  if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message} ${result.error.issues?.join('; ') ?? ''}`)
  return result.session
}

function attempt(session: Session, command: SessionCommand) {
  return reduceSession(session, command, LATER)
}

/** Sesión ficticia con un área, una dirección, una acción y una valoración. */
function base(): Session {
  let s = emptySession()
  s = run(s, { type: 'area/add', area: { id: fakeId(10), label: 'Vida cotidiana', custom: false } }, NOW)
  s = run(
    s,
    {
      type: 'direction/add',
      direction: makeDirection(fakeId(20), fakeId(10), {
        label: 'Conversar con una vecina',
        personalDefinition: 'Hablar sin motivo práctico',
        currentBehavior: 'Evito hablar',
      }),
    },
    NOW,
  )
  s = run(s, { type: 'action/add', action: makeAction(fakeId(30), fakeId(20), { behavior: 'Saludar' }) }, NOW)
  s = run(s, { type: 'rating/set', rating: makeRating(fakeId(40), fakeId(10), 0) }, NOW)
  return s
}

function note(overrides: Partial<ClinicalNote> = {}): ClinicalNote {
  return {
    id: fakeId(50),
    sessionId: fakeId(1),
    kind: 'observation',
    body: 'Nota ficticia',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('notas profesionales (fase 9)', () => {
  it('añadir, editar y eliminar una nota no toca el autorreporte', () => {
    const before = base()
    const snapshot = JSON.stringify({
      areas: before.areas,
      directions: before.directions,
      actions: before.actions,
      ratings: before.ratings,
    })

    let s = run(before, { type: 'note/add', note: note({ directionId: fakeId(20) }) })
    expect(notesOf(s)).toHaveLength(1)
    s = run(s, { type: 'note/update', noteId: fakeId(50), patch: { body: 'Texto revisado', kind: 'decision' } })
    expect(notesOf(s)[0]).toMatchObject({ body: 'Texto revisado', kind: 'decision', directionId: fakeId(20) })
    s = run(s, { type: 'note/remove', noteId: fakeId(50) })
    expect(notesOf(s)).toHaveLength(0)

    const after = JSON.stringify({
      areas: s.areas,
      directions: s.directions,
      actions: s.actions,
      ratings: s.ratings,
    })
    expect(after).toBe(snapshot)
  })

  it('rechaza una nota sin texto y una dirección vinculada que no existe', () => {
    const s = base()
    const blank = attempt(s, { type: 'note/add', note: note({ body: '   ' }) })
    expect(blank.ok).toBe(false)
    if (!blank.ok) expect(blank.error.code).toBe('required')

    const missing = attempt(s, { type: 'note/add', note: note({ directionId: fakeId(99) }) })
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.error.code).toBe('not_found')
  })

  it('quitar el vínculo de dirección deja la nota sin dirección', () => {
    let s = run(base(), { type: 'note/add', note: note({ directionId: fakeId(20) }) })
    s = run(s, { type: 'note/update', noteId: fakeId(50), patch: { directionId: null } })
    expect(notesOf(s)[0].directionId).toBeUndefined()
  })

  it('una nota de otra sesión o con dirección inexistente no pasa la validación', () => {
    const s = base()
    const foreign = { ...s, clinicalNotes: [note({ sessionId: fakeId(999) })] }
    expect(validateSession(foreign).ok).toBe(false)

    const dangling = { ...s, clinicalNotes: [note({ sessionId: s.id, directionId: fakeId(98) })] }
    const result = validateSession(dangling)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues.join(' ')).toMatch(/dirección inexistente/)
  })

  it('una sesión anterior a la fase 9, sin clinicalNotes, es válida y se lee como lista vacía', () => {
    const legacy: Partial<Session> = { ...base() }
    delete legacy.clinicalNotes
    const check = validateSession(legacy)
    expect(check.ok).toBe(true)
    expect(notesOf(legacy as Session)).toEqual([])
  })
})

describe('resumen desactualizado (fase 8)', () => {
  it('generar el resumen lo deja al día; cambiar datos lo deja desactualizado', () => {
    let s = base()
    s = run(s, { type: 'summary/set', generated: 'Texto generado', edited: '' })
    expect(isSummaryStale(s)).toBe(false)

    s = run(s, { type: 'direction/update', directionId: fakeId(20), patch: { situation: 'Reuniones' } })
    expect(isSummaryStale(s)).toBe(true)
  })

  it('editar la prosa no deja el resumen desactualizado', () => {
    let s = run(base(), { type: 'summary/set', generated: 'Texto generado', edited: '' })
    s = run(s, { type: 'summary/edit', edited: 'Mi texto' })
    expect(isSummaryStale(s)).toBe(false)
    expect(s.summary.isEdited).toBe(true)
    expect(s.summary.generated).toBe('Texto generado')
  })

  it('añadir o editar notas no deja el resumen desactualizado', () => {
    let s = run(base(), { type: 'summary/set', generated: 'Texto generado', edited: '' })
    s = run(s, { type: 'note/add', note: note() })
    expect(isSummaryStale(s)).toBe(false)
  })

  it('sin texto generado no hay nada que marcar como desactualizado', () => {
    expect(isSummaryStale(base())).toBe(false)
  })

  it('un resumen generado demasiado largo se rechaza sin cambiar la sesión', () => {
    const s = base()
    const result = attempt(s, { type: 'summary/set', generated: 'x'.repeat(2001), edited: '' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('invalid')
  })
})

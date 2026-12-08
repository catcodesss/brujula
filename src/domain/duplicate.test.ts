import { describe, expect, it } from 'vitest'
import { duplicateSession } from './duplicate'
import { reduceSession } from './reducer'
import { LATER, emptySession, fakeId, makeDirection } from '../test/fixtures'
import { LIBRARY_CARD_IDS } from '../content/cards'
import type { Session } from './types'

function build(): Session {
  let s = emptySession()
  const steps = [
    { type: 'area/add' as const, area: { id: fakeId(10), label: 'Aprendizaje', custom: false } },
    { type: 'selection/set' as const, cardId: 'card-aprender', areaIds: [fakeId(10)], status: 'kept' as const },
    { type: 'group/create' as const, group: { id: fakeId(20), label: 'Grupo', cardIds: ['card-aprender'] } },
    { type: 'direction/add' as const, direction: makeDirection(fakeId(30), fakeId(10), { label: 'Aprender cada semana' }) },
    { type: 'action/add' as const, action: { id: fakeId(40), directionId: fakeId(30), behavior: 'Leer diez minutos', context: '', when: '', barriers: '', alternative: '', createdAt: LATER, updatedAt: LATER } },
    { type: 'rating/set' as const, rating: { id: fakeId(50), areaId: fakeId(10), value: 0, context: '', recordedAt: LATER } },
  ]
  for (const cmd of steps) {
    const r = reduceSession(s, cmd, LATER, { libraryCardIds: LIBRARY_CARD_IDS })
    if (!r.ok) throw new Error(r.error.message)
    s = r.session
  }
  return s
}

describe('duplicateSession', () => {
  it('genera nuevos IDs y conserva la procedencia', () => {
    const source = build()
    const copy = duplicateSession(source, LATER)
    expect(copy.id).not.toBe(source.id)
    expect(copy.areas[0].id).not.toBe(source.areas[0].id)
    expect(copy.directions[0].id).not.toBe(source.directions[0].id)
    expect(copy.sourceId).toBe(source.id)
    expect(copy.sourceVersion).toBe(source.revision)
    expect(copy.sourceApp).toBe('brujula')
    expect(copy.revision).toBe(0)
    expect(copy.status).toBe('draft')
  })

  it('mantiene referencias internas coherentes', () => {
    const copy = duplicateSession(build(), LATER)
    const areaIds = new Set(copy.areas.map((a) => a.id))
    const directionIds = new Set(copy.directions.map((d) => d.id))
    expect(copy.directions.every((d) => areaIds.has(d.areaId))).toBe(true)
    expect(copy.actions.every((a) => directionIds.has(a.directionId))).toBe(true)
    expect(copy.ratings[0].value).toBe(0)
    expect(copy.selections[0].cardId).toBe('card-aprender')
    expect(copy.selections[0].groupId).toBe(copy.groups[0].id)
  })

  it('pasa la validación del modelo', () => {
    const copy = duplicateSession(build(), LATER)
    const r = reduceSession(copy, { type: 'session/setAlias', alias: 'Copia' }, LATER, {
      libraryCardIds: LIBRARY_CARD_IDS,
    })
    expect(r.ok).toBe(true)
  })
})

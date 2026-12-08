import { describe, expect, it } from 'vitest'
import { fakeId, LATER, emptySession } from '../test/fixtures'
import { reduceSession, type SessionCommand } from './reducer'
import { validateSession } from './validate'
import type { Session } from './types'

function mustApply(session: Session, command: SessionCommand): Session {
  const result = reduceSession(session, command, LATER)
  if (!result.ok) throw new Error(result.error.message)
  return result.session
}

describe('biblioteca: duplicar, editar y archivar tarjetas propias', () => {
  it('duplicar una tarjeta base crea una tarjeta propia con su origen y no altera la base', () => {
    let s = emptySession()
    s = mustApply(s, {
      type: 'card/addCustom',
      card: { id: fakeId(60), label: 'Escuchar (copia)', description: 'Dar espacio', custom: true, duplicatedFrom: 'card-escuchar' },
    })
    expect(s.customCards[0].duplicatedFrom).toBe('card-escuchar')
    expect(validateSession(s).ok).toBe(true)
  })

  it('archivar conserva la tarjeta y sus selecciones; restaurar la vuelve visible', () => {
    let s = emptySession()
    s = mustApply(s, { type: 'card/addCustom', card: { id: fakeId(61), label: 'Mi tarjeta', description: '', custom: true } })
    s = mustApply(s, { type: 'selection/set', cardId: fakeId(61), areaIds: [], status: 'kept' })
    s = mustApply(s, { type: 'card/setArchived', cardId: fakeId(61), archived: true })
    expect(s.customCards[0].archived).toBe(true)
    expect(s.selections).toHaveLength(1)
    expect(validateSession(s).ok).toBe(true)
    s = mustApply(s, { type: 'card/setArchived', cardId: fakeId(61), archived: false })
    expect(s.customCards[0].archived).toBe(false)
  })

  it('editar una tarjeta propia conserva su estado de archivo', () => {
    let s = emptySession()
    s = mustApply(s, { type: 'card/addCustom', card: { id: fakeId(62), label: 'A', description: '', custom: true } })
    s = mustApply(s, { type: 'card/setArchived', cardId: fakeId(62), archived: true })
    s = mustApply(s, { type: 'card/updateCustom', cardId: fakeId(62), label: 'B', description: 'nueva' })
    expect(s.customCards[0]).toMatchObject({ label: 'B', archived: true })
  })

  it('archivar una tarjeta inexistente se rechaza', () => {
    const result = reduceSession(emptySession(), { type: 'card/setArchived', cardId: fakeId(63), archived: true }, LATER)
    expect(result.ok).toBe(false)
  })

  it('valida tipos de archived y duplicatedFrom', () => {
    const s = emptySession()
    const bad = { ...s, customCards: [{ id: fakeId(64), label: 'X', description: '', custom: true, archived: 'sí' }] }
    expect(validateSession(bad).ok).toBe(false)
    const badOrigin = { ...s, customCards: [{ id: fakeId(65), label: 'X', description: '', custom: true, duplicatedFrom: 3 }] }
    expect(validateSession(badOrigin).ok).toBe(false)
  })
})

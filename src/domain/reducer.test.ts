import { describe, expect, it } from 'vitest'
import { fakeId, LATER, makeAction, makeDirection, makeRating, NOW, emptySession } from '../test/fixtures'
import { dependentsOfArea, reduceSession, type SessionCommand } from './reducer'
import { createSession } from './session'
import type { Session } from './types'
import { LIMITS } from './limits'

function apply(session: Session, command: SessionCommand, now = LATER) {
  return reduceSession(session, command, now)
}

function mustApply(session: Session, command: SessionCommand, now = LATER): Session {
  const result = apply(session, command, now)
  if (!result.ok) throw new Error(`Se esperaba éxito: ${result.error.message} ${result.error.issues ?? ''}`)
  return result.session
}

/** Sesión con dos áreas, dos tarjetas seleccionadas y una dirección con acción y valoración. */
function populated(): Session {
  let s = emptySession()
  s = mustApply(s, { type: 'area/add', area: { id: fakeId(10), label: 'Vínculos', custom: false } })
  s = mustApply(s, { type: 'area/add', area: { id: fakeId(11), label: 'Trabajo', custom: false } })
  s = mustApply(s, { type: 'selection/set', cardId: 'escuchar', areaIds: [fakeId(10)], status: 'kept' })
  s = mustApply(s, { type: 'selection/set', cardId: 'crear', areaIds: [fakeId(11)], status: 'unsure' })
  s = mustApply(s, { type: 'direction/add', direction: makeDirection(fakeId(20), fakeId(10)) })
  s = mustApply(s, { type: 'action/add', action: makeAction(fakeId(30), fakeId(20)) })
  s = mustApply(s, { type: 'rating/set', rating: makeRating(fakeId(40), fakeId(10), 6) })
  return s
}

describe('createSession', () => {
  it('crea una sesión válida en borrador con revisión 0 y campos opcionales vacíos', () => {
    const s = createSession({ now: NOW, timeZone: 'America/Lima' })
    expect(s.schemaVersion).toBe(1)
    expect(s.revision).toBe(0)
    expect(s.status).toBe('draft')
    expect(s.mode).toBe('consultant')
    expect(s.summary).toEqual({ generated: '', edited: '', isEdited: false, updatedAt: null })
    expect(s.id).toMatch(/^[0-9a-f-]{36}$/)
  })
})

describe('áreas', () => {
  it('añade y renombra áreas', () => {
    const s = populated()
    const renamed = mustApply(s, { type: 'area/rename', areaId: fakeId(10), label: 'Familia y amistades' })
    expect(renamed.areas.find((a) => a.id === fakeId(10))?.label).toBe('Familia y amistades')
    expect(renamed.revision).toBe(s.revision + 1)
  })

  it('acepta área propia y la marca como custom', () => {
    const s = mustApply(emptySession(), {
      type: 'area/add',
      area: { id: fakeId(12), label: 'Huerto', custom: true },
    })
    expect(s.areas).toEqual([{ id: fakeId(12), label: 'Huerto', custom: true }])
  })

  it('rechaza un nombre vacío y deja la sesión intacta', () => {
    const s = populated()
    const result = apply(s, { type: 'area/rename', areaId: fakeId(10), label: '   ' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('required')
  })

  it('rechaza etiquetas de más de 120 caracteres sin truncarlas', () => {
    const s = populated()
    const long = 'a'.repeat(LIMITS.label + 1)
    const result = apply(s, { type: 'area/rename', areaId: fakeId(10), label: long })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('invalid')
    expect(s.areas[0].label).toBe('Vínculos')
  })

  it('no elimina un área con direcciones si se elige cancelar', () => {
    const s = populated()
    const result = apply(s, { type: 'area/remove', areaId: fakeId(10), dependents: 'cancel' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('has_dependents')
    expect(s.directions).toHaveLength(1)
  })

  it('elimina área con dependientes en cascada cuando se confirma', () => {
    const s = populated()
    expect(dependentsOfArea(s, fakeId(10))).toEqual({ directions: 1, actions: 1, ratings: 1 })
    const next = mustApply(s, { type: 'area/remove', areaId: fakeId(10), dependents: 'delete' })
    expect(next.areas.map((a) => a.id)).toEqual([fakeId(11)])
    expect(next.directions).toHaveLength(0)
    expect(next.actions).toHaveLength(0)
    expect(next.ratings).toHaveLength(0)
    expect(next.selections.find((x) => x.cardId === 'escuchar')?.areaIds).toEqual([])
  })

  it('permite eliminar un área sin dependientes sin confirmación extra', () => {
    const s = populated()
    const next = mustApply(s, { type: 'area/remove', areaId: fakeId(11), dependents: 'cancel' })
    expect(next.areas.map((a) => a.id)).toEqual([fakeId(10)])
  })
})

describe('selecciones y grupos', () => {
  it('una selección no es una dirección: cambia el estado sin crear direcciones', () => {
    const s = populated()
    const next = mustApply(s, { type: 'selection/set', cardId: 'escuchar', areaIds: [], status: 'discarded' })
    expect(next.selections.find((x) => x.cardId === 'escuchar')?.status).toBe('discarded')
    expect(next.directions).toHaveLength(1)
  })

  it('rechaza una selección que apunta a un área inexistente', () => {
    const s = populated()
    const result = apply(s, { type: 'selection/set', cardId: 'escuchar', areaIds: [fakeId(99)], status: 'kept' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('invalid')
  })

  it('agrupa, renombra y desagrupa sin perder tarjetas', () => {
    let s = populated()
    s = mustApply(s, {
      type: 'group/create',
      group: { id: fakeId(50), label: 'Relación', cardIds: ['escuchar', 'crear'] },
    })
    expect(s.groups[0].cardIds).toEqual(['escuchar', 'crear'])
    expect(s.selections.every((x) => x.groupId === fakeId(50))).toBe(true)

    s = mustApply(s, { type: 'group/rename', groupId: fakeId(50), label: 'Conexión' })
    expect(s.groups[0].label).toBe('Conexión')

    s = mustApply(s, { type: 'group/delete', groupId: fakeId(50) })
    expect(s.groups).toHaveLength(0)
    expect(s.selections).toHaveLength(2)
    expect(s.selections.every((x) => x.groupId === null)).toBe(true)
  })

  it('mover una tarjeta a otro grupo la quita del anterior', () => {
    let s = populated()
    s = mustApply(s, { type: 'group/create', group: { id: fakeId(50), label: 'A', cardIds: ['escuchar'] } })
    s = mustApply(s, { type: 'group/create', group: { id: fakeId(51), label: 'B', cardIds: [] } })
    s = mustApply(s, { type: 'group/assign', cardId: 'escuchar', groupId: fakeId(51) })
    expect(s.groups.find((g) => g.id === fakeId(50))?.cardIds).toEqual([])
    expect(s.groups.find((g) => g.id === fakeId(51))?.cardIds).toEqual(['escuchar'])
  })

  it('no agrupa tarjetas que no tienen selección', () => {
    const result = apply(populated(), {
      type: 'group/create',
      group: { id: fakeId(50), label: 'X', cardIds: ['inexistente'] },
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('not_found')
  })
})

describe('direcciones y acciones', () => {
  it('actualiza una dirección conservando createdAt y registrando updatedAt', () => {
    const s = populated()
    const next = mustApply(s, {
      type: 'direction/update',
      directionId: fakeId(20),
      patch: { personalDefinition: 'Estar presente sin prisa' },
    })
    const d = next.directions[0]
    expect(d.personalDefinition).toBe('Estar presente sin prisa')
    expect(d.createdAt).toBe(NOW)
    expect(d.updatedAt).toBe(LATER)
  })

  it('al eliminar una dirección elimina sus acciones', () => {
    const next = mustApply(populated(), { type: 'direction/remove', directionId: fakeId(20) })
    expect(next.directions).toHaveLength(0)
    expect(next.actions).toHaveLength(0)
  })

  it('exige conducta no vacía para una acción', () => {
    const result = apply(populated(), {
      type: 'action/add',
      action: makeAction(fakeId(31), fakeId(20), { behavior: '' }),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('required')
  })

  it('rechaza una acción cuya dirección no existe', () => {
    const result = apply(populated(), {
      type: 'action/add',
      action: makeAction(fakeId(31), fakeId(99)),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.code).toBe('invalid')
  })
})

describe('valoraciones: null frente a cero', () => {
  it('null significa no registrada y 0 es un valor válido distinto', () => {
    let s = populated()
    s = mustApply(s, { type: 'rating/set', rating: makeRating(fakeId(41), fakeId(11), null) })
    s = mustApply(s, { type: 'rating/set', rating: makeRating(fakeId(42), fakeId(11), 0) })
    expect(s.ratings.find((r) => r.id === fakeId(41))?.value).toBeNull()
    expect(s.ratings.find((r) => r.id === fakeId(42))?.value).toBe(0)
  })

  it('rechaza valores fuera de 0–10 o no numéricos', () => {
    for (const value of [11, -1, Number.NaN]) {
      const result = apply(populated(), { type: 'rating/set', rating: makeRating(fakeId(43), fakeId(10), value) })
      expect(result.ok).toBe(false)
    }
  })
})

describe('navegación', () => {
  it('volver atrás no pierde datos ni incrementa la revisión', () => {
    const s = populated()
    const forward = mustApply(s, { type: 'navigate', step: 4 })
    const back = mustApply(forward, { type: 'navigate', step: 1 })
    expect(back.step).toBe(1)
    expect(back.areas).toEqual(s.areas)
    expect(back.directions).toEqual(s.directions)
    expect(back.revision).toBe(s.revision)
  })
})

describe('invariantes generales', () => {
  it('incrementa la revisión en cada cambio de datos', () => {
    const s = populated()
    const next = mustApply(s, { type: 'area/add', area: { id: fakeId(13), label: 'Ocio', custom: false } })
    expect(next.revision).toBe(s.revision + 1)
    expect(next.updatedAt).toBe(LATER)
  })

  it('no modifica la sesión original al fallar', () => {
    const s = populated()
    const snapshot = structuredClone(s)
    apply(s, { type: 'area/remove', areaId: fakeId(10), dependents: 'cancel' })
    expect(s).toEqual(snapshot)
  })

  it('rechaza más de 100 áreas sin truncar', () => {
    let s = emptySession()
    for (let i = 0; i < 100; i++) {
      s = mustApply(s, { type: 'area/add', area: { id: fakeId(1000 + i), label: `Área ${i}`, custom: true } })
    }
    const result = apply(s, { type: 'area/add', area: { id: fakeId(2000), label: 'Extra', custom: true } })
    expect(result.ok).toBe(false)
    expect(s.areas).toHaveLength(100)
  })

  it('rechaza ids duplicados', () => {
    const s = populated()
    const result = apply(s, { type: 'area/add', area: { id: fakeId(10), label: 'Repetida', custom: false } })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.issues?.some((i) => i.includes('duplicado'))).toBe(true)
  })
})

describe('sesión finalizada', () => {
  it('bloquea ediciones, permite reabrir y no borra datos', () => {
    const done = mustApply(populated(), { type: 'session/setStatus', status: 'completed' })
    const blocked = apply(done, { type: 'area/add', area: { id: fakeId(99), label: 'Otra', custom: true } })
    expect(blocked.ok).toBe(false)
    if (!blocked.ok) expect(blocked.error.code).toBe('locked')
    expect(apply(done, { type: 'navigate', step: 2 }).ok).toBe(true)
    const reopened = mustApply(done, { type: 'session/setStatus', status: 'draft' })
    expect(reopened.areas.length).toBe(done.areas.length)
    expect(apply(reopened, { type: 'area/add', area: { id: fakeId(99), label: 'Otra', custom: true } }).ok).toBe(true)
  })
})

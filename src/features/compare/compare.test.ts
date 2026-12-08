import { describe, expect, it } from 'vitest'
import { createSession } from '../../domain/session'
import type { Area, Rating, Session } from '../../domain/types'
import {
  areaKey,
  buildComparison,
  comparisonBlocker,
  overlaySeries,
  type ComparableSession,
} from './compare'

// Datos ficticios.
const NOW = '2026-01-10T10:00:00.000Z'
let counter = 0
const uid = (prefix: string) => {
  counter += 1
  return `${prefix}${String(counter).padStart(4, '0')}-0000-4000-8000-000000000000`
}

function makeSession(alias: string, areas: Array<[string, string]>, ratings: Array<[string, number | null, string]>): ComparableSession {
  const base = createSession({ id: uid('5'), now: NOW, timeZone: 'UTC' })
  const areaList: Area[] = areas.map(([label]) => ({ id: uid('a'), label, custom: false }))
  const ratingList: Rating[] = ratings.map(([label, value, when]) => {
    const area = areaList.find((a) => a.label === label)!
    return { id: uid('r'), areaId: area.id, value, context: '', recordedAt: when }
  })
  const session: Session = { ...base, areas: areaList, ratings: ratingList }
  return { session, alias }
}

describe('comparación temporal — elección y confirmación', () => {
  const a = makeSession('A', [['Aprendizaje', 'Aprendizaje']], [])
  const b = makeSession('B', [['Aprendizaje', 'Aprendizaje']], [])

  it('exige al menos dos sesiones', () => {
    expect(comparisonBlocker([a], true)).not.toBeNull()
  })

  it('exige confirmar que es la misma persona', () => {
    expect(comparisonBlocker([a, b], false)).toMatch(/misma persona/)
    expect(comparisonBlocker([a, b], true)).toBeNull()
  })

  it('rechaza sesiones repetidas', () => {
    expect(comparisonBlocker([a, a], true)).toMatch(/repetidas/)
  })

  it('no empareja por alias: dos sesiones con el mismo alias no se fusionan', () => {
    const first = makeSession('Mismo', [['Aprendizaje', 'Aprendizaje']], [['Aprendizaje', 3, NOW]])
    const second = makeSession('Mismo', [['Aprendizaje', 'Aprendizaje']], [['Aprendizaje', 7, NOW]])
    const result = buildComparison([first, second])
    expect(result.sessionIds).toHaveLength(2)
    expect(result.areas[0].cells.map((c) => c.value)).toEqual([3, 7])
  })
})

describe('comparación temporal — áreas', () => {
  it('compara solo áreas presentes en todas las sesiones y lista el resto como no comparable', () => {
    const first = makeSession('Ene', [['Aprendizaje', 'Aprendizaje'], ['Vida cotidiana', 'Vida cotidiana']], [
      ['Aprendizaje', 4, '2026-01-02T00:00:00.000Z'],
    ])
    const second = makeSession('Mar', [['Aprendizaje', 'Aprendizaje'], ['Ocio', 'Ocio']], [
      ['Aprendizaje', 6, '2026-03-02T00:00:00.000Z'],
    ])
    const result = buildComparison([first, second])
    expect(result.areas.map((a) => a.label)).toEqual(['Aprendizaje'])
    expect(result.notComparable.map((n) => n.label).sort()).toEqual(['Ocio', 'Vida cotidiana'])
    expect(result.notComparable.find((n) => n.label === 'Ocio')?.missingIn).toEqual(['Ene'])
  })

  it('empareja nombres sin distinguir tildes ni mayúsculas', () => {
    expect(areaKey('Participación Social')).toBe(areaKey('participacion social'))
    const first = makeSession('x', [['Participación social', 'Participación social']], [])
    const second = makeSession('y', [['participacion SOCIAL', 'participacion SOCIAL']], [])
    const result = buildComparison([first, second])
    expect(result.areas).toHaveLength(1)
    expect(result.notComparable).toHaveLength(0)
  })

  it('usa la valoración más reciente de cada área', () => {
    const s = makeSession('x', [['Aprendizaje', 'Aprendizaje']], [
      ['Aprendizaje', 2, '2026-01-01T00:00:00.000Z'],
      ['Aprendizaje', 8, '2026-02-01T00:00:00.000Z'],
    ])
    const other = makeSession('y', [['Aprendizaje', 'Aprendizaje']], [])
    const result = buildComparison([s, other])
    expect(result.areas[0].cells[0]).toEqual({ value: 8, hasRating: true, recordedAt: '2026-02-01T00:00:00.000Z' })
  })

  it('no interpola: una valoración ausente es null y 0 es un valor válido', () => {
    const first = makeSession('x', [['Aprendizaje', 'Aprendizaje']], [['Aprendizaje', 0, '2026-01-01T00:00:00.000Z']])
    const second = makeSession('y', [['Aprendizaje', 'Aprendizaje']], [])
    const result = buildComparison([first, second])
    expect(result.areas[0].cells[0].value).toBe(0)
    expect(result.areas[0].cells[1]).toEqual({ value: null, hasRating: false, recordedAt: null })
  })

  it('registrar null explícito sigue siendo "no registrado"', () => {
    const first = makeSession('x', [['Aprendizaje', 'Aprendizaje']], [['Aprendizaje', null, '2026-01-01T00:00:00.000Z']])
    const second = makeSession('y', [['Aprendizaje', 'Aprendizaje']], [['Aprendizaje', 5, '2026-01-01T00:00:00.000Z']])
    const result = buildComparison([first, second])
    expect(result.areas[0].cells[0].hasRating).toBe(true)
    expect(result.areas[0].cells[0].value).toBeNull()
  })
})

describe('mapa superpuesto', () => {
  it('admite como máximo dos series', () => {
    const a = makeSession('a', [['Aprendizaje', 'Aprendizaje']], [])
    const b = makeSession('b', [['Aprendizaje', 'Aprendizaje']], [])
    const c = makeSession('c', [['Aprendizaje', 'Aprendizaje']], [])
    const result = buildComparison([a, b, c])
    const ids = result.sessionIds
    const overlay = overlaySeries(result, ids)
    expect(overlay).toEqual({ error: expect.any(String) })
    const two = overlaySeries(result, ids.slice(0, 2))
    expect('series' in two && two.series).toHaveLength(2)
  })
})

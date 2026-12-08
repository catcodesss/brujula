// Datos ficticios.
import { describe, expect, it } from 'vitest'
import type { Area, Rating } from '../../domain/types'
import {
  areaRatings,
  describeValue,
  latestRatings,
  mapSelection,
  radialPoint,
  valueFraction,
} from './mapModel'

const NOW = '2026-01-10T10:00:00.000Z'
const LATER = '2026-01-12T10:00:00.000Z'

function area(n: number): Area {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    label: `Área ficticia ${n}`,
    custom: false,
  }
}

function rating(id: number, areaId: string, value: number | null, recordedAt = NOW): Rating {
  return {
    id: `10000000-0000-4000-8000-${String(id).padStart(12, '0')}`,
    areaId,
    value,
    context: '',
    recordedAt,
  }
}

describe('mapa: valoraciones', () => {
  it('distingue null (no registrado) de 0 (valor válido)', () => {
    const areas = [area(1), area(2)]
    const rows = areaRatings(areas, [rating(1, areas[0].id, 0), rating(2, areas[1].id, null)])
    expect(rows[0].value).toBe(0)
    expect(rows[1].value).toBeNull()
    expect(describeValue(rows[0].value, true)).toBe('0 de 10')
    expect(describeValue(rows[1].value, true)).toBe('No registrada')
    expect(describeValue(null, false)).toBe('Sin registrar')
  })

  it('usa la valoración más reciente por área', () => {
    const a = area(1)
    const latest = latestRatings([
      rating(1, a.id, 3, NOW),
      rating(2, a.id, 8, LATER),
      rating(3, a.id, 5, NOW),
    ])
    expect(latest.get(a.id)?.value).toBe(8)
  })

  it('el fraccional 0 queda en el centro y null no tiene posición', () => {
    expect(valueFraction(0)).toBe(0)
    expect(valueFraction(10)).toBe(1)
    expect(valueFraction(null)).toBeNull()
    const center = radialPoint(0, 4, 0, 100, 160)
    expect(center.x).toBeCloseTo(160)
    expect(center.y).toBeCloseTo(160)
  })

  it('10 queda sobre el radio, en el eje superior para el primer eje', () => {
    const top = radialPoint(0, 4, 1, 100, 160)
    expect(top.x).toBeCloseTo(160)
    expect(top.y).toBeCloseTo(60)
  })
})

describe('mapa: selección de ejes', () => {
  it('muestra por defecto las primeras 8 áreas y nunca más de 8', () => {
    const areas = Array.from({ length: 10 }, (_, i) => area(i + 1))
    const all = areaRatings(areas, [])
    expect(mapSelection(all, null)).toHaveLength(8)
  })

  it('respeta la selección elegida, ignora ids inexistentes y limita a 8', () => {
    const areas = Array.from({ length: 10 }, (_, i) => area(i + 1))
    const all = areaRatings(areas, [])
    const chosen = [...areas.map((a) => a.id), 'no-existe']
    const shown = mapSelection(all, chosen)
    expect(shown).toHaveLength(8)
    expect(shown.every((s) => s.area.id !== 'no-existe')).toBe(true)
  })

  it('con una sola área devuelve esa área sin valor', () => {
    const areas = [area(1)]
    const shown = mapSelection(areaRatings(areas, []), null)
    expect(shown).toHaveLength(1)
    expect(shown[0].value).toBeNull()
  })
})

describe('mapa: etiquetas largas y geometría (fase 06)', () => {
  it('una etiqueta de 300 caracteres se conserva completa, sin truncar', () => {
    const long = 'Área ficticia con una etiqueta muy larga. '.repeat(8).trim()
    const longArea: Area = { id: area(1).id, label: long, custom: true }
    const rows = areaRatings([longArea], [rating(1, longArea.id, 7)])
    expect(rows[0].area.label).toBe(long)
    expect(rows[0].area.label.length).toBeGreaterThan(200)
  })

  it('con 8 ejes todos los puntos y números quedan dentro del viewBox de 320 px', () => {
    for (let index = 0; index < 8; index++) {
      for (const fraction of [0, 0.5, 1]) {
        const p = radialPoint(index, 8, fraction, 110 + 22, 160)
        expect(p.x).toBeGreaterThanOrEqual(0)
        expect(p.x).toBeLessThanOrEqual(320)
        expect(p.y).toBeGreaterThanOrEqual(0)
        expect(p.y).toBeLessThanOrEqual(320)
      }
    }
  })
})

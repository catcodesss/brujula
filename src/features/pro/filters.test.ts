// Fase 9: filtros de la lista, casos demo válidos y solo en memoria. Datos ficticios.
import { describe, expect, it } from 'vitest'
import { validateSession } from '../../domain/validate'
import type { SessionListItem } from '../../storage/repository'
import { DEMO_CASES } from './demoCases'
import { filterSessions, NO_FILTERS } from './filters'

const items: SessionListItem[] = [
  { id: '1', alias: 'Caso ficticio A', mode: 'professional', status: 'draft', revision: 1, updatedAt: '2026-01-10T10:00:00.000Z' },
  { id: '2', alias: 'caso ficticio B', mode: 'consultant', status: 'completed', revision: 4, updatedAt: '2026-02-20T23:30:00.000Z' },
  { id: '3', alias: '', mode: 'consultant', status: 'draft', revision: 2, updatedAt: '2026-03-01T08:00:00.000Z' },
]

describe('filtros de la lista de sesiones', () => {
  it('sin filtros devuelve todas', () => {
    expect(filterSessions(items, NO_FILTERS)).toHaveLength(3)
  })

  it('el alias ignora mayúsculas y no encuentra sesiones sin alias', () => {
    const found = filterSessions(items, { ...NO_FILTERS, alias: 'CASO' })
    expect(found.map((i) => i.id)).toEqual(['1', '2'])
  })

  it('el estado filtra por borrador o completada', () => {
    expect(filterSessions(items, { ...NO_FILTERS, status: 'completed' }).map((i) => i.id)).toEqual(['2'])
    expect(filterSessions(items, { ...NO_FILTERS, status: 'draft' }).map((i) => i.id)).toEqual(['1', '3'])
  })

  it('la fecha es inclusiva en ambos extremos (día UTC)', () => {
    const found = filterSessions(items, { ...NO_FILTERS, from: '2026-02-20', to: '2026-02-20' })
    expect(found.map((i) => i.id)).toEqual(['2'])
  })

  it('combina alias, fecha y estado', () => {
    const found = filterSessions(items, { alias: 'caso', from: '2026-01-01', to: '2026-12-31', status: 'draft' })
    expect(found.map((i) => i.id)).toEqual(['1'])
  })
})

describe('casos demo sintéticos', () => {
  it('son sesiones válidas según el modelo', () => {
    for (const demo of DEMO_CASES) {
      const check = validateSession(demo.make())
      expect(check.ok, demo.label).toBe(true)
    }
  })

  it('llevan alias ficticio y no contienen datos reales identificables', () => {
    for (const demo of DEMO_CASES) {
      const session = demo.make()
      expect(session.alias).toMatch(/ficticio/i)
      expect(session.mode).toBe('professional')
    }
  })

  it('cada llamada devuelve una copia nueva (no comparten estado)', () => {
    const a = DEMO_CASES[0].make()
    const b = DEMO_CASES[0].make()
    expect(a).not.toBe(b)
    expect(a).toEqual(b)
  })
})

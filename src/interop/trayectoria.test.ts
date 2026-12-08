import { describe, expect, it } from 'vitest'
import { createSession } from '../domain/session'
import type { Action, Direction, Session } from '../domain/types'
import {
  buildTrayectoriaExport,
  DEFAULT_TRANSFER_FIELDS,
  dedupeKey,
  mergeByKey,
  parseTrayectoriaExport,
  serializeTrayectoriaExport,
  type TransferFields,
} from './trayectoria'

const NOW = '2026-01-10T10:00:00.000Z'
const AREA_ID = 'a0000000-0000-4000-8000-000000000001'
const D1 = '11111111-1111-4000-8000-000000000001'
const D2 = '11111111-1111-4000-8000-000000000002'
const A1 = '22222222-2222-4000-8000-000000000001'
const A2 = '22222222-2222-4000-8000-000000000002'
const A3 = '22222222-2222-4000-8000-000000000003'

// Datos ficticios.
function fixture(): Session {
  const base = createSession({ id: '33333333-3333-4000-8000-000000000001', now: NOW, timeZone: 'UTC' })
  const direction = (id: string, label: string, text: string): Direction => ({
    id,
    areaId: AREA_ID,
    label,
    personalDefinition: text,
    origin: [],
    originNotes: '',
    examples: [],
    situation: '',
    currentBehavior: '',
    privateBarriers: '',
    environmentalBarriers: '',
    resources: '',
    createdAt: NOW,
    updatedAt: NOW,
  })
  const action = (id: string, directionId: string, behavior: string, context = ''): Action => ({
    id,
    directionId,
    behavior,
    context,
    when: '',
    barriers: '',
    alternative: '',
    createdAt: NOW,
    updatedAt: NOW,
  })
  return {
    ...base,
    areas: [{ id: AREA_ID, label: 'Aprendizaje', custom: false }],
    directions: [direction(D1, 'Estudiar', 'Dedicar tiempo a aprender algo nuevo'), direction(D2, 'Escuchar', '')],
    actions: [
      action(A1, D1, 'Leer 10 minutos', 'En la mañana'),
      action(A2, D1, 'Hacer un resumen'),
      action(A3, D2, 'Preguntar una vez'),
    ],
    alias: 'Alias ficticio',
    clinicalNotes: [
      {
        id: '44444444-4444-4000-8000-000000000001',
        sessionId: base.id,
        kind: 'observation',
        body: 'Nota profesional ficticia',
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
  }
}

const ALL_FIELDS: TransferFields = {
  personalDefinition: true,
  areaLabel: true,
  context: true,
  when: true,
  barriers: true,
  alternative: true,
}

describe('contrato Trayectoria — construcción', () => {
  it('usa el esquema 1 con origen y destino fijos y sin alias ni notas', () => {
    const { data } = buildTrayectoriaExport(fixture(), {
      directionIds: [D1, D2],
      fields: DEFAULT_TRANSFER_FIELDS,
      exportedAt: NOW,
      exportId: '55555555-5555-4000-8000-000000000001',
    })
    expect(data).toMatchObject({
      schemaVersion: 1,
      sourceApp: 'brujula',
      targetApp: 'trayectoria',
      exportedAt: NOW,
      sourceSessionId: '33333333-3333-4000-8000-000000000001',
    })
    const text = serializeTrayectoriaExport(data)
    expect(text).not.toContain('Alias ficticio')
    expect(text).not.toContain('Nota profesional')
    expect(text).not.toContain('clinicalNotes')
  })

  it('incluye solo los campos seleccionados', () => {
    const { data } = buildTrayectoriaExport(fixture(), {
      directionIds: [D1],
      fields: DEFAULT_TRANSFER_FIELDS,
      exportedAt: NOW,
    })
    const [direction] = data.directions
    expect(direction.personalDefinition).toBe('Dedicar tiempo a aprender algo nuevo')
    expect(direction.areaLabel).toBe('Aprendizaje')
    expect(data.actions[0]).not.toHaveProperty('context')
    expect(data.actions[0]).not.toHaveProperty('when')
  })

  it('no inventa campos vacíos: una definición vacía no aparece', () => {
    const { data } = buildTrayectoriaExport(fixture(), {
      directionIds: [D2],
      fields: ALL_FIELDS,
      exportedAt: NOW,
    })
    expect(data.directions[0]).not.toHaveProperty('personalDefinition')
  })

  it('transferencia parcial: solo las direcciones elegidas y sus acciones', () => {
    const { data, summary } = buildTrayectoriaExport(fixture(), {
      directionIds: [D2],
      fields: DEFAULT_TRANSFER_FIELDS,
      exportedAt: NOW,
    })
    expect(data.directions.map((d) => d.sourceId)).toEqual([D2])
    expect(data.actions.map((a) => a.sourceId)).toEqual([A3])
    expect(summary).toEqual({ directions: 1, actions: 1, excludedDirections: 1, excludedActions: 2 })
  })

  it('genera un contrato que el validador acepta (ida y vuelta)', () => {
    const { data } = buildTrayectoriaExport(fixture(), {
      directionIds: [D1, D2],
      fields: ALL_FIELDS,
      exportedAt: NOW,
    })
    const parsed = parseTrayectoriaExport(serializeTrayectoriaExport(data))
    expect(parsed).toEqual(expect.objectContaining({ ok: true }))
    if (parsed.ok) expect(parsed.data.actions).toHaveLength(3)
  })
})

describe('contrato Trayectoria — validación y compatibilidad', () => {
  const valid = () => {
    const { data } = buildTrayectoriaExport(fixture(), {
      directionIds: [D1, D2],
      fields: DEFAULT_TRANSFER_FIELDS,
      exportedAt: NOW,
    })
    return JSON.parse(serializeTrayectoriaExport(data)) as Record<string, unknown>
  }

  it('rechaza versiones de contrato desconocidas', () => {
    const data = { ...valid(), schemaVersion: 2 }
    const result = parseTrayectoriaExport(JSON.stringify(data))
    expect(result.ok).toBe(false)
  })

  it('rechaza un archivo que no viene de Brújula', () => {
    const result = parseTrayectoriaExport(JSON.stringify({ ...valid(), sourceApp: 'otra' }))
    expect(result.ok).toBe(false)
  })

  it('rechaza JSON que no es un contrato', () => {
    expect(parseTrayectoriaExport('{').ok).toBe(false)
    expect(parseTrayectoriaExport('[]').ok).toBe(false)
  })

  it('rechaza una acción cuya dirección no está en el archivo (referencia rota)', () => {
    const data = valid() as { directions: unknown[]; actions: Array<{ directionSourceId: string }> }
    data.actions[0].directionSourceId = '99999999-9999-4000-8000-999999999999'
    const result = parseTrayectoriaExport(JSON.stringify(data))
    expect(result.ok).toBe(false)
  })

  it('rechaza identificadores repetidos dentro del archivo', () => {
    const data = valid() as { directions: Array<{ sourceId: string }> }
    data.directions.push({ ...data.directions[0] })
    expect(parseTrayectoriaExport(JSON.stringify(data)).ok).toBe(false)
  })

  it('rechaza una fecha de exportación inválida', () => {
    expect(parseTrayectoriaExport(JSON.stringify({ ...valid(), exportedAt: 'ayer' })).ok).toBe(false)
  })
})

describe('deduplicación por sourceApp + sourceId', () => {
  it('la clave combina origen e identificador', () => {
    expect(dedupeKey('brujula', D1)).toBe(`brujula:${D1}`)
  })

  it('reexportar la misma dirección actualiza, no duplica', () => {
    const first = [{ sourceId: D1, label: 'Estudiar' }]
    const again = [{ sourceId: D1, label: 'Estudiar más' }]
    const merged = mergeByKey(first, again, 'brujula')
    expect(merged.items).toHaveLength(1)
    expect(merged.items[0].label).toBe('Estudiar más')
    expect(merged.updated).toBe(1)
    expect(merged.added).toBe(0)
  })

  it('un identificador distinto se añade como registro nuevo', () => {
    const merged = mergeByKey([{ sourceId: D1 }], [{ sourceId: D2 }], 'brujula')
    expect(merged.items.map((i) => i.sourceId).sort()).toEqual([D1, D2].sort())
    expect(merged.added).toBe(1)
  })

})

// Comprobación de que el fixture usa las direcciones y acciones del modelo real.
describe('fixture', () => {
  it('tiene identificadores de acción con prefijo correcto', () => {
    expect(fixture().actions.map((a) => a.id)).toContain(A1)
  })
})

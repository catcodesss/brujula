// Fase 8: generador determinista de resumen. Datos ficticios.
import { describe, expect, it } from 'vitest'
import { emptySession, fakeId, makeAction, makeDirection, NOW } from '../test/fixtures'
import type { Session } from '../domain/types'
import {
  ALL_SUMMARY_FIELDS,
  buildSummaryItems,
  buildSummaryText,
  NO_EXTRA_DATA,
} from './summary'

/** Sesión ficticia con dos áreas. Se completan direcciones y acciones en cada prueba. */
function session(...directions: Parameters<typeof makeDirection>[2][]): Session {
  const s = emptySession()
  return {
    ...s,
    areas: [
      { id: fakeId(10), label: 'Vida cotidiana', custom: false },
      { id: fakeId(11), label: 'Trabajo y contribución', custom: false },
    ],
    directions: directions.map((overrides, i) =>
      makeDirection(fakeId(20 + i), i === 1 ? fakeId(11) : fakeId(10), {
        label: `Dirección ${i + 1}`,
        ...overrides,
      }),
    ),
  }
}

describe('plantilla del resumen', () => {
  it('sigue la plantilla completa cuando hay datos', () => {
    const s: Session = {
      ...session({
        label: 'Conversar con una vecina',
        personalDefinition: 'Hablar sin motivo práctico',
        situation: 'reuniones del edificio',
        currentBehavior: 'evito hablar',
        privateBarriers: 'anticipar que parecerá insistente',
        environmentalBarriers: 'reuniones cortas',
      }),
      actions: [makeAction(fakeId(30), fakeId(20), { behavior: 'Saludar a una vecina' })],
    }
    expect(buildSummaryText(s)).toBe(
      'En Vida cotidiana, la persona describe Conversar con una vecina como Hablar sin motivo práctico. ' +
        'En reuniones del edificio, refiere evito hablar. ' +
        'Identifica barreras privadas: anticipar que parecerá insistente y barreras del entorno: reuniones cortas. ' +
        'Como acción posible, plantea Saludar a una vecina.',
    )
  })

  it('omite la cláusula de definición si falta, sin inventar nada', () => {
    const s = session({ label: 'Aprender', currentBehavior: 'Leo solo en silencio' })
    expect(buildSummaryText(s)).toBe('En Vida cotidiana, la persona describe Aprender. Refiere Leo solo en silencio.')
  })

  it('usa "Refiere…" cuando falta la situación', () => {
    const s = session({ label: 'Aprender', personalDefinition: 'Comprender algo', currentBehavior: 'Leo' })
    expect(buildSummaryText(s)).toContain('Refiere Leo.')
    expect(buildSummaryText(s)).not.toContain('En ,')
  })

  it('indica explícitamente cuando no hay más datos que el nombre', () => {
    const s = session({ label: 'Explorar' })
    expect(buildSummaryText(s)).toBe(`En Vida cotidiana, la persona describe Explorar. ${NO_EXTRA_DATA}`)
  })

  it('no genera texto si no hay direcciones', () => {
    expect(buildSummaryText(session())).toBe('')
  })

  it('es determinista: el mismo dato da el mismo texto', () => {
    const s = session({ label: 'Practicar', personalDefinition: 'Volver a intentarlo' })
    expect(buildSummaryText(s)).toBe(buildSummaryText(s))
  })

  it('no incluye notas profesionales en ningún caso', () => {
    const s: Session = {
      ...session({ label: 'Conversar', personalDefinition: 'Hablar' }),
      clinicalNotes: [
        {
          id: fakeId(90),
          sessionId: fakeId(1),
          kind: 'hypothesis',
          body: 'TEXTO-CLINICO-SECRETO',
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
    }
    expect(buildSummaryText(s)).not.toContain('TEXTO-CLINICO-SECRETO')
  })

  it('trata el texto como texto plano: no interpreta marcado', () => {
    const s = session({ label: '<img src=x onerror=alert(1)>', personalDefinition: '<b>negrita</b>' })
    const text = buildSummaryText(s)
    expect(text).toContain('<img src=x onerror=alert(1)>')
    expect(text).toContain('<b>negrita</b>')
  })
})

describe('filtrado del resumen', () => {
  const s = session(
    { label: 'Conversar', personalDefinition: 'Hablar', privateBarriers: 'Vergüenza' },
    { label: 'Contribuir', personalDefinition: 'Aportar', privateBarriers: 'Cansancio' },
  )

  it('solo incluye las áreas seleccionadas', () => {
    const items = buildSummaryItems(s, { areaIds: [fakeId(11)] })
    expect(items.map((i) => i.areaLabel)).toEqual(['Trabajo y contribución'])
  })

  it('solo incluye las direcciones seleccionadas', () => {
    const items = buildSummaryItems(s, { directionIds: [fakeId(20)] })
    expect(items).toHaveLength(1)
    expect(items[0].text).toContain('Conversar')
  })

  it('omite campos desactivados: sin definición no aparece "como"', () => {
    const text = buildSummaryText(s, {
      fields: { ...ALL_SUMMARY_FIELDS, definition: false },
    })
    expect(text).not.toContain(' como ')
    expect(text).toContain('Identifica barreras privadas: Vergüenza')
  })

  it('omite barreras y acciones si se desactivan', () => {
    const withAction: Session = {
      ...s,
      actions: [makeAction(fakeId(30), fakeId(20), { behavior: 'Saludar' })],
    }
    const text = buildSummaryText(withAction, {
      fields: { definition: true, behavior: true, barriers: false, actions: false },
    })
    expect(text).not.toContain('Identifica')
    expect(text).not.toContain('Como acción posible')
  })
})

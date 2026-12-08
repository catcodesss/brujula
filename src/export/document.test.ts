// Fase 8/9: documento exportable. Solo entra lo seleccionado; alias, notas y prosa editada
// requieren elección explícita. Datos ficticios.
import { describe, expect, it } from 'vitest'
import { emptySession, fakeId, makeAction, makeDirection, NOW } from '../test/fixtures'
import type { Session } from '../domain/types'
import { buildExportDocument, defaultExportOptions, type ExportOptions } from './document'

const EXPORT_DATE = '2026-02-01T12:00:00.000Z'

function sample(): Session {
  const s = emptySession()
  return {
    ...s,
    alias: 'Alias ficticio',
    areas: [
      { id: fakeId(10), label: 'Vida cotidiana', custom: false },
      { id: fakeId(11), label: 'Aprendizaje', custom: false },
    ],
    directions: [
      makeDirection(fakeId(20), fakeId(10), {
        label: 'Conversar',
        personalDefinition: 'Hablar sin motivo práctico',
        originNotes: 'Nota de procedencia ficticia',
        examples: ['Saludar en el ascensor'],
        resources: 'Un amigo ficticio',
        currentBehavior: 'Evito hablar',
      }),
      makeDirection(fakeId(21), fakeId(11), { label: 'Leer', privateBarriers: 'Vergüenza ficticia' }),
    ],
    actions: [makeAction(fakeId(30), fakeId(20), { behavior: 'Saludar' })],
    summary: { generated: '', edited: 'Mi texto ficticio', isEdited: true, updatedAt: NOW },
    clinicalNotes: [
      {
        id: fakeId(40),
        sessionId: s.id,
        directionId: fakeId(20),
        kind: 'observation',
        body: 'Nota profesional ficticia',
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: fakeId(41),
        sessionId: s.id,
        kind: 'decision',
        body: 'Nota general ficticia',
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
  }
}

function build(session: Session, overrides: Partial<ExportOptions> = {}) {
  return buildExportDocument(session, { ...defaultExportOptions(session), ...overrides }, EXPORT_DATE)
}

describe('opciones por defecto', () => {
  it('alias, notas de procedencia, prosa editada y notas profesionales quedan desactivados', () => {
    const doc = build(sample())
    expect(doc.alias).toBeNull()
    expect(doc.clinicalNotes).toBeNull()
    expect(doc.editedText).toBeNull()
    const conversar = doc.areas[0].directions[0]
    expect(conversar.originNotes).toBeNull()
  })

  it('no incluye ejemplos ni recursos si no se seleccionan', () => {
    const doc = build(sample())
    const labels = doc.areas[0].directions[0].fields.map((f) => f.field)
    expect(labels).not.toContain('examples')
    expect(labels).not.toContain('resources')
    expect(labels).toContain('definition')
  })
})

describe('selección explícita', () => {
  it('solo incluye las áreas elegidas', () => {
    const doc = build(sample(), { areaIds: [fakeId(11)] })
    expect(doc.areas.map((a) => a.label)).toEqual(['Aprendizaje'])
  })

  it('solo incluye los campos elegidos', () => {
    const doc = build(sample(), { fields: ['currentBehavior'] })
    const fields = doc.areas[0].directions[0].fields
    expect(fields.map((f) => f.field)).toEqual(['currentBehavior'])
    expect(JSON.stringify(doc)).not.toContain('Hablar sin motivo práctico')
  })

  it('sin áreas seleccionadas avisa y no incluye direcciones', () => {
    const doc = build(sample(), { areaIds: [] })
    expect(doc.areas).toEqual([])
    expect(doc.warnings.join(' ')).toMatch(/No hay áreas seleccionadas/)
  })

  it('incluye alias y notas de procedencia solo cuando se eligen', () => {
    const doc = build(sample(), { includeAlias: true, includeOriginNotes: true })
    expect(doc.alias).toBe('Alias ficticio')
    expect(doc.areas[0].directions[0].originNotes).toBe('Nota de procedencia ficticia')
  })

  it('incluye ejemplos y recursos cuando se seleccionan', () => {
    const doc = build(sample(), { fields: ['examples', 'resources'] })
    const values = doc.areas[0].directions[0].fields.flatMap((f) => f.values)
    expect(values).toEqual(['Saludar en el ascensor', 'Un amigo ficticio'])
  })
})

describe('prosa editada', () => {
  it('no se incluye sin revisión, y el documento avisa', () => {
    const doc = build(sample(), { includeEditedText: true, editedTextReviewed: false })
    expect(doc.editedText).toBeNull()
    expect(doc.warnings.join(' ')).toMatch(/no has confirmado que lo revisaste/)
  })

  it('se incluye solo con inclusión y revisión explícitas', () => {
    const doc = build(sample(), { includeEditedText: true, editedTextReviewed: true })
    expect(doc.editedText).toBe('Mi texto ficticio')
  })
})

describe('resumen filtrado', () => {
  it('se regenera con la selección y no contiene la prosa editada', () => {
    const doc = build(sample(), { areaIds: [fakeId(10)], fields: ['definition'] })
    expect(doc.summaryText).toContain('Conversar')
    expect(doc.summaryText).not.toContain('Leer')
    expect(doc.summaryText).not.toContain('Mi texto ficticio')
  })

  it('no se incluye si se desactiva', () => {
    const doc = build(sample(), { includeSummary: false })
    expect(doc.summaryText).toBeNull()
  })
})

describe('notas profesionales', () => {
  it('se incluyen solo si se eligen, con su fuente visible', () => {
    const doc = build(sample(), { includeClinicalNotes: true })
    expect(doc.clinicalNotes?.map((n) => n.body)).toEqual(['Nota profesional ficticia', 'Nota general ficticia'])
  })

  it('una nota vinculada a una dirección de un área no elegida se omite', () => {
    const doc = build(sample(), { areaIds: [fakeId(11)], includeClinicalNotes: true })
    expect(doc.clinicalNotes?.map((n) => n.body)).toEqual(['Nota general ficticia'])
  })
})

describe('texto largo (caso 13)', () => {
  it('un texto de 3000 caracteres aparece completo en el documento, sin cortes ni "…"', () => {
    const long = Array.from({ length: 300 }, (_, i) => `Frase ficticia ${i + 1}.`).join(' ')
    const s = sample()
    const session = {
      ...s,
      directions: [
        makeDirection(fakeId(20), fakeId(10), { label: 'Conversar', personalDefinition: long }),
      ],
      actions: [],
      clinicalNotes: [],
    }
    const doc = build(session, { areaIds: [fakeId(10)], fields: ['definition'] })
    const serialized = JSON.stringify(doc)
    expect(serialized).toContain(long)
    expect(serialized).not.toContain('…')
  })
})

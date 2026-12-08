// Fase 8: respaldo JSON. Versión, estructura, límite de tamaño y conflictos. Datos ficticios.
import { describe, expect, it } from 'vitest'
import { emptySession, fakeId, makeAction, makeDirection, NOW } from '../test/fixtures'
import type { Session } from '../domain/types'
import {
  BACKUP_MAX_BYTES,
  buildBackup,
  parseBackup,
  readBackupFile,
  serializeBackup,
} from './backup'

const EXPORT_DATE = '2026-02-01T12:00:00.000Z'

function sample(): Session {
  const s = emptySession()
  return {
    ...s,
    alias: 'Ejemplo ficticio',
    areas: [{ id: fakeId(10), label: 'Vida cotidiana', custom: false }],
    directions: [makeDirection(fakeId(20), fakeId(10), { label: 'Conversar', personalDefinition: 'Hablar' })],
    actions: [makeAction(fakeId(30), fakeId(20), { behavior: 'Saludar' })],
    clinicalNotes: [
      {
        id: fakeId(40),
        sessionId: s.id,
        kind: 'observation',
        body: 'Nota profesional ficticia',
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
  }
}

function text(obj: unknown): string {
  return JSON.stringify(obj)
}

describe('construir y leer respaldo', () => {
  it('ida y vuelta: la sesión importada es igual a la exportada', () => {
    const s = sample()
    const backup = buildBackup(s, { exportDate: EXPORT_DATE, includeRevisions: false, includeClinicalNotes: true })
    const parsed = parseBackup(serializeBackup(backup))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.backup.version).toBe(1)
      expect(parsed.backup.source).toBe('brujula')
      expect(parsed.backup.exportDate).toBe(EXPORT_DATE)
      expect(parsed.backup.session).toEqual(s)
    }
  })

  it('por defecto (sin notas) el respaldo no contiene notas profesionales', () => {
    const backup = buildBackup(sample(), { exportDate: EXPORT_DATE, includeRevisions: false, includeClinicalNotes: false })
    expect(backup.session.clinicalNotes).toEqual([])
    expect(serializeBackup(backup)).not.toContain('Nota profesional ficticia')
  })

  it('incluye revisiones solo si se eligen', () => {
    const s = sample()
    const without = buildBackup(s, {
      exportDate: EXPORT_DATE,
      includeRevisions: false,
      revisions: [s],
      includeClinicalNotes: true,
    })
    expect(without.revisions).toBeUndefined()

    const withRevs = buildBackup(s, {
      exportDate: EXPORT_DATE,
      includeRevisions: true,
      revisions: [s],
      includeClinicalNotes: true,
    })
    const parsed = parseBackup(serializeBackup(withRevs))
    expect(parsed.ok && parsed.backup.revisions?.length).toBe(1)
  })
})

describe('validación antes de importar', () => {
  it('rechaza una versión desconocida', () => {
    const data = { ...buildBackup(sample(), { exportDate: EXPORT_DATE, includeRevisions: false, includeClinicalNotes: true }), version: 2 }
    const result = parseBackup(text(data))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/Versión de respaldo no compatible/)
  })

  it('rechaza un archivo que no es de Brújula', () => {
    const result = parseBackup(text({ version: 1, source: 'otra-app', exportDate: EXPORT_DATE, session: sample() }))
    expect(result.ok).toBe(false)
  })

  it('rechaza JSON no válido y objetos que no son respaldos', () => {
    expect(parseBackup('{no es json').ok).toBe(false)
    expect(parseBackup('[1,2,3]').ok).toBe(false)
  })

  it('rechaza referencias internas inválidas y explica las incidencias', () => {
    const s = sample()
    const broken = {
      ...s,
      directions: [{ ...s.directions[0], areaId: fakeId(99) }],
    }
    const result = parseBackup(text({ version: 1, source: 'brujula', exportDate: EXPORT_DATE, session: broken }))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues?.join(' ')).toMatch(/área inexistente/)
  })

  it('rechaza una revisión que pertenece a otra sesión', () => {
    const s = sample()
    const other = { ...s, id: fakeId(77), clinicalNotes: [] }
    const result = parseBackup(
      text({ version: 1, source: 'brujula', exportDate: EXPORT_DATE, session: s, revisions: [other] }),
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/otra sesión/)
  })

  it('rechaza una tarjeta de selección desconocida cuando se indica la biblioteca', () => {
    const s = { ...sample(), selections: [{ cardId: 'tarjeta-inexistente', areaIds: [fakeId(10)], status: 'kept' as const, groupId: null }] }
    const result = parseBackup(
      text({ version: 1, source: 'brujula', exportDate: EXPORT_DATE, session: s }),
      { libraryCardIds: new Set(['escuchar']) },
    )
    expect(result.ok).toBe(false)
  })

  it('rechaza un texto mayor de 2 MB sin intentar leerlo', () => {
    const huge = 'x'.repeat(BACKUP_MAX_BYTES + 1)
    const result = parseBackup(huge)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/2 MB/)
  })

  it('readBackupFile rechaza un archivo local mayor de 2 MB por tamaño', async () => {
    const file = new File(['x'.repeat(BACKUP_MAX_BYTES + 1)], 'grande.json', { type: 'application/json' })
    const result = await readBackupFile(file)
    expect(result.ok).toBe(false)
  })

  it('readBackupFile lee un archivo pequeño válido', async () => {
    const backup = buildBackup(sample(), { exportDate: EXPORT_DATE, includeRevisions: false, includeClinicalNotes: true })
    const file = new File([serializeBackup(backup)], 'respaldo.json', { type: 'application/json' })
    const result = await readBackupFile(file)
    expect(result.ok).toBe(true)
  })

  it('el texto de la sesión se conserva como texto, sin interpretarlo', () => {
    const s = { ...sample(), alias: '<script>alert(1)</script>' }
    const backup = buildBackup(s, { exportDate: EXPORT_DATE, includeRevisions: false, includeClinicalNotes: true })
    const parsed = parseBackup(serializeBackup(backup))
    expect(parsed.ok && parsed.backup.session.alias).toBe('<script>alert(1)</script>')
  })
})

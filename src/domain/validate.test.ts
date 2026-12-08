import { describe, expect, it } from 'vitest'
import { emptySession, fakeId, NOW } from '../test/fixtures'
import { newId, isUuid } from './ids'
import { isIsoUtc, isValidTimeZone, detectTimeZone } from './time'
import { validateSession } from './validate'

describe('ids', () => {
  it('genera UUID v4 válidos y únicos', () => {
    const a = newId()
    const b = newId()
    expect(isUuid(a)).toBe(true)
    expect(a).not.toBe(b)
  })

  it('rechaza cadenas que no son UUID', () => {
    expect(isUuid('abc')).toBe(false)
    expect(isUuid(42)).toBe(false)
  })
})

describe('fechas y zonas', () => {
  it('acepta solo ISO UTC con el formato de toISOString', () => {
    expect(isIsoUtc(NOW)).toBe(true)
    expect(isIsoUtc('2026-01-10')).toBe(false)
    expect(isIsoUtc('2026-01-10T10:00:00+02:00')).toBe(false)
  })

  it('valida zonas IANA y cae a UTC en lo desconocido', () => {
    expect(isValidTimeZone('America/Lima')).toBe(true)
    expect(isValidTimeZone('Mars/Olympus')).toBe(false)
    expect(isValidTimeZone('')).toBe(false)
    expect(isValidTimeZone(detectTimeZone())).toBe(true)
  })
})

describe('validateSession', () => {
  it('acepta una sesión vacía recién creada', () => {
    expect(validateSession(emptySession()).ok).toBe(true)
  })

  it('rechaza la entrada que no es objeto', () => {
    expect(validateSession(null).ok).toBe(false)
    expect(validateSession([]).ok).toBe(false)
  })

  it('rechaza versiones de esquema desconocidas', () => {
    const result = validateSession({ ...emptySession(), schemaVersion: 2 })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues.join(' ')).toContain('schemaVersion')
  })

  it('rechaza una dirección que apunta a un área inexistente', () => {
    const s = emptySession()
    const result = validateSession({
      ...s,
      directions: [
        {
          id: fakeId(5),
          areaId: fakeId(99),
          label: 'X',
          personalDefinition: '',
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
        },
      ],
    })
    expect(result.ok).toBe(false)
  })

  it('rechaza tarjetas desconocidas cuando se indica la biblioteca', () => {
    const s = emptySession()
    const withSelection = {
      ...s,
      selections: [{ cardId: 'inventada', areaIds: [], status: 'kept', groupId: null }],
    }
    const library = new Set(['escuchar', 'crear'])
    expect(validateSession(withSelection, { libraryCardIds: library }).ok).toBe(false)
    expect(validateSession(withSelection).ok).toBe(true)
  })

  it('no trunca: rechaza textos de más de 2000 caracteres', () => {
    const s = emptySession()
    const result = validateSession({
      ...s,
      summary: { ...s.summary, generated: 'a'.repeat(2001) },
    })
    expect(result.ok).toBe(false)
  })
})

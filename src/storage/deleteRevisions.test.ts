// Fase 9: borrar solo el historial de revisiones de una sesión. Datos ficticios.
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, describe, expect, it } from 'vitest'
import { emptySession, fakeId, LATER } from '../test/fixtures'
import { openRepository, type SessionRepository } from './repository'

let repo: SessionRepository | null = null

afterEach(() => {
  repo?.close()
  repo = null
})

describe('borrar revisiones de una sesión', () => {
  it('elimina solo las revisiones de esa sesión y conserva la sesión', async () => {
    repo = await openRepository(new IDBFactory())
    await repo.setConsent('save-on-device')

    const a = { ...emptySession(), revision: 1 }
    const b = { ...emptySession(), id: fakeId(2), revision: 1, updatedAt: LATER }
    await repo.save(a, null)
    await repo.addRevision(a)
    await repo.save(b, null)
    await repo.addRevision(b)

    await repo.deleteRevisions(a.id)

    expect(await repo.listRevisions(a.id)).toEqual([])
    expect(await repo.listRevisions(b.id)).toHaveLength(1)
    expect(await repo.get(a.id)).toBeDefined()
  })
})

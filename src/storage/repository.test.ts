import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeAction, makeDirection, fakeId, emptySession, LATER } from '../test/fixtures'
import { reduceSession } from '../domain/reducer'
import type { Session } from '../domain/types'
import { openRepository, type SessionRepository } from './repository'
import { StorageError } from './errors'

// Un mismo IDBFactory simula el mismo navegador entre "recargas"; uno nuevo es un navegador limpio.
let factory: IDBFactory
let openRepos: SessionRepository[] = []

async function open(f: IDBFactory = factory): Promise<SessionRepository> {
  const repo = await openRepository(f)
  openRepos.push(repo)
  return repo
}

function withArea(session: Session, label = 'Vínculos', id = fakeId(10)): Session {
  const result = reduceSession(
    session,
    { type: 'area/add', area: { id, label, custom: false } },
    LATER,
  )
  if (!result.ok) throw new Error(result.error.message)
  return result.session
}

async function expectStorageError(promise: Promise<unknown>, kind: string) {
  await expect(promise).rejects.toBeInstanceOf(StorageError)
  await expect(promise).rejects.toMatchObject({ kind })
}

afterEach(() => {
  for (const repo of openRepos) repo.close()
  openRepos = []
  vi.restoreAllMocks()
})

describe('consentimiento', () => {
  it('sin decisión explícita el predeterminado es usar sin guardar', async () => {
    factory = new IDBFactory()
    const repo = await open()
    expect(await repo.getConsent()).toBe('session-only')
  })

  it('no escribe sesiones sin consentimiento', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await expectStorageError(repo.save(emptySession(), null), 'no_consent')
    expect(await repo.list()).toEqual([])
  })

  it('tampoco guarda revisiones sin consentimiento', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await expectStorageError(repo.addRevision(emptySession()), 'no_consent')
    expect(await repo.listRevisions(emptySession().id)).toEqual([])
  })

  it('al revocar consentimiento, las escrituras se rechazan pero los datos existentes siguen hasta purgar', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')
    await repo.save(emptySession(), null)
    await repo.setConsent('session-only')
    expect(await repo.getConsent()).toBe('session-only')
    await expectStorageError(repo.save(withArea(emptySession()), 0), 'no_consent')
    expect(await repo.list()).toHaveLength(1)
  })
})

describe('guardar y recargar', () => {
  it('guarda con consentimiento y recupera la sesión tras recargar', async () => {
    factory = new IDBFactory()
    const first = await open()
    await first.setConsent('save-on-device')

    const session = withArea(emptySession())
    await first.save(session, null)
    first.close()

    const reloaded = await open()
    const restored = await reloaded.get(session.id)
    expect(restored).toEqual(session)
    expect(await reloaded.getConsent()).toBe('save-on-device')
  })

  it('lista sesiones ordenadas por fecha de actualización descendente', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')

    const older = { ...emptySession(), id: fakeId(1), updatedAt: '2026-01-01T00:00:00.000Z' }
    const newer = { ...emptySession(), id: fakeId(2), updatedAt: '2026-02-01T00:00:00.000Z' }
    await repo.save(older, null)
    await repo.save(newer, null)

    const list = await repo.list()
    expect(list.map((item) => item.id)).toEqual([fakeId(2), fakeId(1)])
  })

  it('rechaza guardar datos que no cumplen el modelo', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')
    const broken = { ...emptySession(), schemaVersion: 9 } as unknown as Session
    await expectStorageError(repo.save(broken, null), 'invalid')
  })
})

describe('conflictos entre pestañas', () => {
  it('no sobrescribe cambios de otra pestaña', async () => {
    factory = new IDBFactory()
    const tabA = await open()
    await tabA.setConsent('save-on-device')

    const base = emptySession()
    await tabA.save(base, null)

    // Dos pestañas cargan la revisión 0.
    const tabB = await open()
    const loadedInA = await tabA.get(base.id)
    const loadedInB = await tabB.get(base.id)
    if (!loadedInA || !loadedInB) throw new Error('la sesión debía existir')

    const editedInA = withArea(loadedInA)
    await tabA.save(editedInA, 0)

    const editedInB = withArea(loadedInB, 'Trabajo', fakeId(11))
    await expectStorageError(tabB.save(editedInB, 0), 'conflict')

    const stored = await tabA.get(base.id)
    expect(stored?.areas.map((a) => a.label)).toEqual(['Vínculos'])
    expect(stored?.revision).toBe(1)
  })
})

describe('borrado y purga', () => {
  it('borrar una sesión elimina también sus revisiones, pero no las de otras', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')

    const a = { ...emptySession(), id: fakeId(1) }
    const b = { ...emptySession(), id: fakeId(2) }
    await repo.save(a, null)
    await repo.save(b, null)
    await repo.addRevision(a)
    await repo.addRevision(b)

    await repo.delete(a.id)
    expect(await repo.get(a.id)).toBeUndefined()
    expect(await repo.listRevisions(a.id)).toEqual([])
    expect(await repo.listRevisions(b.id)).toHaveLength(1)
  })

  it('borrar siempre está permitido, incluso sin consentimiento', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')
    await repo.save(emptySession(), null)
    await repo.setConsent('session-only')
    await expect(repo.delete(emptySession().id)).resolves.toBeUndefined()
    expect(await repo.list()).toEqual([])
  })

  it('purga elimina sesiones, revisiones y consentimiento, y verifica que no queda nada', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')
    const session = withArea(emptySession())
    await repo.save(session, null)
    await repo.addRevision(session)

    await repo.purge()

    expect(await repo.list()).toEqual([])
    expect(await repo.listRevisions(session.id)).toEqual([])
    expect(await repo.getConsent()).toBe('session-only')
  })
})

describe('fallos de almacenamiento', () => {
  it('sin IndexedDB falla con "unavailable"', async () => {
    await expect(openRepository(undefined)).rejects.toMatchObject({ kind: 'unavailable' })
  })

  it('cuota agotada durante el guardado se muestra como "quota" y no deja datos a medio escribir', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')

    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Cuota agotada', 'QuotaExceededError')
    })

    const session = withArea(emptySession())
    await expectStorageError(repo.save(session, null), 'quota')
    vi.restoreAllMocks()

    expect(await repo.get(session.id)).toBeUndefined()
  })

  it('la sesión en memoria no se pierde: el repositorio solo rechaza, no modifica el objeto', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')
    const session = withArea(emptySession())
    const snapshot = structuredClone(session)

    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Cuota agotada', 'QuotaExceededError')
    })
    await expect(repo.save(session, null)).rejects.toBeInstanceOf(StorageError)
    expect(session).toEqual(snapshot)
  })
})

describe('revisiones', () => {
  it('guarda y lista revisiones de una sesión con consentimiento', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')
    const session = withArea(emptySession())
    const record = await repo.addRevision(session)
    expect(record.sessionId).toBe(session.id)
    expect(record.snapshot).toEqual(session)
    expect(await repo.listRevisions(session.id)).toHaveLength(1)
  })
})

describe('datos de dirección y acciones persisten', () => {
  it('una dirección con acción sobrevive a recarga', async () => {
    factory = new IDBFactory()
    const repo = await open()
    await repo.setConsent('save-on-device')
    let session = withArea(emptySession())
    const direction = makeDirection(fakeId(20), fakeId(10), { personalDefinition: 'Ejemplo ficticio' })
    const withDirection = reduceSession(session, { type: 'direction/add', direction }, LATER)
    if (!withDirection.ok) throw new Error(withDirection.error.message)
    session = withDirection.session
    const withAction = reduceSession(
      session,
      { type: 'action/add', action: makeAction(fakeId(30), fakeId(20)) },
      LATER,
    )
    if (!withAction.ok) throw new Error(withAction.error.message)
    await repo.save(withAction.session, null)

    const reloaded = await open()
    const restored = await reloaded.get(session.id)
    expect(restored?.directions[0].personalDefinition).toBe('Ejemplo ficticio')
    expect(restored?.actions).toHaveLength(1)
  })
})

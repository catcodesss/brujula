// Repositorio IndexedDB (Fase 3).
// - Escrituras solo con consentimiento "save-on-device", comprobado dentro de la misma transacción.
// - Control de conflictos: save() exige la revisión que la pestaña cargó; si otra pestaña
//   cambió la sesión, falla con "conflict" y no sobrescribe.
// - Borrar y purgar siempre están permitidos (privacidad gratuita).
// - IndexedDB no cifra: el consentimiento describe ese riesgo en la interfaz.
import { newId } from '../domain/ids'
import { nowIso } from '../domain/time'
import type { Session, SessionMode, SessionStatus } from '../domain/types'
import { validateSession } from '../domain/validate'
import {
  CONSENT_KEY,
  effectiveChoice,
  makeConsent,
  parseConsent,
  type ConsentChoice,
} from './consent'
import { mapStorageError, StorageError } from './errors'
import {
  DB_NAME,
  DB_VERSION,
  INDEX_SESSION_ID,
  INDEX_UPDATED_AT,
  STORE_REVISIONS,
  STORE_SESSIONS,
  STORE_SETTINGS,
  upgradeDatabase,
} from './schema'

export interface SessionListItem {
  id: string
  alias: string
  mode: SessionMode
  status: SessionStatus
  revision: number
  updatedAt: string
}

export interface RevisionRecord {
  id: string
  sessionId: string
  revision: number
  savedAt: string
  snapshot: Session
}

export interface SessionRepository {
  getConsent(): Promise<ConsentChoice>
  setConsent(choice: ConsentChoice): Promise<void>
  list(): Promise<SessionListItem[]>
  get(id: string): Promise<Session | undefined>
  /** `expectedRevision` es la revisión que la pestaña cargó; `null` solo para una sesión nueva. */
  save(session: Session, expectedRevision: number | null): Promise<void>
  delete(id: string): Promise<void>
  addRevision(session: Session): Promise<RevisionRecord>
  listRevisions(sessionId: string): Promise<RevisionRecord[]>
  /** Borra solo las revisiones de una sesión; la sesión se conserva. */
  deleteRevisions(sessionId: string): Promise<void>
  /** Borra sesiones, revisiones y consentimiento, y verifica que no queda nada. */
  purge(): Promise<void>
  close(): void
}

const NO_CONSENT_MESSAGE =
  'Para guardar en este navegador necesitas elegir "Guardar en este navegador". Por ahora la sesión solo existe en pantalla.'

type Tx = IDBTransaction

/**
 * Ejecuta una transacción. `done` fija el resultado; `fail` aborta todo.
 * La promesa se resuelve solo cuando la transacción confirma, así que un fallo tardío
 * (por ejemplo, cuota) también llega al llamador.
 */
function runTransaction<T>(
  db: IDBDatabase,
  names: string[],
  mode: IDBTransactionMode,
  body: (tx: Tx, done: (value: T) => void, fail: (error: StorageError) => void) => void,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let value: T | undefined
    let failure: StorageError | undefined
    let tx: Tx
    try {
      tx = db.transaction(names, mode)
    } catch (error) {
      reject(mapStorageError(error))
      return
    }
    tx.oncomplete = () => {
      if (failure) reject(failure)
      else resolve(value as T)
    }
    tx.onabort = () => reject(failure ?? mapStorageError(tx.error))

    const fail = (error: StorageError) => {
      failure = error
      try {
        tx.abort()
      } catch {
        // La transacción ya terminó; el rechazo llega por onabort o oncomplete.
      }
    }
    try {
      body(tx, (v) => {
        value = v
      }, fail)
    } catch (error) {
      fail(mapStorageError(error))
    }
  })
}

/** Exige consentimiento dentro de la misma transacción; si falta, falla. */
function withConsent(tx: Tx, fail: (e: StorageError) => void, next: () => void): void {
  const req = tx.objectStore(STORE_SETTINGS).get(CONSENT_KEY)
  req.onsuccess = () => {
    if (effectiveChoice(parseConsent(req.result)) !== 'save-on-device') {
      fail(new StorageError('no_consent', NO_CONSENT_MESSAGE))
      return
    }
    next()
  }
}

function openDatabase(factory: IDBFactory | undefined): Promise<IDBDatabase> {
  return new Promise<IDBDatabase>((resolve, reject) => {
    if (!factory) {
      reject(new StorageError('unavailable', 'Este navegador no ofrece almacenamiento local.'))
      return
    }
    let request: IDBOpenDBRequest
    try {
      request = factory.open(DB_NAME, DB_VERSION)
    } catch (error) {
      reject(mapStorageError(error))
      return
    }
    request.onupgradeneeded = (event) => upgradeDatabase(request.result, event.oldVersion)
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      resolve(db)
    }
    request.onerror = () => reject(mapStorageError(request.error))
    request.onblocked = () =>
      reject(new StorageError('blocked', 'La base local está abierta en otra pestaña. Ciérrala e inténtalo de nuevo.'))
  })
}

function createRepository(db: IDBDatabase): SessionRepository {
  return {
    getConsent() {
      return runTransaction<ConsentChoice>(db, [STORE_SETTINGS], 'readonly', (tx, done) => {
        const req = tx.objectStore(STORE_SETTINGS).get(CONSENT_KEY)
        req.onsuccess = () => done(effectiveChoice(parseConsent(req.result)))
      })
    },

    setConsent(choice) {
      return runTransaction<void>(db, [STORE_SETTINGS], 'readwrite', (tx, done) => {
        tx.objectStore(STORE_SETTINGS).put(makeConsent(choice, nowIso()))
        done(undefined)
      })
    },

    list() {
      return runTransaction<SessionListItem[]>(db, [STORE_SESSIONS], 'readonly', (tx, done) => {
        const items: SessionListItem[] = []
        const req = tx.objectStore(STORE_SESSIONS).index(INDEX_UPDATED_AT).openCursor(null, 'prev')
        req.onsuccess = () => {
          const cursor = req.result
          if (!cursor) {
            done(items)
            return
          }
          const s = cursor.value as Session
          items.push({
            id: s.id,
            alias: s.alias ?? '',
            mode: s.mode,
            status: s.status,
            revision: s.revision,
            updatedAt: s.updatedAt,
          })
          cursor.continue()
        }
      })
    },

    get(id) {
      return runTransaction<Session | undefined>(db, [STORE_SESSIONS], 'readonly', (tx, done, fail) => {
        const req = tx.objectStore(STORE_SESSIONS).get(id)
        req.onsuccess = () => {
          if (req.result === undefined) {
            done(undefined)
            return
          }
          const checked = validateSession(req.result)
          if (!checked.ok) {
            fail(new StorageError('invalid', 'La sesión guardada no cumple el modelo de datos.'))
            return
          }
          done(checked.session)
        }
      })
    },

    async save(session, expectedRevision) {
      const checked = validateSession(session)
      if (!checked.ok) {
        throw new StorageError('invalid', `La sesión no es válida: ${checked.issues.join('; ')}`)
      }
      return runTransaction<void>(db, [STORE_SESSIONS, STORE_SETTINGS], 'readwrite', (tx, done, fail) => {
        withConsent(tx, fail, () => {
          const store = tx.objectStore(STORE_SESSIONS)
          const getReq = store.get(session.id)
          getReq.onsuccess = () => {
            const stored = getReq.result as Session | undefined
            const matches =
              expectedRevision === null
                ? stored === undefined
                : stored !== undefined && stored.revision === expectedRevision
            if (!matches) {
              fail(
                new StorageError(
                  'conflict',
                  'La sesión cambió en otra pestaña. No se guardó para no sobrescribir esos cambios.',
                ),
              )
              return
            }
            try {
              store.put(session)
            } catch (error) {
              fail(mapStorageError(error))
              return
            }
            done(undefined)
          }
        })
      })
    },

    delete(id) {
      return runTransaction<void>(db, [STORE_SESSIONS, STORE_REVISIONS], 'readwrite', (tx, done) => {
        tx.objectStore(STORE_SESSIONS).delete(id)
        const cursorReq = tx.objectStore(STORE_REVISIONS).openCursor()
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result
          if (!cursor) {
            done(undefined)
            return
          }
          if ((cursor.value as RevisionRecord).sessionId === id) cursor.delete()
          cursor.continue()
        }
      })
    },

    async addRevision(session) {
      const checked = validateSession(session)
      if (!checked.ok) {
        throw new StorageError('invalid', `La sesión no es válida: ${checked.issues.join('; ')}`)
      }
      const record: RevisionRecord = {
        id: newId(),
        sessionId: session.id,
        revision: session.revision,
        savedAt: nowIso(),
        snapshot: session,
      }
      return runTransaction<RevisionRecord>(db, [STORE_SETTINGS, STORE_REVISIONS], 'readwrite', (tx, done, fail) => {
        withConsent(tx, fail, () => {
          try {
            tx.objectStore(STORE_REVISIONS).put(record)
          } catch (error) {
            fail(mapStorageError(error))
            return
          }
          done(record)
        })
      })
    },

    listRevisions(sessionId) {
      return runTransaction<RevisionRecord[]>(db, [STORE_REVISIONS], 'readonly', (tx, done) => {
        const found: RevisionRecord[] = []
        const req = tx.objectStore(STORE_REVISIONS).index(INDEX_SESSION_ID).openCursor(sessionId)
        req.onsuccess = () => {
          const cursor = req.result
          if (!cursor) {
            done(found.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1)))
            return
          }
          found.push(cursor.value as RevisionRecord)
          cursor.continue()
        }
      })
    },

    deleteRevisions(sessionId) {
      return runTransaction<void>(db, [STORE_REVISIONS], 'readwrite', (tx, done) => {
        const cursorReq = tx.objectStore(STORE_REVISIONS).index(INDEX_SESSION_ID).openCursor(sessionId)
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result
          if (!cursor) {
            done(undefined)
            return
          }
          cursor.delete()
          cursor.continue()
        }
      })
    },

    async purge() {
      await runTransaction<void>(
        db,
        [STORE_SESSIONS, STORE_REVISIONS, STORE_SETTINGS],
        'readwrite',
        (tx, done) => {
          tx.objectStore(STORE_SESSIONS).clear()
          tx.objectStore(STORE_REVISIONS).clear()
          tx.objectStore(STORE_SETTINGS).clear()
          done(undefined)
        },
      )
      // Verificación posterior: nada debe quedar.
      const remaining = await runTransaction<number>(
        db,
        [STORE_SESSIONS, STORE_REVISIONS, STORE_SETTINGS],
        'readonly',
        (tx, done) => {
          const counts = [STORE_SESSIONS, STORE_REVISIONS, STORE_SETTINGS].map(
            (name) => tx.objectStore(name).count(),
          )
          let finished = 0
          let total = 0
          counts.forEach((req) => {
            req.onsuccess = () => {
              total += req.result
              finished += 1
              if (finished === counts.length) done(total)
            }
          })
        },
      )
      if (remaining !== 0) {
        throw new StorageError('unknown', 'La purga no se pudo verificar. Vuelve a intentarlo.')
      }
    },

    close() {
      db.close()
    },
  }
}

/**
 * Abre el repositorio. `factory` es normalmente `indexedDB`; en pruebas se inyecta uno aislado.
 * Sin factoría (navegador sin IndexedDB) falla con kind "unavailable".
 */
export async function openRepository(factory: IDBFactory | undefined): Promise<SessionRepository> {
  const db = await openDatabase(factory)
  return createRepository(db)
}

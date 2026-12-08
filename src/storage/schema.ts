// Esquema de IndexedDB. Versión 1: stores sessions, revisions y settings.
// La migración vive aquí: cada versión añade sus pasos en orden.
export const DB_NAME = 'brujula'
export const DB_VERSION = 1

export const STORE_SESSIONS = 'sessions'
export const STORE_REVISIONS = 'revisions'
export const STORE_SETTINGS = 'settings'

export const INDEX_UPDATED_AT = 'updatedAt'
export const INDEX_SESSION_ID = 'sessionId'

export function upgradeDatabase(db: IDBDatabase, oldVersion: number): void {
  if (oldVersion < 1) {
    const sessions = db.createObjectStore(STORE_SESSIONS, { keyPath: 'id' })
    sessions.createIndex(INDEX_UPDATED_AT, 'updatedAt')

    const revisions = db.createObjectStore(STORE_REVISIONS, { keyPath: 'id' })
    revisions.createIndex(INDEX_SESSION_ID, 'sessionId')

    db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' })
  }
}

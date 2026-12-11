// Estado de la sesión en memoria y puente con el almacenamiento (Fases 2–3).
// - La sesión vive en React; no se escribe nada en el navegador sin consentimiento.
// - Guardar es una acción deliberada; no hay guardado automático.
// - Cada escritura usa la revisión que esta pestaña cargó: si otra pestaña cambió
//   la sesión, el guardado falla con conflicto y no sobrescribe.
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { LIBRARY_CARD_IDS } from '../content/cards'
import { duplicateSession } from '../domain/duplicate'
import { newId } from '../domain/ids'
import { reduceSession, type DomainError, type SessionCommand } from '../domain/reducer'
import { createSession } from '../domain/session'
import { nowIso } from '../domain/time'
import type { Session, SessionMode } from '../domain/types'
import { StorageError } from '../storage/errors'
import { SessionContext, type SessionContextValue } from './sessionContextObject'
import { type ConsentChoice } from '../storage/consent'
import { openRepository, type SessionRepository } from '../storage/repository'


interface SessionProviderProps {
  children: ReactNode
  /** Fábrica IndexedDB. Por defecto, la del navegador. Se inyecta en pruebas. */
  storageFactory?: IDBFactory
}

function defaultFactory(): IDBFactory | undefined {
  return typeof indexedDB === 'undefined' ? undefined : indexedDB
}

function hasContent(s: Session): boolean {
  return (
    s.areas.length > 0 ||
    s.customCards.length > 0 ||
    s.selections.length > 0 ||
    s.directions.length > 0 ||
    s.actions.length > 0 ||
    s.ratings.length > 0
  )
}

function toMessage(error: unknown): string {
  if (error instanceof StorageError) return error.message
  if (error instanceof Error) return error.message
  return 'No se pudo completar la operación de almacenamiento.'
}

export function SessionProvider({ children, storageFactory }: SessionProviderProps) {
  const [session, setSession] = useState<Session>(() =>
    createSession({ now: nowIso() }),
  )
  const [consent, setConsentState] = useState<ConsentChoice>('session-only')
  const [savedRevision, setSavedRevision] = useState<number | null>(null)
  const [storageError, setStorageError] = useState<string | null>(null)
  const [repositoryReady, setRepositoryReady] = useState(false)
  // Ejemplo ficticio en memoria (Fase 9). Nunca se guarda ni aparece en el historial.
  const [isDemo, setIsDemo] = useState(false)

  const factory = storageFactory ?? defaultFactory()
  const repoPromise = useRef<Promise<SessionRepository | null> | null>(null)

  // Repositorio perezoso: solo se abre al consultar el consentimiento o al guardar.
  const getRepository = useCallback((): Promise<SessionRepository | null> => {
    if (!repoPromise.current) {
      repoPromise.current = openRepository(factory).then(
        (repo) => {
          setRepositoryReady(true)
          return repo
        },
        (error: unknown) => {
          setStorageError(toMessage(error))
          return null
        },
      )
    }
    return repoPromise.current
  }, [factory])

  // Lee el consentimiento guardado al montar. Sin consentimiento no se escribe nada.
  useEffect(() => {
    let cancelled = false
    getRepository().then(async (repo) => {
      if (!repo || cancelled) return
      try {
        const choice = await repo.getConsent()
        if (!cancelled) setConsentState(choice)
      } catch (error) {
        if (!cancelled) setStorageError(toMessage(error))
      }
    })
    return () => {
      cancelled = true
    }
  }, [getRepository])

  // Referencia al estado más reciente: permite encadenar varios comandos en un mismo evento
  // (por ejemplo "Mantener todas") sin leer un estado ya obsoleto.
  const latestSession = useRef(session)
  useEffect(() => {
    latestSession.current = session
  }, [session])

  const dispatch = useCallback(
    (command: SessionCommand): DomainError | null => {
      const result = reduceSession(latestSession.current, command, nowIso(), {
        libraryCardIds: LIBRARY_CARD_IDS,
      })
      if (!result.ok) return result.error
      latestSession.current = result.session
      setSession(result.session)
      return null
    },
    [],
  )

  const setStep = useCallback(
    (step: number) => {
      setSession((current) => ({ ...current, step }))
    },
    [],
  )

  const hasSavedCopy = savedRevision !== null
  const hasUnsavedChanges =
    !isDemo && hasContent(session) && (savedRevision === null || savedRevision !== session.revision)

  const DEMO_NOT_SAVED =
    'Este ejemplo es ficticio y no se guarda. Crea una exploración nueva para guardar tus datos.'

  // Persistencia explícita. Nunca escribe sin consentimiento.
  const persist = useCallback(
    async (current: Session, expected: number | null): Promise<boolean> => {
      if (isDemo) {
        setStorageError(DEMO_NOT_SAVED)
        return false
      }
      const repo = await getRepository()
      if (!repo) return false
      try {
        await repo.save(current, expected)
        await repo.addRevision(current)
        setSavedRevision(current.revision)
        setStorageError(null)
        return true
      } catch (error) {
        setStorageError(toMessage(error))
        return false
      }
    },
    [getRepository, isDemo],
  )

  const saveNow = useCallback(async () => {
    if (isDemo) {
      setStorageError(DEMO_NOT_SAVED)
      return false
    }
    if (consent !== 'save-on-device') {
      setStorageError('Para guardar, elige "Guardar en este navegador".')
      return false
    }
    return persist(session, savedRevision)
  }, [consent, isDemo, persist, session, savedRevision])

  const enableSaveAndSave = useCallback(async () => {
    if (isDemo) {
      setStorageError(DEMO_NOT_SAVED)
      return false
    }
    const repo = await getRepository()
    if (!repo) return false
    try {
      await repo.setConsent('save-on-device')
    } catch (error) {
      setStorageError(toMessage(error))
      return false
    }
    setConsentState('save-on-device')
    return persist(session, savedRevision)
  }, [getRepository, isDemo, persist, session, savedRevision])

  const chooseConsent = useCallback(
    async (choice: ConsentChoice) => {
      const repo = await getRepository()
      if (!repo) return false
      try {
        await repo.setConsent(choice)
      } catch (error) {
        setStorageError(toMessage(error))
        return false
      }
      setConsentState(choice)
      setStorageError(null)
      return true
    },
    [getRepository],
  )

  const revokeConsent = useCallback(async () => {
    const repo = await getRepository()
    if (repo) {
      try {
        await repo.setConsent('session-only')
      } catch (error) {
        setStorageError(toMessage(error))
        return
      }
    }
    setConsentState('session-only')
  }, [getRepository])

  const deleteLocalCopy = useCallback(async () => {
    const repo = await getRepository()
    if (!repo) return false
    try {
      await repo.delete(session.id)
      setSavedRevision(null)
      setStorageError(null)
      return true
    } catch (error) {
      setStorageError(toMessage(error))
      return false
    }
  }, [getRepository, session.id])

  const openSaved = useCallback(
    async (id: string) => {
      const repo = await getRepository()
      if (!repo) return false
      try {
        const loaded = await repo.get(id)
        if (!loaded) {
          setStorageError('Esa sesión ya no existe en este navegador.')
          return false
        }
        setSession(loaded)
        setSavedRevision(loaded.revision)
        setStorageError(null)
        setIsDemo(false)
        return true
      } catch (error) {
        setStorageError(toMessage(error))
        return false
      }
    },
    [getRepository],
  )

  const duplicateSaved = useCallback(
    async (id: string) => {
      const repo = await getRepository()
      if (!repo) return null
      try {
        const original = await repo.get(id)
        if (!original) {
          setStorageError('Esa sesión ya no existe en este navegador.')
          return null
        }
        const copy = duplicateSession(original, nowIso())
        await repo.save(copy, null)
        await repo.addRevision(copy)
        setStorageError(null)
        return copy.id
      } catch (error) {
        setStorageError(toMessage(error))
        return null
      }
    },
    [getRepository],
  )

  const deleteSaved = useCallback(
    async (id: string) => {
      const repo = await getRepository()
      if (!repo) return false
      try {
        await repo.delete(id)
        if (id === session.id) setSavedRevision(null)
        setStorageError(null)
        return true
      } catch (error) {
        setStorageError(toMessage(error))
        return false
      }
    },
    [getRepository, session.id],
  )

  const newSession = useCallback((mode?: SessionMode) => {
    setSession(createSession({ id: newId(), now: nowIso(), mode }))
    setSavedRevision(null)
    setStorageError(null)
    setIsDemo(false)
  }, [])

  /** Carga un ejemplo ficticio solo en memoria. No se guarda automáticamente. */
  const loadDemo = useCallback((demo: Session) => {
    setSession(demo)
    setSavedRevision(null)
    setStorageError(null)
    setIsDemo(true)
  }, [])

  /**
   * Sustituye la sesión en memoria por una importada. Nunca se fusiona: el llamador ya
   * resolvió los conflictos. Sin copia guardada, así que guardar exige una decisión nueva.
   */
  const importSession = useCallback((imported: Session) => {
    setSession(imported)
    setSavedRevision(null)
    setStorageError(null)
    setIsDemo(false)
  }, [])

  /**
   * Restaura una revisión anterior como NUEVA revisión (no reescribe el historial).
   * Requiere que la sesión esté guardada y consentimiento de guardado.
   */
  const restoreRevision = useCallback(
    async (snapshot: Session): Promise<boolean> => {
      if (savedRevision === null) {
        setStorageError('Guarda la sesión antes de restaurar una revisión.')
        return false
      }
      const restored: Session = {
        ...snapshot,
        id: session.id,
        createdAt: session.createdAt,
        revision: Math.max(session.revision, savedRevision) + 1,
        updatedAt: nowIso(),
      }
      if (consent !== 'save-on-device') {
        setStorageError('Para restaurar en este navegador, elige "Guardar en este navegador".')
        return false
      }
      const ok = await persist(restored, savedRevision)
      if (ok) setSession(restored)
      return ok
    },
    [consent, persist, savedRevision, session.createdAt, session.id, session.revision],
  )

  /** Borra solo el historial de revisiones de la sesión actual. La sesión se conserva. */
  const deleteRevisions = useCallback(async (): Promise<boolean> => {
    const repo = await getRepository()
    if (!repo) return false
    try {
      await repo.deleteRevisions(session.id)
      setStorageError(null)
      return true
    } catch (error) {
      setStorageError(toMessage(error))
      return false
    }
  }, [getRepository, session.id])

  const purgeAll = useCallback(async () => {
    const repo = await getRepository()
    if (!repo) return false
    try {
      await repo.purge()
    } catch (error) {
      setStorageError(toMessage(error))
      return false
    }
    setConsentState('session-only')
    setSavedRevision(null)
    setIsDemo(false)
    setSession(createSession({ id: newId(), now: nowIso() }))
    setStorageError(null)
    return true
  }, [getRepository])

  // Aviso del navegador solo si hay contenido sin guardar.
  useEffect(() => {
    if (!hasUnsavedChanges) return
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [hasUnsavedChanges])

  const getRepo = useCallback(async () => {
    if (consent !== 'save-on-device') return null
    return getRepository()
  }, [consent, getRepository])

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      consent,
      hasSavedCopy,
      hasUnsavedChanges,
      storageError,
      isDemo,
      dispatch,
      setStep,
      saveNow,
      chooseConsent,
      enableSaveAndSave,
      revokeConsent,
      deleteLocalCopy,
      openSaved,
      duplicateSaved,
      deleteSaved,
      newSession,
      loadDemo,
      importSession,
      restoreRevision,
      deleteRevisions,
      purgeAll,
      getRepository: getRepo,
      repositoryReady,
    }),
    [
      session,
      consent,
      hasSavedCopy,
      hasUnsavedChanges,
      storageError,
      isDemo,
      dispatch,
      setStep,
      saveNow,
      chooseConsent,
      enableSaveAndSave,
      revokeConsent,
      deleteLocalCopy,
      openSaved,
      duplicateSaved,
      deleteSaved,
      newSession,
      loadDemo,
      importSession,
      restoreRevision,
      deleteRevisions,
      purgeAll,
      getRepo,
      repositoryReady,
    ],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

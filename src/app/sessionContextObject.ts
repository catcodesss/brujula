import { createContext } from 'react'
import type { DomainError, SessionCommand } from '../domain/reducer'
import type { Session } from '../domain/types'
import type { ConsentChoice } from '../storage/consent'
import type { SessionRepository } from '../storage/repository'

export interface SessionContextValue {
  session: Session
  consent: ConsentChoice
  /** true cuando la sesión actual tiene una copia guardada en este navegador. */
  hasSavedCopy: boolean
  /** true si hay contenido que no está guardado (o cambió desde el último guardado). */
  hasUnsavedChanges: boolean
  storageError: string | null
  dispatch: (command: SessionCommand) => DomainError | null
  setStep: (step: number) => void
  /** Guarda en este navegador. Requiere consentimiento de guardado. */
  saveNow: () => Promise<boolean>
  /** Elige la opción de guardado. Solo escribe el consentimiento; no guarda la sesión. */
  chooseConsent: (choice: ConsentChoice) => Promise<boolean>
  /** Activa "Guardar en este navegador" y guarda la sesión actual. */
  enableSaveAndSave: () => Promise<boolean>
  /** Vuelve a "Usar sin guardar". Ofrece borrar la copia local desde la interfaz. */
  revokeConsent: () => Promise<void>
  /** Borra la copia guardada de la sesión actual. La sesión sigue en pantalla. */
  deleteLocalCopy: () => Promise<boolean>
  openSaved: (id: string) => Promise<boolean>
  duplicateSaved: (id: string) => Promise<string | null>
  deleteSaved: (id: string) => Promise<boolean>
  newSession: () => void
  /** Borra todos los datos locales (sesiones, revisiones, consentimiento) y verifica. */
  purgeAll: () => Promise<boolean>
  /** Repositorio para listados (historial). Null si no hay consentimiento o no está disponible. */
  getRepository: () => Promise<SessionRepository | null>
  repositoryReady: boolean
}

export const SessionContext = createContext<SessionContextValue | null>(null)

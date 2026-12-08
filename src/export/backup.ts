// Respaldo JSON (Fase 8). Archivo separado de la exportación PDF.
// - Contiene datos sensibles SIN CIFRAR. La interfaz lo advierte antes de descargarlo.
// - La importación valida versión y estructura antes de devolver nada que se pueda aplicar.
// - Nunca fusiona en silencio: el llamador decide (copiar con IDs nuevos o cancelar).
import { isIsoUtc } from '../domain/time'
import { validateSession } from '../domain/validate'
import type { Session } from '../domain/types'

export const BACKUP_VERSION = 1
export const BACKUP_SOURCE = 'brujula'
export const BACKUP_MAX_BYTES = 2 * 1024 * 1024

export interface BackupFile {
  version: typeof BACKUP_VERSION
  source: typeof BACKUP_SOURCE
  exportDate: string
  session: Session
  /** Solo si la persona eligió incluir revisiones. */
  revisions?: Session[]
}

export interface BuildBackupOptions {
  exportDate: string
  includeRevisions: boolean
  /** Revisiones (snapshots) de la sesión. Se ignoran si `includeRevisions` es false. */
  revisions?: readonly Session[]
  /**
   * Por defecto no se incluyen notas profesionales en el respaldo: son datos de la persona
   * profesional y no forman parte de la sesión de consultante.
   */
  includeClinicalNotes: boolean
}

function stripNotes(session: Session): Session {
  return { ...session, clinicalNotes: [] }
}

/** Construye el objeto respaldo. No escribe nada: el llamador lo descarga. */
export function buildBackup(session: Session, options: BuildBackupOptions): BackupFile {
  const base = options.includeClinicalNotes ? session : stripNotes(session)
  const backup: BackupFile = {
    version: BACKUP_VERSION,
    source: BACKUP_SOURCE,
    exportDate: options.exportDate,
    session: base,
  }
  if (options.includeRevisions) {
    backup.revisions = (options.revisions ?? []).map((r) =>
      options.includeClinicalNotes ? r : stripNotes(r),
    )
  }
  return backup
}

export type ParseBackupResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; error: string; issues?: string[] }

export interface ParseBackupOptions {
  /** Ids de la biblioteca de tarjetas, para validar referencias de selección. */
  libraryCardIds?: ReadonlySet<string>
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Valida el texto de un respaldo. Rechaza versiones desconocidas y estructuras no válidas. */
export function parseBackup(text: string, options: ParseBackupOptions = {}): ParseBackupResult {
  if (new TextEncoder().encode(text).length > BACKUP_MAX_BYTES) {
    return { ok: false, error: 'El archivo supera 2 MB. No se importó nada.' }
  }

  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es JSON válido. No se importó nada.' }
  }

  if (!isObject(data)) {
    return { ok: false, error: 'El respaldo debe ser un objeto JSON. No se importó nada.' }
  }
  if (data.source !== BACKUP_SOURCE) {
    return { ok: false, error: 'El archivo no es un respaldo de Brújula. No se importó nada.' }
  }
  if (data.version !== BACKUP_VERSION) {
    return {
      ok: false,
      error: `Versión de respaldo no compatible (${String(data.version)}). Esta versión de Brújula reconoce la versión ${BACKUP_VERSION}. No se importó nada.`,
    }
  }
  if (!isIsoUtc(data.exportDate)) {
    return { ok: false, error: 'La fecha de exportación no es válida. No se importó nada.' }
  }

  const sessionCheck = validateSession(data.session, { libraryCardIds: options.libraryCardIds })
  if (!sessionCheck.ok) {
    return {
      ok: false,
      error: 'La sesión del respaldo no cumple el modelo de datos. No se importó nada.',
      issues: sessionCheck.issues,
    }
  }
  const session = sessionCheck.session

  let revisions: Session[] | undefined
  if (data.revisions !== undefined) {
    if (!Array.isArray(data.revisions)) {
      return { ok: false, error: 'Las revisiones del respaldo deben ser una lista. No se importó nada.' }
    }
    revisions = []
    for (const [index, raw] of data.revisions.entries()) {
      const check = validateSession(raw, { libraryCardIds: options.libraryCardIds })
      if (!check.ok) {
        return {
          ok: false,
          error: `La revisión ${index + 1} del respaldo no es válida. No se importó nada.`,
          issues: check.issues,
        }
      }
      if (check.session.id !== session.id) {
        return {
          ok: false,
          error: `La revisión ${index + 1} pertenece a otra sesión. No se importó nada.`,
        }
      }
      revisions.push(check.session)
    }
  }

  const backup: BackupFile = {
    version: BACKUP_VERSION,
    source: BACKUP_SOURCE,
    exportDate: data.exportDate as string,
    session,
  }
  if (revisions) backup.revisions = revisions
  return { ok: true, backup }
}

/** Lee un archivo local. Comprueba el tamaño antes de leerlo. */
export function readBackupFile(
  file: Blob,
  options: ParseBackupOptions = {},
): Promise<ParseBackupResult> {
  if (file.size > BACKUP_MAX_BYTES) {
    return Promise.resolve({ ok: false, error: 'El archivo supera 2 MB. No se importó nada.' })
  }
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(parseBackup(String(reader.result ?? ''), options))
    reader.onerror = () =>
      resolve({ ok: false, error: 'No se pudo leer el archivo. No se importó nada.' })
    reader.readAsText(file)
  })
}

/** Texto del respaldo, con formato estable para poder compararlo. */
export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2)
}

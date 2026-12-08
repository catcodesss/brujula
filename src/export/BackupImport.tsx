import { useId, useState, type ChangeEvent } from 'react'
import { useSession } from '../app/useSession'
import { LIBRARY_CARD_IDS } from '../content/cards'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { duplicateSession } from '../domain/duplicate'
import { nowIso } from '../domain/time'
import type { Session } from '../domain/types'
import { formatExportDate } from './document'
import { readBackupFile, type BackupFile } from './backup'

type Conflict = 'none' | 'current' | 'saved'

interface Pending {
  backup: BackupFile
  conflict: Conflict
}

const CONFLICT_TEXT: Record<Exclude<Conflict, 'none'>, string> = {
  current:
    'Este respaldo tiene el mismo identificador que la sesión que tienes abierta. No se fusionará: puedes importarlo como copia nueva con identificadores nuevos, o cancelar.',
  saved:
    'Ya existe una sesión guardada en este navegador con este identificador. No se fusionará: puedes importarlo como copia nueva con identificadores nuevos, o cancelar.',
}

function countDirections(session: Session): number {
  return session.directions.length
}

// Importación de respaldo JSON: selección de archivo local, validación, vista previa y confirmación.
export function BackupImport() {
  const { session, hasUnsavedChanges, getRepository, importSession } = useSession()
  const inputId = useId()
  const [error, setError] = useState<string | null>(null)
  const [issues, setIssues] = useState<string[]>([])
  const [pending, setPending] = useState<Pending | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    setIssues([])
    setDone(null)
    setBusy(true)
    const result = await readBackupFile(file, { libraryCardIds: LIBRARY_CARD_IDS })
    if (!result.ok) {
      setBusy(false)
      setError(result.error)
      setIssues(result.issues ?? [])
      return
    }
    let conflict: Conflict = 'none'
    if (result.backup.session.id === session.id) {
      conflict = 'current'
    } else {
      const repo = await getRepository()
      if (repo) {
        try {
          if (await repo.get(result.backup.session.id)) conflict = 'saved'
        } catch {
          // Sin lectura del historial no se puede comprobar conflicto: se avisa abajo al importar.
        }
      }
    }
    setBusy(false)
    setPending({ backup: result.backup, conflict })
  }

  function importNow(asCopy: boolean) {
    if (!pending) return
    const source = pending.backup.session
    const toImport = asCopy ? duplicateSession(source, nowIso()) : source
    // Se conserva el paso actual: la copia nueva llega con paso 0 y el aviso de importación, que vive en el paso 7, quedaría oculto.
    importSession({ ...toImport, step: session.step })
    setPending(null)
    setDone(
      asCopy
        ? 'Respaldo importado como copia nueva con identificadores nuevos. No está guardada hasta que la guardes.'
        : 'Respaldo importado. La sesión está en pantalla y no está guardada hasta que la guardes.',
    )
  }

  const backup = pending?.backup
  const conflict = pending?.conflict ?? 'none'

  return (
    <section className="backup-import" aria-labelledby={`${inputId}-title`}>
      <h2 id={`${inputId}-title`} className="step__subtitle">
        Importar respaldo
      </h2>
      <p className="field__hint">
        Elige un archivo de respaldo de Brújula (JSON, máximo 2 MB). Se valida antes de mostrar nada. No se
        fusiona con tus datos: si hay conflicto, decides tú.
      </p>
      <label className="btn btn--secondary backup-import__pick" htmlFor={inputId}>
        {busy ? 'Leyendo archivo…' : 'Elegir archivo de respaldo'}
      </label>
      <input
        id={inputId}
        className="backup-import__input"
        type="file"
        accept="application/json,.json"
        disabled={busy}
        onChange={onFile}
      />

      {error && (
        <Alert tone="error">
          {error}
          {issues.length > 0 && (
            <ul>
              {issues.slice(0, 10).map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}
      {done && <Alert tone="success">{done}</Alert>}

      <Dialog
        open={pending !== null}
        title="Revisar respaldo antes de importar"
        onClose={() => setPending(null)}
      >
        {backup && (
          <>
            <dl className="review__list">
              <dt>Alias</dt>
              <dd>{backup.session.alias || 'Sin alias'}</dd>
              <dt>Exportado</dt>
              <dd>{formatExportDate(backup.exportDate, backup.session.timeZone)}</dd>
              <dt>Modo</dt>
              <dd>{backup.session.mode === 'professional' ? 'Profesional' : 'Consultante'}</dd>
              <dt>Áreas</dt>
              <dd>{backup.session.areas.length}</dd>
              <dt>Direcciones</dt>
              <dd>{countDirections(backup.session)}</dd>
              <dt>Acciones</dt>
              <dd>{backup.session.actions.length}</dd>
              <dt>Notas profesionales</dt>
              <dd>{backup.session.clinicalNotes?.length ?? 0}</dd>
              <dt>Revisiones incluidas</dt>
              <dd>{backup.revisions?.length ?? 0}</dd>
            </dl>
            <p className="field__hint">
              Las revisiones incluidas se validan, pero en esta versión no se añaden al historial.
            </p>
            {conflict !== 'none' && <Alert tone="warning">{CONFLICT_TEXT[conflict]}</Alert>}
            {conflict === 'none' && hasUnsavedChanges && (
              <Alert tone="warning">
                La sesión que tienes abierta tiene cambios sin guardar. Se reemplazará si importas.
              </Alert>
            )}
            <div className="dialog__actions">
              <Button variant="secondary" onClick={() => setPending(null)}>
                Cancelar
              </Button>
              {conflict === 'none' ? (
                <Button onClick={() => importNow(false)}>Importar y reemplazar la sesión abierta</Button>
              ) : (
                <Button onClick={() => importNow(true)}>Importar como copia nueva</Button>
              )}
            </div>
          </>
        )}
      </Dialog>
    </section>
  )
}

import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useSession } from '../app/useSession'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { nowIso } from '../domain/time'
import type { Session } from '../domain/types'
import {
  buildExportDocument,
  defaultExportOptions,
  EXPORT_FIELDS,
  EXPORT_FIELD_LABELS,
  type ExportField,
  type ExportOptions,
} from './document'
import { PrintDocument } from './PrintDocument'
import { buildBackup, serializeBackup } from './backup'

export type ExportMode = 'consultant' | 'professional'

function Check({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string
  label: string
  hint?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="export-check">
      <label className="export-check__label">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      )}
    </div>
  )
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Se libera tras el clic; el archivo ya está en manos de la persona.
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

function fileNameFor(session: Session, extension: string): string {
  const stamp = nowIso().slice(0, 10)
  return `brujula-${session.id.slice(0, 8)}-${stamp}.${extension}`
}

// Exportación de la sesión: vista previa exacta, impresión con confirmación y respaldo JSON.
// Consultante: las notas profesionales nunca se incluyen. Profesional: se pueden incluir, desactivadas por defecto.
export function ExportPanel({ mode }: { mode: ExportMode }) {
  const { session, getRepository, hasUnsavedChanges } = useSession()
  const [options, setOptions] = useState<ExportOptions>(() => defaultExportOptions(session))
  const [printOpen, setPrintOpen] = useState(false)
  const [backupOpen, setBackupOpen] = useState(false)
  const [includeRevisions, setIncludeRevisions] = useState(false)
  const [includeNotesInBackup, setIncludeNotesInBackup] = useState(false)
  const [backupError, setBackupError] = useState<string | null>(null)
  const [backupDone, setBackupDone] = useState<string | null>(null)

  // La fecha es la del momento de mostrar la vista previa. Es un dato de salida, no de sesión.
  const doc = buildExportDocument(
    session,
    { ...options, includeClinicalNotes: mode === 'professional' && options.includeClinicalNotes },
    nowIso(),
  )
  const hasEditedText = session.summary.edited.trim() !== ''

  function setField(field: ExportField, on: boolean) {
    setOptions((o) => ({
      ...o,
      fields: on ? [...o.fields, field] : o.fields.filter((f) => f !== field),
    }))
  }

  function setArea(areaId: string, on: boolean) {
    setOptions((o) => ({
      ...o,
      areaIds: on ? [...o.areaIds, areaId] : o.areaIds.filter((id) => id !== areaId),
    }))
  }

  function printNow() {
    setPrintOpen(false)
    window.print()
  }

  async function downloadBackup() {
    setBackupOpen(false)
    setBackupError(null)
    setBackupDone(null)
    let revisions: Session[] = []
    if (includeRevisions) {
      const repo = await getRepository()
      if (!repo) {
        setBackupError('Para incluir revisiones necesitas guardar la sesión en este navegador.')
        return
      }
      try {
        const records = await repo.listRevisions(session.id)
        revisions = records.map((r) => r.snapshot)
      } catch (error) {
        setBackupError(error instanceof Error ? error.message : 'No se pudieron leer las revisiones.')
        return
      }
    }
    const backup = buildBackup(session, {
      exportDate: nowIso(),
      includeRevisions,
      revisions,
      includeClinicalNotes: mode === 'professional' && includeNotesInBackup,
    })
    downloadText(fileNameFor(session, 'json'), serializeBackup(backup))
    setBackupDone('Respaldo descargado. Contiene datos sin cifrar: guárdalo en un lugar seguro.')
  }

  return (
    <section className="export-panel" aria-labelledby="export-title">
      <h2 id="export-title" className="step__subtitle">
        Exportar
      </h2>

      <fieldset className="export-group">
        <legend>Áreas incluidas</legend>
        {session.areas.length === 0 && <p className="field__hint">Aún no hay áreas en esta sesión.</p>}
        {session.areas.map((area) => (
          <Check
            key={area.id}
            id={`exp-area-${area.id}`}
            label={area.label}
            checked={options.areaIds.includes(area.id)}
            onChange={(on) => setArea(area.id, on)}
          />
        ))}
      </fieldset>

      <fieldset className="export-group">
        <legend>Campos incluidos</legend>
        {EXPORT_FIELDS.map((field) => (
          <Check
            key={field}
            id={`exp-field-${field}`}
            label={EXPORT_FIELD_LABELS[field]}
            checked={options.fields.includes(field)}
            onChange={(on) => setField(field, on)}
          />
        ))}
      </fieldset>

      <fieldset className="export-group">
        <legend>Otros datos</legend>
        <Check
          id="exp-summary"
          label="Resumen (se regenera con la selección actual)"
          checked={options.includeSummary}
          onChange={(on) => setOptions((o) => ({ ...o, includeSummary: on }))}
        />
        <Check
          id="exp-alias"
          label="Incluir alias"
          hint="Desactivado por defecto. El alias es opcional y puede identificar la sesión."
          checked={options.includeAlias}
          onChange={(on) => setOptions((o) => ({ ...o, includeAlias: on }))}
        />
        <Check
          id="exp-origin-notes"
          label="Incluir notas de procedencia"
          hint="Desactivado por defecto."
          checked={options.includeOriginNotes}
          onChange={(on) => setOptions((o) => ({ ...o, includeOriginNotes: on }))}
        />
        <Check
          id="exp-edited"
          label="Incluir mi texto editado"
          hint={
            hasEditedText
              ? 'El texto editado puede contener datos que excluiste. Revísalo antes de incluirlo.'
              : 'No hay texto editado en el resumen.'
          }
          checked={options.includeEditedText}
          onChange={(on) => setOptions((o) => ({ ...o, includeEditedText: on, editedTextReviewed: on ? o.editedTextReviewed : false }))}
        />
        {options.includeEditedText && (
          <Check
            id="exp-edited-reviewed"
            label="He revisado mi texto editado y puede incluirse"
            checked={options.editedTextReviewed}
            onChange={(on) => setOptions((o) => ({ ...o, editedTextReviewed: on }))}
          />
        )}
        {mode === 'professional' && (
          <Check
            id="exp-clinical"
            label="Incluir notas profesionales"
            hint="Desactivado por defecto. Las notas no son autorreporte y no aparecen en la exportación para consultante."
            checked={options.includeClinicalNotes}
            onChange={(on) => setOptions((o) => ({ ...o, includeClinicalNotes: on }))}
          />
        )}
      </fieldset>

      {doc.warnings.map((warning) => (
        <Alert key={warning} tone="warning">
          {warning}
        </Alert>
      ))}
      {hasUnsavedChanges && (
        <Alert tone="info">Tienes cambios sin guardar. El documento muestra lo que ves ahora en pantalla.</Alert>
      )}

      <h3 className="step__subtitle">Vista previa</h3>
      <div className="doc-preview">
        <PrintDocument doc={doc} titleLevel={2} />
      </div>

      <div className="step__inline-actions">
        <Button onClick={() => setPrintOpen(true)}>Imprimir / guardar como PDF</Button>
        <Button variant="secondary" onClick={() => setBackupOpen(true)}>
          Descargar respaldo JSON
        </Button>
      </div>

      {mode === 'professional' && (
        <fieldset className="export-group">
          <legend>Respaldo JSON</legend>
          <Check
            id="exp-backup-revisions"
            label="Incluir revisiones guardadas"
            checked={includeRevisions}
            onChange={setIncludeRevisions}
          />
          <Check
            id="exp-backup-notes"
            label="Incluir notas profesionales en el respaldo"
            hint="Desactivado por defecto."
            checked={includeNotesInBackup}
            onChange={setIncludeNotesInBackup}
          />
        </fieldset>
      )}

      {backupError && <Alert tone="error">{backupError}</Alert>}
      {backupDone && <Alert tone="success">{backupDone}</Alert>}

      {/* Copia de impresión fuera de la app: solo visible al imprimir (ver export.css). */}
      {createPortal(
        <div className="print-root" aria-hidden="true">
          <PrintDocument doc={doc} />
        </div>,
        document.body,
      )}

      <Dialog open={printOpen} title="¿Imprimir este documento?" onClose={() => setPrintOpen(false)}>
        <p>
          Se abrirá el diálogo de impresión de tu navegador. Para guardar un PDF, elige “Guardar como
          PDF” como destino. Revisa la vista previa antes de continuar: es lo que se imprimirá.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPrintOpen(false)}>
            Volver a revisar
          </Button>
          <Button onClick={printNow}>Abrir impresión</Button>
        </div>
      </Dialog>

      <Dialog open={backupOpen} title="¿Descargar respaldo JSON?" onClose={() => setBackupOpen(false)}>
        <p>
          El respaldo contiene datos sensibles <strong>sin cifrar</strong>. Quien tenga el archivo podrá
          leerlo. Brújula no cifra ni protege ese archivo.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setBackupOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={downloadBackup}>Descargar respaldo</Button>
        </div>
      </Dialog>
    </section>
  )
}

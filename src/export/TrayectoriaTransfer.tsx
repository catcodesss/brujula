import { useState } from 'react'
import { useSession } from '../app/useSession'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { newId } from '../domain/ids'
import { nowIso } from '../domain/time'
import {
  buildTrayectoriaExport,
  DEFAULT_TRANSFER_FIELDS,
  serializeTrayectoriaExport,
  type TransferFields,
} from '../interop/trayectoria'
import { downloadText } from './download'

const FIELD_OPTIONS: Array<{ key: keyof TransferFields; label: string }> = [
  { key: 'personalDefinition', label: 'Definición personal' },
  { key: 'areaLabel', label: 'Nombre del área' },
  { key: 'context', label: 'Contexto de la acción' },
  { key: 'when', label: 'Cuándo' },
  { key: 'barriers', label: 'Barreras' },
  { key: 'alternative', label: 'Alternativa' },
]

// Transferencia a Trayectoria (Fase 10). Descarga un archivo; no envía nada por red.
// Alias y notas profesionales nunca entran en el contrato.
export function TrayectoriaTransfer() {
  const { session } = useSession()
  const [chosen, setChosen] = useState<string[] | null>(null)
  const [fields, setFields] = useState<TransferFields>(DEFAULT_TRANSFER_FIELDS)
  const [confirmed, setConfirmed] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const directionIds = session.directions.map((d) => d.id)
  // Por defecto, todas las direcciones están elegidas.
  const selectedIds = chosen === null ? directionIds : chosen.filter((id) => directionIds.includes(id))

  // Identificador estable de esta exportación mientras la pantalla esté abierta.
  const [exportId] = useState(() => newId())
  const built = buildTrayectoriaExport(session, {
    directionIds: selectedIds,
    fields,
    exportedAt: nowIso(),
    exportId,
  })

  const preview = serializeTrayectoriaExport(built.data)

  function toggleDirection(id: string) {
    setChosen(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id])
    setConfirmed(false)
  }

  function toggleField(key: keyof TransferFields) {
    setFields((current) => ({ ...current, [key]: !current[key] }))
    setConfirmed(false)
  }

  function download() {
    if (selectedIds.length === 0) {
      setMessage('Elige al menos una dirección para transferir.')
      return
    }
    const stamp = built.data.exportedAt.slice(0, 10)
    downloadText(`brujula-para-trayectoria-${stamp}.json`, preview)
    setMessage('Archivo descargado. Brújula no lo envía a ninguna parte: lo llevas tú a Trayectoria cuando quieras.')
  }

  return (
    <section className="export-panel" aria-labelledby="trayectoria-titulo">
      <h2 id="trayectoria-titulo" className="export-panel__title">
        Transferir a Trayectoria
      </h2>
      <Alert tone="info">
        Esto crea un archivo JSON con lo que elijas. Trayectoria todavía no existe como app
        conectada: no hay integración real. <strong>Alias y notas profesionales no se incluyen.</strong>
      </Alert>

      {directionIds.length === 0 ? (
        <p className="field__hint">Aún no hay direcciones para transferir.</p>
      ) : (
        <fieldset className="export-fieldset">
          <legend>Direcciones a transferir</legend>
          {session.directions.map((direction) => (
            <div className="export-check" key={direction.id}>
              <label className="export-check__label">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(direction.id)}
                  onChange={() => toggleDirection(direction.id)}
                />
                {direction.label}
              </label>
            </div>
          ))}
        </fieldset>
      )}

      <fieldset className="export-fieldset">
        <legend>Campos opcionales</legend>
        {FIELD_OPTIONS.map((option) => (
          <div className="export-check" key={option.key}>
            <label className="export-check__label">
              <input
                type="checkbox"
                checked={fields[option.key]}
                onChange={() => toggleField(option.key)}
              />
              {option.label}
            </label>
          </div>
        ))}
      </fieldset>

      <p>
        Se transferirán {built.summary.directions} direcciones y {built.summary.actions} acciones.
        Quedan fuera {built.summary.excludedDirections} direcciones y {built.summary.excludedActions}{' '}
        acciones.
      </p>

      <details>
        <summary>Vista previa del archivo</summary>
        <pre className="export-preview" tabIndex={0}>
          {preview}
        </pre>
      </details>

      <div className="export-check">
        <label className="export-check__label">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          He revisado la vista previa y quiero descargar este archivo.
        </label>
      </div>

      <div className="export-panel__actions">
        <Button onClick={download} disabled={!confirmed || selectedIds.length === 0}>
          Descargar archivo para Trayectoria
        </Button>
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  )
}

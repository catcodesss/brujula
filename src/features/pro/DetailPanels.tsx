import { useEffect, useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { orUnrecorded, ORIGIN_LABELS } from '../explore/labels'
import type { RevisionRecord } from '../../storage/repository'

// Datos reportados por la persona. Solo lectura: nada aquí cambia al editar notas.
export function ReportedPanel() {
  const { session } = useSession()
  return (
    <section className="pro-panel pro-panel--reported" aria-labelledby="reported-title">
      <h2 id="reported-title" className="pro-panel__title">
        Datos reportados por la persona
      </h2>
      <p className="pro-panel__source">Fuente: autorreporte. Solo lectura desde esta pantalla.</p>

      {session.areas.length === 0 && <p className="cards-list__hint">No hay áreas registradas.</p>}
      {session.areas.map((area) => {
        const directions = session.directions.filter((d) => d.areaId === area.id)
        const rating = session.ratings.find((r) => r.areaId === area.id)
        return (
          <section key={area.id} className="summary-area" aria-label={area.label}>
            <h3 className="summary-area__title">{area.label}</h3>
            <p className="cards-list__hint">
              Valoración personal:{' '}
              {rating === undefined || rating.value === null ? 'Sin registrar' : String(rating.value)}
            </p>
            {directions.length === 0 && <p className="cards-list__hint">Sin direcciones en esta área.</p>}
            {directions.map((d) => (
              <dl key={d.id} className="review__list summary-direction">
                <dt>Dirección</dt>
                <dd>{d.label}</dd>
                <dt>Definición</dt>
                <dd>{orUnrecorded(d.personalDefinition)}</dd>
                <dt>Origen</dt>
                <dd>{d.origin.length === 0 ? 'Sin registrar' : d.origin.map((o) => ORIGIN_LABELS[o]).join('; ')}</dd>
                <dt>Situación</dt>
                <dd>{orUnrecorded(d.situation)}</dd>
                <dt>Conducta actual</dt>
                <dd>{orUnrecorded(d.currentBehavior)}</dd>
                <dt>Barreras privadas</dt>
                <dd>{orUnrecorded(d.privateBarriers)}</dd>
                <dt>Barreras del entorno</dt>
                <dd>{orUnrecorded(d.environmentalBarriers)}</dd>
                <dt>Acciones</dt>
                <dd>
                  {session.actions.filter((a) => a.directionId === d.id).length === 0
                    ? 'Sin registrar'
                    : session.actions
                        .filter((a) => a.directionId === d.id)
                        .map((a) => a.behavior)
                        .join('; ')}
                </dd>
              </dl>
            ))}
          </section>
        )
      })}
    </section>
  )
}

// Historial de revisiones deliberadas (solo las que guardó la persona).
// Restaurar crea una revisión NUEVA; nunca reescribe las anteriores.
export function RevisionsPanel() {
  const { session, hasSavedCopy, consent, getRepository, restoreRevision, deleteRevisions } = useSession()
  const [items, setItems] = useState<RevisionRecord[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pendingRestore, setPendingRestore] = useState<RevisionRecord | null>(null)
  const [purgeOpen, setPurgeOpen] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (!hasSavedCopy) return
    let cancelled = false
    getRepository().then(async (repo) => {
      if (!repo || cancelled) return
      try {
        const records = await repo.listRevisions(session.id)
        if (cancelled) return
        setItems(records)
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'No se pudo leer el historial de revisiones.')
        setItems([])
      }
    })
    return () => {
      cancelled = true
    }
  }, [getRepository, hasSavedCopy, session.id, session.revision, reloadTick])

  if (!hasSavedCopy || consent !== 'save-on-device') {
    return (
      <section className="pro-panel" aria-labelledby="revisions-title">
        <h2 id="revisions-title" className="pro-panel__title">
          Historial de revisiones
        </h2>
        <p className="cards-list__hint">
          Guarda la sesión en este navegador para tener un historial de revisiones.
        </p>
      </section>
    )
  }

  async function restore() {
    const record = pendingRestore
    setPendingRestore(null)
    if (!record) return
    const ok = await restoreRevision(record.snapshot)
    if (ok) setMessage(`Revisión ${record.revision} restaurada como una revisión nueva.`)
  }

  async function purge() {
    setPurgeOpen(false)
    if (await deleteRevisions()) {
      setMessage('Historial de revisiones eliminado. La sesión se conserva.')
      setReloadTick((t) => t + 1)
    }
  }

  return (
    <section className="pro-panel" aria-labelledby="revisions-title">
      <h2 id="revisions-title" className="pro-panel__title">
        Historial de revisiones
      </h2>
      <p className="pro-panel__source">
        Revisiones que guardaste de forma deliberada. Restaurar crea una revisión nueva.
      </p>
      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {items === null && <p role="status">Cargando revisiones…</p>}
      {items && items.length === 0 && <p className="cards-list__hint">No hay revisiones guardadas.</p>}
      {items && items.length > 0 && (
        <ul className="history-list">
          {items.map((record) => (
            <li key={record.id} className="history-list__item">
              <p className="cards-list__hint">
                Revisión {record.revision} · guardada {new Date(record.savedAt).toLocaleString('es')}
              </p>
              <div className="group-row__actions">
                <Button variant="secondary" onClick={() => setPendingRestore(record)}>
                  Restaurar como nueva revisión
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {items && items.length > 0 && (
        <Button variant="secondary" onClick={() => setPurgeOpen(true)}>
          Eliminar todo el historial de revisiones
        </Button>
      )}

      <Dialog
        open={pendingRestore !== null}
        title="¿Restaurar esta revisión?"
        onClose={() => setPendingRestore(null)}
      >
        <p>
          Los datos de la revisión {pendingRestore?.revision} reemplazarán los datos actuales en la pantalla
          y se guardarán como una revisión nueva. Las revisiones anteriores no cambian.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPendingRestore(null)}>
            Cancelar
          </Button>
          <Button onClick={restore}>Restaurar</Button>
        </div>
      </Dialog>

      <Dialog open={purgeOpen} title="¿Eliminar el historial de revisiones?" onClose={() => setPurgeOpen(false)}>
        <p>
          Se borran todas las revisiones de esta sesión de este navegador. La sesión actual se conserva. No se
          puede deshacer. Las copias que ya hayas descargado no se pueden eliminar desde aquí.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPurgeOpen(false)}>
            Conservar
          </Button>
          <Button onClick={purge}>Eliminar historial</Button>
        </div>
      </Dialog>
    </section>
  )
}

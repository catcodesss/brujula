import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { Field } from '../../components/Field'
import { LIMITS } from '../../domain/limits'
import { BackupImport } from '../../export/BackupImport'
import { ExportPanel } from '../../export/ExportPanel'
import { TrayectoriaTransfer } from '../../export/TrayectoriaTransfer'
import { buildSummaryText, isSummaryStale } from '../../export/summary'
import { orUnrecorded, ORIGIN_LABELS } from './labels'

// Paso 7 "Mi brújula personal" (Fase 8).
// - Autorreporte separado: lo que describió la persona. Las notas profesionales no aparecen aquí.
// - Resumen generado (determinista) y prosa editada por la persona, guardados por separado.
// - Si cambian los datos, el resumen aparece como desactualizado; regenerar no borra la prosa
//   editada hasta que la persona lo confirme.
export function SummaryStep() {
  const { session, dispatch } = useSession()
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [regenOpen, setRegenOpen] = useState(false)
  const [draft, setDraft] = useState(session.summary.edited)

  const stale = isSummaryStale(session)
  const hasGenerated = session.summary.generated.trim() !== ''
  const hasEdited = session.summary.edited.trim() !== ''

  function generate(keepEdited: boolean) {
    setRegenOpen(false)
    setError(null)
    const generated = buildSummaryText(session)
    // No se trunca en silencio: si el resumen no cabe, se explica por qué.
    if (generated.length > LIMITS.text) {
      setError(
        `El resumen tiene ${generated.length} caracteres y el máximo es ${LIMITS.text}. Puedes exportar un resumen filtrado por áreas o campos desde la sección Exportar.`,
      )
      return
    }
    const result = dispatch({
      type: 'summary/set',
      generated,
      edited: keepEdited ? session.summary.edited : '',
    })
    if (result) {
      setError(result.message)
      return
    }
    if (!keepEdited) setDraft('')
    setNote(generated === '' ? 'Aún no hay direcciones para resumir.' : 'Resumen generado.')
  }

  function discardEdited() {
    setError(null)
    const result = dispatch({ type: 'summary/edit', edited: '' })
    if (result) {
      setError(result.message)
      return
    }
    setDraft('')
    setNote('Tu texto editado se ha descartado. El resumen generado se conserva.')
  }

  function onGenerateClick() {
    if (hasGenerated) setRegenOpen(true)
    else generate(true)
  }

  function saveEdited() {
    setError(null)
    const trimmed = draft.trim()
    const result = dispatch({ type: 'summary/edit', edited: trimmed })
    if (result) {
      setError(result.message)
      return
    }
    setDraft(trimmed)
    setNote(trimmed === '' ? 'Tu texto editado se ha borrado. El resumen generado se conserva.' : 'Tu texto está guardado en la sesión.')
  }

  return (
    <div className="summary-step">
      <p className="step__text">
        Este resumen se arma con los datos que escribiste, sin inteligencia artificial. Lo que describes aquí
        es tu autorreporte. Las notas profesionales no aparecen en esta pantalla ni en la exportación.
      </p>

      {error && <Alert tone="error">{error}</Alert>}
      {note && <p className="step__text" role="status">{note}</p>}

      <h2 className="step__subtitle">Lo que has descrito</h2>
      {session.areas.length === 0 && <p className="cards-list__hint">Aún no has elegido áreas.</p>}
      {session.areas.map((area) => {
        const directions = session.directions.filter((d) => d.areaId === area.id)
        return (
          <section key={area.id} className="summary-area" aria-label={area.label}>
            <h3 className="summary-area__title">{area.label}</h3>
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

      <h2 className="step__subtitle">Resumen generado</h2>
      {stale && (
        <Alert tone="warning">
          Cambiaste datos desde el último resumen. Puedes regenerarlo. Tu texto editado se conserva hasta que
          lo confirmes.
        </Alert>
      )}
      {hasGenerated ? (
        <div className="summary-generated">
          {session.summary.generated.split('\n\n').map((paragraph, index) => (
            <p key={index} className="step__text">
              {paragraph}
            </p>
          ))}
        </div>
      ) : (
        <p className="cards-list__hint">Todavía no hay resumen generado.</p>
      )}
      <div className="step__inline-actions">
        <Button onClick={onGenerateClick}>{hasGenerated ? 'Regenerar resumen' : 'Generar resumen'}</Button>
      </div>

      <h2 className="step__subtitle">Mi texto</h2>
      <p className="field__hint">
        Puedes reescribir el resumen con tus palabras. Se guarda aparte del generado.
      </p>
      <Field id="summary-edited" label="Tu texto (opcional)" hint={`Hasta ${LIMITS.text} caracteres.`}>
        {({ id, describedBy }) => (
          <textarea
            id={id}
            rows={6}
            maxLength={LIMITS.text}
            value={draft}
            aria-describedby={describedBy}
            onChange={(e) => setDraft(e.target.value)}
          />
        )}
      </Field>
      <div className="step__inline-actions">
        <Button variant="secondary" onClick={saveEdited} disabled={draft.trim() === session.summary.edited.trim()}>
          Guardar mi texto
        </Button>
        {hasEdited && (
          <Button variant="secondary" onClick={discardEdited}>
            Descartar mi texto
          </Button>
        )}
      </div>

      <ExportPanel mode="consultant" />
      <TrayectoriaTransfer />
      <BackupImport />

      <Dialog open={regenOpen} title="¿Regenerar el resumen?" onClose={() => setRegenOpen(false)}>
        <p>
          Se reemplaza el resumen generado por uno nuevo con tus datos actuales. Tu texto editado
          {hasEdited ? ' tiene contenido' : ' está vacío'}. Puedes conservarlo o descartarlo.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setRegenOpen(false)}>
            Cancelar
          </Button>
          <Button variant="secondary" onClick={() => generate(false)}>
            Regenerar y descartar mi texto
          </Button>
          <Button onClick={() => generate(true)}>Regenerar y conservar mi texto</Button>
        </div>
      </Dialog>
    </div>
  )
}

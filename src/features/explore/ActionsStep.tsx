import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { EmptyState } from '../../components/EmptyState'
import { Field } from '../../components/Field'
import { newId } from '../../domain/ids'
import { LIMITS } from '../../domain/limits'
import { nowIso } from '../../domain/time'
import type { Action, Direction } from '../../domain/types'
import { orUnrecorded } from './labels'

interface ActionFields {
  behavior: string
  context: string
  when: string
  barriers: string
  alternative: string
}

const EMPTY: ActionFields = { behavior: '', context: '', when: '', barriers: '', alternative: '' }

function fieldsOf(action: Action): ActionFields {
  return {
    behavior: action.behavior,
    context: action.context,
    when: action.when,
    barriers: action.barriers,
    alternative: action.alternative,
  }
}

// Paso 4, primera parte (opcional): acciones pequeñas vinculadas a una dirección existente.
// No hay alertas, rachas ni medición de éxito. Nada es obligatorio salvo la acción misma.
export function ActionsStep() {
  const { session, dispatch, setStep } = useSession()
  const directions: Direction[] = session.directions
  const [directionId, setDirectionId] = useState(directions[0]?.id ?? '')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [fields, setFields] = useState<ActionFields>(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Action | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const detailsOpen = formOpen && editingId !== null && (fields.context !== '' || fields.when !== '' || fields.barriers !== '' || fields.alternative !== '')

  const selected = directions.find((d) => d.id === directionId) ?? directions[0]

  function labelOf(id: string): string {
    return directions.find((d) => d.id === id)?.label ?? 'Dirección eliminada'
  }

  function openNew() {
    setError(null)
    setNote(null)
    setEditingId(null)
    setFields(EMPTY)
    setFormOpen(true)
  }

  function openEdit(action: Action) {
    setError(null)
    setNote(null)
    setEditingId(action.id)
    setFields(fieldsOf(action))
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
    setFields(EMPTY)
    setError(null)
  }

  /** Valida y guarda. `another` deja el formulario listo para una acción más. */
  function save(another: boolean) {
    setError(null)
    const cleaned: ActionFields = {
      behavior: fields.behavior.trim(),
      context: fields.context.trim(),
      when: fields.when.trim(),
      barriers: fields.barriers.trim(),
      alternative: fields.alternative.trim(),
    }
    if (cleaned.behavior === '') {
      setError('Escribe la acción pequeña. Es el único campo obligatorio.')
      return
    }
    if (cleaned.behavior.length > LIMITS.text) {
      setError(`La acción puede tener hasta ${LIMITS.text} caracteres.`)
      return
    }
    if (editingId === null) {
      if (!selected) {
        setError('Elige una dirección existente o crea una nueva.')
        return
      }
      const now = nowIso()
      const action: Action = {
        id: newId(),
        directionId: selected.id,
        ...cleaned,
        createdAt: now,
        updatedAt: now,
      }
      const result = dispatch({ type: 'action/add', action })
      if (result) {
        setError(result.message)
        return
      }
    } else {
      const result = dispatch({ type: 'action/update', actionId: editingId, patch: cleaned })
      if (result) {
        setError(result.message)
        return
      }
    }
    if (another) {
      setEditingId(null)
      setFields(EMPTY)
      setNote('Acción guardada. Puedes escribir otra.')
    } else {
      closeForm()
      setNote('Acción guardada.')
    }
  }

  function confirmDelete() {
    if (!pendingDelete) return
    const result = dispatch({ type: 'action/remove', actionId: pendingDelete.id })
    setPendingDelete(null)
    setError(result ? result.message : null)
    if (!result) setNote('Acción eliminada.')
  }

  function setField(key: keyof ActionFields, value: string) {
    setFields((f) => ({ ...f, [key]: value }))
  }

  if (directions.length === 0) {
    return (
      <div className="actions-step">
        <EmptyState title="Para planear una acción necesitas una dirección">
          <p>Puedes volver al paso 3 para crear una dirección, o continuar sin planear acciones.</p>
        </EmptyState>
        <div className="step__inline-actions">
          <Button variant="secondary" onClick={() => setStep(3)}>
            Crear una dirección
          </Button>
          <Button variant="secondary" onClick={() => setNote('De acuerdo. Puedes volver a este paso cuando quieras; tus datos siguen en esta sesión.')}>
            Todavía no quiero planear una acción
          </Button>
        </div>
        {note && <p className="step__text">{note}</p>}
      </div>
    )
  }

  return (
    <div className="actions-step">
      <p className="step__text">
        Una acción es una manera pequeña de acercarte a una dirección que ya definiste. No necesitas esperar a
        sentirte de una forma determinada. También puedes modificar, aplazar o no realizar una acción si el
        contexto lo requiere.
      </p>
      <details className="example">
        <summary>Ver ejemplo ficticio</summary>
        <ul>
          <li>Conexión: enviar un mensaje a una amistad esta semana.</li>
          <li>Barrera: vergüenza.</li>
          <li>Alternativa: escribir un borrador o elegir otro momento seguro.</li>
        </ul>
      </details>

      {error && <Alert tone="error">{error}</Alert>}
      {note && !formOpen && <p className="step__text" role="status">{note}</p>}

      <Field id="action-direction" label="Dirección a la que vinculas la acción">
        {({ id, describedBy }) => (
          <select
            id={id}
            aria-describedby={describedBy}
            value={selected?.id ?? ''}
            onChange={(e) => setDirectionId(e.target.value)}
          >
            {directions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="step__inline-actions">
        <Button onClick={openNew} disabled={formOpen}>
          Añadir acción
        </Button>
        <Button variant="secondary" onClick={() => setStep(3)}>
          Crear otra dirección
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            closeForm()
            setNote('De acuerdo. Puedes volver a planear acciones cuando quieras; lo que ya escribiste se conserva.')
          }}
        >
          Todavía no quiero planear una acción
        </Button>
      </div>

      {formOpen && (
        <section className="action-form" aria-label={editingId ? 'Editar acción' : 'Nueva acción'}>
          <Field
            id="act-behavior"
            label="¿Qué acción pequeña podrías realizar?"
            hint="Una sola acción concreta. Es el único campo obligatorio."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                maxLength={LIMITS.text}
                value={fields.behavior}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                onChange={(e) => setField('behavior', e.target.value)}
              />
            )}
          </Field>
          <details className="example" open={detailsOpen}>
            <summary>Más detalle (opcional)</summary>
          <Field id="act-context" label="¿En qué situación o lugar?" hint="Opcional.">
            {({ id, describedBy }) => (
              <input
                id={id}
                type="text"
                maxLength={LIMITS.text}
                value={fields.context}
                aria-describedby={describedBy}
                onChange={(e) => setField('context', e.target.value)}
              />
            )}
          </Field>
          <Field
            id="act-when"
            label="¿Cuándo sería posible?"
            hint="Texto libre: un día, una franja o una frecuencia. No se envían alertas."
          >
            {({ id, describedBy }) => (
              <input
                id={id}
                type="text"
                maxLength={LIMITS.text}
                value={fields.when}
                aria-describedby={describedBy}
                onChange={(e) => setField('when', e.target.value)}
              />
            )}
          </Field>
          <Field id="act-barriers" label="¿Qué podría dificultarla?" hint="Opcional.">
            {({ id, describedBy }) => (
              <textarea
                id={id}
                rows={3}
                maxLength={LIMITS.text}
                value={fields.barriers}
                aria-describedby={describedBy}
                onChange={(e) => setField('barriers', e.target.value)}
              />
            )}
          </Field>
          <Field id="act-alternative" label="¿Qué alternativa tendrías si cambia la situación?" hint="Opcional.">
            {({ id, describedBy }) => (
              <textarea
                id={id}
                rows={3}
                maxLength={LIMITS.text}
                value={fields.alternative}
                aria-describedby={describedBy}
                onChange={(e) => setField('alternative', e.target.value)}
              />
            )}
          </Field>
          </details>
          <div className="question__actions">
            <Button variant="secondary" onClick={closeForm}>
              Cancelar
            </Button>
            {editingId === null && <Button variant="secondary" onClick={() => save(true)}>Guardar y añadir otra</Button>}
            <Button onClick={() => save(false)}>Guardar acción</Button>
          </div>
        </section>
      )}

      <h2 className="step__subtitle">Acciones guardadas en esta sesión</h2>
      {session.actions.length === 0 ? (
        <p className="cards-list__hint">Aún no hay acciones. Puedes añadir una o continuar sin planear ninguna.</p>
      ) : (
        <ul className="action-list">
          {session.actions.map((action) => (
            <li key={action.id} className="action-list__item">
              <h3 className="action-list__title">{action.behavior}</h3>
              <dl className="review__list">
                <dt>Dirección</dt>
                <dd>{labelOf(action.directionId)}</dd>
                <dt>Situación o lugar</dt>
                <dd>{orUnrecorded(action.context)}</dd>
                <dt>Cuándo</dt>
                <dd>{orUnrecorded(action.when)}</dd>
                <dt>Qué podría dificultarla</dt>
                <dd>{orUnrecorded(action.barriers)}</dd>
                <dt>Alternativa</dt>
                <dd>{orUnrecorded(action.alternative)}</dd>
              </dl>
              <div className="group-row__actions">
                <Button variant="secondary" onClick={() => openEdit(action)}>
                  Editar «{action.behavior}»
                </Button>
                <Button variant="secondary" onClick={() => setPendingDelete(action)}>
                  Eliminar «{action.behavior}»
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={pendingDelete !== null} title="¿Eliminar esta acción?" onClose={() => setPendingDelete(null)}>
        <p>Se eliminará «{pendingDelete?.behavior}». Tu dirección y el resto de acciones se conservan.</p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPendingDelete(null)}>
            Conservar
          </Button>
          <Button onClick={confirmDelete}>Eliminar acción</Button>
        </div>
      </Dialog>
    </div>
  )
}

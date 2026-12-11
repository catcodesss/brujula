import { useEffect, useState, type ReactNode } from 'react'
import { ORIGIN_LABELS } from './labels'
import { useSession } from '../../app/useSession'
import { LIBRARY_CARDS } from '../../content/cards'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { EmptyState } from '../../components/EmptyState'
import { Field } from '../../components/Field'
import { newId } from '../../domain/ids'
import { LIMITS } from '../../domain/limits'
import type { DomainError } from '../../domain/reducer'
import { nowIso } from '../../domain/time'
import {
  DIRECTION_ORIGINS,
  type Direction,
  type DirectionOrigin,
} from '../../domain/types'

/** Campos de la fase 3 (creación de la dirección). */
interface DirectionFields {
  areaId: string
  label: string
  personalDefinition: string
  origin: DirectionOrigin[]
  originNotes: string
}

function fieldsOf(d: Direction): DirectionFields {
  return {
    areaId: d.areaId,
    label: d.label,
    personalDefinition: d.personalDefinition,
    origin: d.origin,
    originNotes: d.originNotes,
  }
}

function Question({
  index,
  total,
  children,
  onBack,
  onNext,
  nextLabel = 'Siguiente',
}: {
  index: number
  total: number
  children: ReactNode
  onBack: () => void
  onNext: () => void
  nextLabel?: string
}) {
  return (
    <section className="question" aria-label={`Pregunta ${index + 1} de ${total}`}>
      <p className="question__count">
        Pregunta {index + 1} de {total}
      </p>
      {children}
      <div className="question__actions">
        <Button variant="secondary" onClick={onBack}>
          {index === 0 ? 'Volver a la lista' : 'Atrás'}
        </Button>
        <Button onClick={onNext}>{nextLabel}</Button>
      </div>
    </section>
  )
}

function useDirections() {
  const { session, dispatch } = useSession()
  return { directions: session.directions, areas: session.areas, dispatch, session }
}

// Paso 3: crear y editar direcciones por área. Varias son posibles; ninguna es obligatoria.
interface DirectionsStepProps {
  /** Avisa al contenedor si está editando una dirección (oculta la navegación del paso). */
  onEditingChange?: (editing: boolean) => void
}

export function DirectionsStep({ onEditingChange }: DirectionsStepProps) {
  const { directions, areas, dispatch, session } = useDirections()
  const [editingId, setEditingId] = useState<string | null | 'new'>(null)
  const [question, setQuestion] = useState(0)
  const [fields, setFields] = useState<DirectionFields>({
    areaId: '',
    label: '',
    personalDefinition: '',
    origin: [],
    originNotes: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Direction | null>(null)

  useEffect(() => {
    onEditingChange?.(editingId !== null)
  }, [editingId, onEditingChange])

  useEffect(() => () => onEditingChange?.(false), [onEditingChange])

  const keptNames = session.selections
    .filter((s) => s.status === 'kept')
    .map((s) => LIBRARY_CARDS.find((c) => c.id === s.cardId)?.label ?? session.customCards.find((c) => c.id === s.cardId)?.label)
    .filter(Boolean)

  // Propuestas: tarjetas "Me interesa" relacionadas con un área. No son direcciones hasta que las mantengas.
  const [dismissed, setDismissed] = useState<string[]>([])
  const cardLabel = (cardId: string) =>
    LIBRARY_CARDS.find((c) => c.id === cardId)?.label ??
    session.customCards.find((c) => c.id === cardId)?.label ??
    ''
  const proposals = session.selections
    .filter((s) => s.status === 'kept')
    .flatMap((s) =>
      s.areaIds
        .filter((areaId) => areas.some((a) => a.id === areaId))
        .map((areaId) => ({ key: `${s.cardId}:${areaId}`, areaId, label: cardLabel(s.cardId) })),
    )
    .filter(
      (p) =>
        p.label !== '' &&
        !dismissed.includes(p.key) &&
        !directions.some((d) => d.areaId === p.areaId && d.label.trim().toLowerCase() === p.label.toLowerCase()),
    )
  const keptWithoutArea = session.selections.filter(
    (s) => s.status === 'kept' && s.areaIds.every((id) => !areas.some((a) => a.id === id)),
  ).length

  function keepProposal(areaId: string, label: string) {
    setError(null)
    const now = nowIso()
    const result = dispatch({
      type: 'direction/add',
      direction: {
        id: newId(),
        areaId,
        label,
        personalDefinition: '',
        origin: [],
        originNotes: '',
        examples: [],
        situation: '',
        currentBehavior: '',
        privateBarriers: '',
        environmentalBarriers: '',
        resources: '',
        createdAt: now,
        updatedAt: now,
      },
    })
    if (result) setError(result.message)
  }

  function start(direction: Direction | null) {
    setError(null)
    setQuestion(0)
    if (direction) {
      setEditingId(direction.id)
      setFields(fieldsOf(direction))
    } else {
      setEditingId('new')
      setFields({
        areaId: areas.length === 1 ? areas[0].id : '',
        label: '',
        personalDefinition: '',
        origin: [],
        originNotes: '',
      })
    }
  }

  /** Guarda los campos de la fase 3. Crea la dirección la primera vez que tiene nombre y área. */
  function commit(): DomainError | null {
    if (editingId === null) return null
    const label = fields.label.trim()
    if (editingId === 'new') {
      if (label === '' || fields.areaId === '') return null
      const id = newId()
      const now = nowIso()
      const result = dispatch({
        type: 'direction/add',
        direction: {
          id,
          ...fields,
          label,
          examples: [],
          situation: '',
          currentBehavior: '',
          privateBarriers: '',
          environmentalBarriers: '',
          resources: '',
          createdAt: now,
          updatedAt: now,
        },
      })
      if (!result) setEditingId(id)
      return result
    }
    return dispatch({
      type: 'direction/update',
      directionId: editingId,
      patch: { ...fields, label },
    })
  }

  function next() {
    setError(null)
    if (question === 0 && fields.areaId === '') {
      setError('Elige el área a la que pertenece esta dirección.')
      return
    }
    if (question === 1 && fields.label.trim() === '') {
      setError('Escribe un nombre para esta dirección.')
      return
    }
    const result = commit()
    if (result) {
      setError(result.message)
      return
    }
    if (question < 4) setQuestion(question + 1)
    else finish()
  }

  function back() {
    setError(null)
    const result = commit()
    if (result) {
      setError(result.message)
      return
    }
    if (question === 0) setEditingId(null)
    else setQuestion(question - 1)
  }

  function finish() {
    setEditingId(null)
    setQuestion(0)
  }

  function confirmDelete() {
    if (!pendingDelete) return
    const result = dispatch({ type: 'direction/remove', directionId: pendingDelete.id })
    setPendingDelete(null)
    setError(result ? result.message : null)
  }

  function toggleOrigin(origin: DirectionOrigin) {
    setFields((f) => ({
      ...f,
      origin: f.origin.includes(origin)
        ? f.origin.filter((o) => o !== origin)
        : [...f.origin, origin],
    }))
  }

  const actionCount = pendingDelete
    ? session.actions.filter((a) => a.directionId === pendingDelete.id).length
    : 0

  if (editingId !== null) {
    return (
      <div className="direction-editor">
        {error && <Alert tone="error">{error}</Alert>}
        {question === 0 && (
          <Question index={0} total={5} onBack={back} onNext={next}>
            <Field id="dir-area" label="¿A qué área pertenece esta dirección?">
              {({ id, describedBy }) => (
                <select
                  id={id}
                  value={fields.areaId}
                  aria-describedby={describedBy}
                  onChange={(e) => setFields((f) => ({ ...f, areaId: e.target.value }))}
                >
                  <option value="">Elige un área</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </Question>
        )}
        {question === 1 && (
          <Question index={1} total={5} onBack={back} onNext={next}>
            <Field
              id="dir-label"
              label="¿Cómo llamarías a esta manera de actuar?"
              hint="Una meta puede alcanzarse; una dirección puede expresarse en distintas ocasiones. Ambas pueden coexistir. Ejemplo: conseguir un empleo es una meta; aprender durante la búsqueda puede ser una dirección."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  maxLength={LIMITS.label + 20}
                  value={fields.label}
                  aria-describedby={describedBy}
                  aria-invalid={invalid || undefined}
                  onChange={(e) => setFields((f) => ({ ...f, label: e.target.value }))}
                />
              )}
            </Field>
          </Question>
        )}
        {question === 2 && (
          <Question index={2} total={5} onBack={back} onNext={next}>
            <Field id="dir-def" label="¿Qué significa para ti en tu vida?" hint="Opcional. Con tus palabras.">
              {({ id, describedBy }) => (
                <textarea
                  id={id}
                  rows={4}
                  maxLength={LIMITS.text}
                  value={fields.personalDefinition}
                  aria-describedby={describedBy}
                  onChange={(e) => setFields((f) => ({ ...f, personalDefinition: e.target.value }))}
                />
              )}
            </Field>
          </Question>
        )}
        {question === 3 && (
          <Question index={3} total={5} onBack={back} onNext={next}>
            <fieldset className="areas">
              <legend className="field__label">¿De dónde viene esta elección?</legend>
              <p className="field__hint">Puedes marcar varias opciones, ninguna o ninguna que encaje.</p>
              {DIRECTION_ORIGINS.map((origin) => {
                const inputId = `origin-${origin}`
                return (
                  <div key={origin} className="areas__item">
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={fields.origin.includes(origin)}
                      onChange={() => toggleOrigin(origin)}
                    />
                    <label htmlFor={inputId}>{ORIGIN_LABELS[origin]}</label>
                  </div>
                )
              })}
            </fieldset>
          </Question>
        )}
        {question === 4 && (
          <Question index={4} total={5} onBack={back} onNext={next} nextLabel="Terminar dirección">
            <Field id="dir-origin-notes" label="Si quieres, cuéntalo con tus palabras (opcional)">
              {({ id, describedBy }) => (
                <textarea
                  id={id}
                  rows={3}
                  maxLength={LIMITS.text}
                  value={fields.originNotes}
                  aria-describedby={describedBy}
                  onChange={(e) => setFields((f) => ({ ...f, originNotes: e.target.value }))}
                />
              )}
            </Field>
          </Question>
        )}
        <p className="step__text">
          Puedes volver atrás en cualquier momento: lo escrito se conserva. Los campos son opcionales.
        </p>
      </div>
    )
  }

  return (
    <>
      <p className="step__text">
        Una dirección es una manera de actuar que quieres expresar en un área. Puedes crear varias,
        editarlas o no crear ninguna por ahora.
      </p>
      {keptNames.length > 0 && (
        <p className="step__text">Tarjetas que te interesan: {keptNames.join(', ')}.</p>
      )}
      {error && <Alert tone="error">{error}</Alert>}

      {(proposals.length > 0 || keptWithoutArea > 0) && (
        <section aria-labelledby="proposals-title">
          <h2 id="proposals-title" className="direction-list__title">
            Propuestas desde tus tarjetas
          </h2>
          <p className="cards-list__hint">
            Son sugerencias, no direcciones todavía. Tú decides si mantener cada una; después podrás editarla.
          </p>
          {areas.map((area) => {
            const items = proposals.filter((p) => p.areaId === area.id)
            if (items.length === 0) return null
            return (
              <div key={area.id} className="proposals__area">
                <h3 className="proposals__area-title">{area.label}</h3>
                <ul className="direction-list proposals__list">
                  {items.map((p) => (
                    <li key={p.key} className="direction-list__item proposal">
                      <div className="proposal__head" data-initial={p.label.charAt(0).toUpperCase()}>
                        <h4 className="proposal__title">{p.label}</h4>
                      </div>
                      <div className="proposal__actions">
                        <Button onClick={() => keepProposal(p.areaId, p.label)}>
                          Mantener «{p.label}» en {area.label}
                        </Button>
                        <Button variant="secondary" onClick={() => setDismissed((d) => [...d, p.key])}>
                          Ahora no
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          {keptWithoutArea > 0 && (
            <p className="cards-list__hint">
              {keptWithoutArea} tarjeta(s) que te interesan no están relacionadas con ningún área. Para verlas aquí,
              vuelve al paso 2 y marca a qué áreas se relacionan.
            </p>
          )}
        </section>
      )}

      {directions.length === 0 ? (
        <EmptyState title="Aún no hay direcciones">
          <p>Puedes crear una ahora o continuar sin definir ninguna.</p>
        </EmptyState>
      ) : (
        <ul className="direction-list">
          {directions.map((d) => (
            <li key={d.id} className="direction-list__item">
              <h2 className="direction-list__title">{d.label}</h2>
              <p className="cards-list__hint">
                Área: {areas.find((a) => a.id === d.areaId)?.label ?? 'Sin área'}
              </p>
              <div className="group-row__actions">
                <Button variant="secondary" onClick={() => start(d)}>
                  Editar «{d.label}»
                </Button>
                <Button variant="secondary" onClick={() => setPendingDelete(d)}>
                  Eliminar «{d.label}»
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="step__inline-actions">
        <Button onClick={() => start(null)} disabled={areas.length === 0}>
          Nueva dirección
        </Button>
        {areas.length === 0 && (
          <p className="cards-list__hint">Para crear una dirección primero elige al menos un área en el paso 1.</p>
        )}
      </div>

      <Dialog open={pendingDelete !== null} title="¿Eliminar esta dirección?" onClose={() => setPendingDelete(null)}>
        <p>
          Se eliminará «{pendingDelete?.label}».
          {actionCount > 0
            ? ` También se eliminarán ${actionCount} acción(es) vinculada(s).`
            : ' No tiene acciones vinculadas.'}
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPendingDelete(null)}>
            Conservar
          </Button>
          <Button onClick={confirmDelete}>Eliminar dirección</Button>
        </div>
      </Dialog>
    </>
  )
}

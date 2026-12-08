import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { Field } from '../../components/Field'
import { LIMITS } from '../../domain/limits'
import type { Direction } from '../../domain/types'
import { ORIGIN_LABELS, orUnrecorded } from './labels'

type TextKey = 'situation' | 'currentBehavior' | 'privateBarriers' | 'environmentalBarriers' | 'resources'

const QUESTIONS: { key: TextKey | 'examples'; label: string; help: string }[] = [
  { key: 'situation', label: '¿En qué situación te gustaría expresarla?', help: 'Opcional. Piensa en un momento concreto de tu vida cotidiana.' },
  { key: 'currentBehavior', label: '¿Qué haces habitualmente en esa situación?', help: 'Opcional. No hay respuesta correcta ni incorrecta.' },
  { key: 'examples', label: '¿Qué podrías hacer que se parezca a esa dirección?', help: 'Opcional. Escribe acciones pequeñas, de una en una.' },
  { key: 'privateBarriers', label: '¿Qué experiencias internas podrían aparecer?', help: 'Opcional. Pensamientos, emociones o sensaciones. No es necesario revelar nada personal ni afrontar algo difícil.' },
  { key: 'environmentalBarriers', label: '¿Qué condiciones externas pueden facilitarlo o dificultarlo?', help: 'Opcional. Horarios, personas, lugares o recursos.' },
  { key: 'resources', label: '¿Con qué recursos o apoyos cuentas?', help: 'Opcional. Personas, conocimientos o herramientas con los que cuentas.' },
]

// Paso 4: contexto de una dirección. Todo es opcional. Cada cambio se guarda en la sesión,
// así que volver atrás o cambiar de dirección no pierde nada.
export function ContextStep() {
  const { session, dispatch } = useSession()
  const directions = session.directions
  const [selectedId, setSelectedId] = useState<string>(directions[0]?.id ?? '')
  const [question, setQuestion] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [exampleDraft, setExampleDraft] = useState('')

  if (directions.length === 0) {
    return (
      <EmptyState title="Aún no hay direcciones para describir">
        <p>Puedes volver al paso 3 para crear una, o continuar sin definirla.</p>
      </EmptyState>
    )
  }

  const direction: Direction | undefined =
    directions.find((d) => d.id === selectedId) ?? directions[0]
  if (!direction) return null
  const current: Direction = direction

  function update(patch: Partial<Omit<Direction, 'id' | 'createdAt' | 'updatedAt'>>): boolean {
    const result = dispatch({ type: 'direction/update', directionId: current.id, patch })
    setError(result ? result.message : null)
    return result === null
  }

  function addExample() {
    const text = exampleDraft.trim()
    if (text === '') return
    if (text.length > LIMITS.text) {
      setError(`Cada ejemplo puede tener hasta ${LIMITS.text} caracteres.`)
      return
    }
    if (update({ examples: [...current.examples, text] })) setExampleDraft('')
  }

  const reviewing = question === QUESTIONS.length
  const q = QUESTIONS[Math.min(question, QUESTIONS.length - 1)]

  return (
    <div className="context">
      {directions.length > 1 && (
        <Field id="ctx-direction" label="Dirección que describes">
          {({ id, describedBy }) => (
            <select
              id={id}
              value={current.id}
              aria-describedby={describedBy}
              onChange={(e) => {
                setSelectedId(e.target.value)
                setError(null)
              }}
            >
              {directions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      {!reviewing && (
        <section className="question" aria-label={`Pregunta ${question + 1} de ${QUESTIONS.length}`}>
          <p className="question__count">
            Pregunta {question + 1} de {QUESTIONS.length}
          </p>
          {q.key === 'examples' ? (
            <fieldset className="examples">
              <legend className="field__label">{q.label}</legend>
              <p className="field__hint">{q.help}</p>
              <ul className="examples__list">
                {current.examples.map((ex, i) => (
                  <li key={`${i}-${ex}`}>
                    <span>{ex}</span>{' '}
                    <Button
                      variant="secondary"
                      onClick={() => update({ examples: current.examples.filter((_, j) => j !== i) })}
                    >
                      Quitar ejemplo {i + 1}
                    </Button>
                  </li>
                ))}
              </ul>
              <Field id="ctx-example" label="Nuevo ejemplo">
                {({ id, describedBy }) => (
                  <input
                    id={id}
                    type="text"
                    value={exampleDraft}
                    aria-describedby={describedBy}
                    onChange={(e) => setExampleDraft(e.target.value)}
                  />
                )}
              </Field>
              <Button variant="secondary" onClick={addExample}>
                Añadir ejemplo
              </Button>
            </fieldset>
          ) : (
            <Field id={`ctx-${q.key}`} label={q.label} hint={q.help}>
              {({ id, describedBy }) => (
                <textarea
                  id={id}
                  rows={4}
                  maxLength={LIMITS.text}
                  value={current[q.key]}
                  aria-describedby={describedBy}
                  onChange={(e) => update({ [q.key]: e.target.value })}
                />
              )}
            </Field>
          )}
          <div className="question__actions">
            <Button variant="secondary" onClick={() => setQuestion((n) => Math.max(0, n - 1))} disabled={question === 0}>
              Atrás
            </Button>
            <Button onClick={() => setQuestion((n) => n + 1)}>Siguiente</Button>
          </div>
        </section>
      )}

      {reviewing && (
        <section className="review" aria-labelledby="review-title">
          <h2 id="review-title" className="step__subtitle">
            Revisión de «{current.label}»
          </h2>
          <p className="cards-list__hint">
            Área: {session.areas.find((a) => a.id === current.areaId)?.label ?? 'Sin área'}
          </p>
          <dl className="review__list">
            <dt>Qué significa para ti</dt>
            <dd>{orUnrecorded(current.personalDefinition)}</dd>
            <dt>Origen</dt>
            <dd>
              {current.origin.length === 0
                ? 'Sin registrar'
                : current.origin.map((o) => ORIGIN_LABELS[o]).join('; ')}
            </dd>
            <dt>Situación</dt>
            <dd>{orUnrecorded(current.situation)}</dd>
            <dt>Lo que haces habitualmente</dt>
            <dd>{orUnrecorded(current.currentBehavior)}</dd>
            <dt>Ejemplos</dt>
            <dd>
              {current.examples.length === 0 ? (
                'Sin registrar'
              ) : (
                <ul>
                  {current.examples.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              )}
            </dd>
            <dt>Experiencias internas</dt>
            <dd>{orUnrecorded(current.privateBarriers)}</dd>
            <dt>Condiciones externas</dt>
            <dd>{orUnrecorded(current.environmentalBarriers)}</dd>
            <dt>Recursos y apoyos</dt>
            <dd>{orUnrecorded(current.resources)}</dd>
          </dl>
          <p className="field__hint">
            Esta dirección es una propuesta tuya para revisar. No es un diagnóstico ni una meta
            obligatoria.
          </p>
          <div className="question__actions">
            <Button variant="secondary" onClick={() => setQuestion(QUESTIONS.length - 1)}>
              Volver a las preguntas
            </Button>
          </div>
        </section>
      )}
    </div>
  )
}

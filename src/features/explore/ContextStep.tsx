import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { Field } from '../../components/Field'
import { LIMITS } from '../../domain/limits'
import type { Direction } from '../../domain/types'

type TextKey = 'situation' | 'currentBehavior' | 'privateBarriers' | 'environmentalBarriers' | 'resources'

const QUESTIONS: { key: TextKey | 'examples'; label: string; help: string }[] = [
  { key: 'situation', label: '¿En qué situación te gustaría expresarla?', help: 'Opcional. Piensa en un momento concreto de tu vida cotidiana.' },
  { key: 'currentBehavior', label: '¿Qué haces habitualmente en esa situación?', help: 'Opcional. No hay respuesta correcta ni incorrecta.' },
  { key: 'examples', label: '¿Qué podrías hacer que se parezca a esa dirección?', help: 'Opcional. Escribe acciones pequeñas, de una en una.' },
  { key: 'privateBarriers', label: '¿Qué experiencias internas podrían aparecer?', help: 'Opcional. Pensamientos, emociones o sensaciones. No es necesario revelar nada personal ni afrontar algo difícil.' },
  { key: 'environmentalBarriers', label: '¿Qué condiciones externas pueden facilitarlo o dificultarlo?', help: 'Opcional. Horarios, personas, lugares o recursos.' },
  { key: 'resources', label: '¿Con qué recursos o apoyos cuentas?', help: 'Opcional. Personas, conocimientos o herramientas con los que cuentas.' },
]

// Parte del paso 3: contexto de una dirección. Todo es opcional. Cada cambio se guarda en la sesión,
// así que volver atrás o cambiar de dirección no pierde nada.
export function ContextStep() {
  const { session, dispatch } = useSession()
  const directions = session.directions
  const [selectedId, setSelectedId] = useState<string>(directions[0]?.id ?? '')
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

  const deepened = directions.filter(
    (d) =>
      d.situation !== '' ||
      d.currentBehavior !== '' ||
      d.examples.length > 0 ||
      d.privateBarriers !== '' ||
      d.environmentalBarriers !== '' ||
      d.resources !== '',
  ).length

  function renderQuestion(q: (typeof QUESTIONS)[number]) {
    if (q.key === 'examples') {
      return (
        <fieldset className="examples" key={q.key}>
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
      )
    }
    const key = q.key
    return (
      <Field key={key} id={`ctx-${key}`} label={q.label} hint={q.help}>
        {({ id, describedBy }) => (
          <textarea
            id={id}
            rows={3}
            maxLength={LIMITS.text}
            value={current[key]}
            aria-describedby={describedBy}
            onChange={(e) => update({ [key]: e.target.value })}
          />
        )}
      </Field>
    )
  }

  const [main, ...more] = QUESTIONS

  return (
    <div className="context">
      <p className="step__text">
        Esta parte es opcional y sirve para profundizar solo en las direcciones que quieras. Si no
        quieres escribir nada, pulsa «Siguiente». Cada cambio se guarda en la sesión.
      </p>
      {deepened > 3 && (
        <p className="cards-list__hint" role="status">
          Ya has profundizado en {deepened} direcciones. Con dos o tres suele bastar; puedes seguir si
          quieres.
        </p>
      )}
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
      {directions.length === 1 && <p className="cards-list__hint">Dirección: {current.label}</p>}

      {error && <Alert tone="error">{error}</Alert>}

      {renderQuestion(main)}
      <details className="example">
        <summary>Más detalle (opcional)</summary>
        {more.map(renderQuestion)}
      </details>
    </div>
  )
}

import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { Field } from '../../components/Field'
import { LIMITS } from '../../domain/limits'
import type { DomainError } from '../../domain/reducer'
import { newId } from '../../domain/ids'
import { nowIso } from '../../domain/time'
import type { Rating } from '../../domain/types'
import { RadialMap, SimpleAxes } from './RadialMap'
import {
  MAP_MAX_AXES,
  MAP_MIN_RADIAL,
  areaRatings,
  describeValue,
  mapSelection,
  type AreaRating,
} from './mapModel'

const QUESTION =
  'En el periodo que estás considerando, ¿en qué medida sientes que tus acciones se parecieron a la dirección que elegiste en esta área?'

const SCALE = Array.from({ length: LIMITS.rating.max - LIMITS.rating.min + 1 }, (_, i) => i + LIMITS.rating.min)

function formatDate(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeZone }).format(new Date(iso))
  } catch {
    return iso.slice(0, 10)
  }
}

// Paso 4, segunda parte (opcional): mapa subjetivo. Valoraciones personales de 0 a 10 por área.
// No es una escala validada ni una calificación; no hay promedios ni comparaciones.
export function MapStep() {
  const { session, dispatch } = useSession()
  const [chosen, setChosen] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const all = areaRatings(session.areas, session.ratings)
  const shown = mapSelection(all, chosen)

  if (session.areas.length === 0) {
    return (
      <EmptyState title="Aún no hay áreas para valorar">
        <p>Puedes volver al paso 1 para elegir alguna, o continuar sin mapa.</p>
      </EmptyState>
    )
  }

  /** Guarda un cambio en la valoración más reciente del área (o crea una). */
  function save(item: AreaRating, patch: { value?: number | null; context?: string }): DomainError | null {
    const current = item.rating
    const rating: Rating = {
      id: current?.id ?? newId(),
      areaId: item.area.id,
      value: patch.value !== undefined ? patch.value : (current?.value ?? null),
      context: patch.context !== undefined ? patch.context : (current?.context ?? ''),
      recordedAt: nowIso(),
    }
    return dispatch({ type: 'rating/set', rating })
  }

  function onScale(item: AreaRating, raw: string) {
    setError(null)
    if (raw === '') {
      // "Sin valor" quita la valoración existente; no equivale a 0.
      if (item.rating) setError(removeRating(item.rating.id))
      return
    }
    const result = save(item, { value: Number(raw) })
    setError(result ? result.message : null)
  }

  function removeRating(ratingId: string): string | null {
    const result = dispatch({ type: 'rating/remove', ratingId })
    return result ? result.message : null
  }

  function toggleAxis(areaId: string) {
    const current = shown.map((s) => s.area.id)
    const next = current.includes(areaId)
      ? current.filter((id) => id !== areaId)
      : [...current, areaId]
    setChosen(next.slice(0, MAP_MAX_AXES))
  }

  const radial = shown.length >= MAP_MIN_RADIAL

  return (
    <div className="map-step">
      <p className="step__text">{QUESTION}</p>
      <p className="field__hint">
        0 significa «Nada» y 10 significa «Mucho». Valoración personal, no escala validada ni calificación.
        Puedes dejar un área sin valor o pulsar «No registrar»: son respuestas válidas.
      </p>
      {error && <Alert tone="error">{error}</Alert>}

      <ul className="map-list">
        {all.map((item) => (
          <li key={item.area.id} className="map-list__item">
            <h2 className="map-list__title">{item.area.label}</h2>
            <Field id={`rating-${item.area.id}`} label={`Valoración de «${item.area.label}»`}>
              {({ id, describedBy }) => (
                <select
                  id={id}
                  aria-describedby={describedBy}
                  value={item.value === null ? '' : String(item.value)}
                  onChange={(e) => onScale(item, e.target.value)}
                >
                  <option value="">Sin valor</option>
                  {SCALE.map((n) => (
                    <option key={n} value={String(n)}>
                      {n}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <p className="cards-list__hint">
              Estado: {describeValue(item.value, item.rating !== null)}
            </p>
            <Field id={`context-${item.area.id}`} label="Periodo o contexto (opcional)">
              {({ id, describedBy }) => (
                <input
                  id={id}
                  type="text"
                  maxLength={LIMITS.text}
                  value={item.rating?.context ?? ''}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    setError(save(item, { context: e.target.value })?.message ?? null)
                  }}
                />
              )}
            </Field>
            <Button variant="secondary" onClick={() => setError(save(item, { value: null })?.message ?? null)}>
              No registrar
            </Button>
          </li>
        ))}
      </ul>

      {all.length > MAP_MAX_AXES && (
        <fieldset className="map-axes-choice">
          <legend className="field__label">Áreas en el mapa (hasta {MAP_MAX_AXES})</legend>
          <p className="field__hint">
            Se muestran {shown.length} de {all.length} áreas. La lista y la tabla incluyen todas.
          </p>
          {all.map((item) => {
            const checked = shown.some((s) => s.area.id === item.area.id)
            const disabled = !checked && shown.length >= MAP_MAX_AXES
            const inputId = `axis-${item.area.id}`
            return (
              <div key={item.area.id} className="areas__item">
                <input
                  id={inputId}
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => toggleAxis(item.area.id)}
                />
                <label htmlFor={inputId}>{item.area.label}</label>
              </div>
            )
          })}
        </fieldset>
      )}

      {shown.length > 0 && (
        <figure className="map-figure">
          {radial ? <RadialMap axes={shown} /> : <SimpleAxes axes={shown} />}
          <figcaption className="field__hint">
            Mapa de ejes independientes, de 0 a 10. Un punto por valoración registrada; las áreas sin valor no tienen punto.
          </figcaption>
        </figure>
      )}

      <table className="map-table">
        <caption>Valoraciones personales por área</caption>
        <thead>
          <tr>
            <th scope="col">Eje</th>
            <th scope="col">Área</th>
            <th scope="col">Valor</th>
            <th scope="col">Periodo o contexto</th>
            <th scope="col">Fecha</th>
          </tr>
        </thead>
        <tbody>
          {all.map((item) => {
            const position = shown.findIndex((s) => s.area.id === item.area.id)
            return (
              <tr key={item.area.id}>
                <td>{position === -1 ? '—' : position + 1}</td>
                <th scope="row">{item.area.label}</th>
                <td>{describeValue(item.value, item.rating !== null)}</td>
                <td>{item.rating?.context || 'Sin registrar'}</td>
                <td>
                  {item.rating ? formatDate(item.rating.recordedAt, session.timeZone) : 'Sin registrar'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

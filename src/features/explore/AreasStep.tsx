import { useId, useState, type FormEvent } from 'react'
import { INITIAL_AREAS } from '../../content/cards'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { Icon } from '../../components/Icon'
import { Field } from '../../components/Field'
import { dependentsOfArea } from '../../domain/reducer'
import { newId } from '../../domain/ids'
import { LIMITS } from '../../domain/limits'
import type { Area } from '../../domain/types'
import { normalizeText } from './text'
import { AREA_ICONS } from './stepIcons'


// Paso 1: áreas vitales. Ninguna es obligatoria; se pueden añadir áreas propias.
export function AreasStep() {
  const { session, dispatch } = useSession()
  const [error, setError] = useState<string | null>(null)
  const [customLabel, setCustomLabel] = useState('')
  const [pendingRemoval, setPendingRemoval] = useState<Area | null>(null)
  const customId = useId()

  function toggleInitial(area: Area) {
    setError(null)
    const present = session.areas.some((a) => a.id === area.id)
    const result = present
      ? removeArea(area)
      : dispatch({ type: 'area/add', area })
    if (result) setError(result.message)
  }

  function removeArea(area: Area) {
    const deps = dependentsOfArea(session, area.id)
    if (deps.directions > 0 || deps.ratings > 0) {
      setPendingRemoval(area)
      return null
    }
    return dispatch({ type: 'area/remove', areaId: area.id, dependents: 'cancel' })
  }

  function confirmRemoval() {
    if (!pendingRemoval) return
    const result = dispatch({
      type: 'area/remove',
      areaId: pendingRemoval.id,
      dependents: 'delete',
    })
    setPendingRemoval(null)
    setError(result ? result.message : null)
  }

  function addCustom(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const label = customLabel.trim()
    if (label === '') {
      setError('Escribe un nombre para el área.')
      return
    }
    if (label.length > LIMITS.label) {
      setError(`El nombre no puede superar ${LIMITS.label} caracteres.`)
      return
    }
    const key = normalizeText(label)
    if (session.areas.some((a) => normalizeText(a.label) === key)) {
      setError('Ya tienes un área con ese nombre.')
      return
    }
    const result = dispatch({
      type: 'area/add',
      area: { id: newId(), label, custom: true },
    })
    if (result) setError(result.message)
    else setCustomLabel('')
  }

  const dependents = pendingRemoval ? dependentsOfArea(session, pendingRemoval.id) : null

  return (
    <>
      <p className="step__text">
        Marca las áreas que te importan. Puedes elegir ninguna, una o varias, y añadir las tuyas.
        Ninguna área es más importante que otra.
      </p>

      <p className="areas-count" aria-live="polite">
        {session.areas.length === 1 ? '1 área elegida' : `${session.areas.length} áreas elegidas`}
      </p>

      <fieldset className="areas">
        <legend className="visually-hidden">Áreas vitales propuestas</legend>
        <ul className="areas-grid">
          {INITIAL_AREAS.map((area, index) => {
            const checked = session.areas.some((a) => a.id === area.id)
            const inputId = `area-${area.id}`
            return (
              <li key={area.id} className="area-tile">
                <input
                  id={inputId}
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleInitial(area)}
                />
                <label htmlFor={inputId} className="area-tile__face">
                  <span className="area-tile__icon" aria-hidden="true">
                    <Icon name={AREA_ICONS[index] ?? 'propia'} size={34} />
                  </span>
                  <span className="area-tile__name">{area.label}</span>
                  <span className="area-tile__tick" aria-hidden="true">
                    {checked && <Icon name="check" size="1em" strokeWidth={3} />}
                    {checked ? ' Elegida' : 'Elegir'}
                  </span>
                </label>
              </li>
            )
          })}
          {session.areas
            .filter((a) => a.custom)
            .map((area) => {
              const inputId = `area-${area.id}`
              return (
                <li key={area.id} className="area-tile">
                  <input
                    id={inputId}
                    type="checkbox"
                    checked
                    onChange={() => removeArea(area)}
                  />
                  <label htmlFor={inputId} className="area-tile__face">
                    <span className="area-tile__icon" aria-hidden="true">
                      <Icon name="propia" size={34} />
                    </span>
                    <span className="area-tile__name">
                      {area.label} <span className="areas__badge">propia</span>
                    </span>
                    <span className="area-tile__tick" aria-hidden="true">
                      <Icon name="check" size="1em" strokeWidth={3} /> Elegida
                    </span>
                  </label>
                </li>
              )
            })}
        </ul>
      </fieldset>

      <form className="areas__custom" onSubmit={addCustom} noValidate>
        <Field id={customId} label="Área propia" hint="Por ejemplo: Mi barrio, Un proyecto personal.">
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              maxLength={LIMITS.label + 20}
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
            />
          )}
        </Field>
        <Button variant="secondary" type="submit">
          Añadir área
        </Button>
      </form>

      {error && <Alert tone="error">{error}</Alert>}

      <Dialog
        open={pendingRemoval !== null}
        title="¿Eliminar esta área?"
        onClose={() => setPendingRemoval(null)}
      >
        {dependents && (
          <p>
            El área «{pendingRemoval?.label}» tiene {dependents.directions} dirección(es) y{' '}
            {dependents.ratings} valoración(es). Si la eliminas, también se borrarán esos datos
            y sus acciones ({dependents.actions}). Puedes cancelar para conservarlos.
          </p>
        )}
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPendingRemoval(null)}>
            Cancelar
          </Button>
          <Button onClick={confirmRemoval}>Eliminar área y sus datos</Button>
        </div>
      </Dialog>
    </>
  )
}

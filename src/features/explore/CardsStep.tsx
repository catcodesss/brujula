import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { LIBRARY_CARDS } from '../../content/cards'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Icon } from '../../components/Icon'
import type { IconName } from '../../components/icons'
import { Field } from '../../components/Field'
import { newId } from '../../domain/ids'
import { LIMITS } from '../../domain/limits'
import type { SessionCommand } from '../../domain/reducer'
import type { Card, Selection, SelectionStatus } from '../../domain/types'
import { normalizeText } from './text'

const STATUS_LABEL: Record<SelectionStatus, string> = {
  kept: 'Me interesa',
  unsure: 'No estoy seguro',
}

// Íconos decorativos (aria-hidden): el nombre accesible sigue siendo el texto.
const STATUS_ICON: Record<SelectionStatus, IconName> = {
  kept: 'meInteresa',
  unsure: 'noSeguro',
}

interface Inverse {
  /** Comando que deshace el último cambio. */
  command: SessionCommand
}

// Paso 2: biblioteca de tarjetas. Seleccionar no equivale a una dirección definitiva.
export function CardsStep() {
  const { session, dispatch } = useSession()
  const [filter, setFilter] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [undoStack, setUndoStack] = useState<Inverse[]>([])
  const [groupsOpen, setGroupsOpen] = useState(false)
  useEffect(() => {
    if (!groupsOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGroupsOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [groupsOpen])
  const [groupPick, setGroupPick] = useState<string[]>([])
  const [groupLabel, setGroupLabel] = useState('')
  const [renames, setRenames] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState<{ cardId: string; label: string; description: string } | null>(null)
  const [customLabel, setCustomLabel] = useState('')
  const [customDescription, setCustomDescription] = useState('')

  const allCards: Card[] = useMemo(
    () => {
      // Las copias aparecen justo debajo de la tarjeta de la que se duplicaron;
      // las tarjetas propias nuevas van al final.
      const placed = new Set<string>()
      const result: Card[] = []
      for (const base of LIBRARY_CARDS) {
        result.push(base)
        for (const c of session.customCards) {
          if (c.duplicatedFrom === base.id) {
            result.push(c)
            placed.add(c.id)
          }
        }
      }
      for (const c of session.customCards) {
        if (!placed.has(c.id)) result.push(c)
      }
      return result
    },
    [session.customCards],
  )

  const selectionOf = (cardId: string): Selection | undefined =>
    session.selections.find((s) => s.cardId === cardId)

  const labelOf = (cardId: string) =>
    allCards.find((c) => c.id === cardId)?.label ?? 'Tarjeta'

  const needle = normalizeText(filter)
  const visible = allCards.filter((c) => {
    // Las archivadas salen de la biblioteca salvo que ya tengan una selección registrada.
    if (c.archived && !selectionOf(c.id)) return false
    if (needle === '') return true
    return normalizeText(`${c.label} ${c.description}`).includes(needle)
  })

  function run(command: SessionCommand, inverse: SessionCommand | null) {
    const result = dispatch(command)
    if (result) {
      setError(result.message)
      return false
    }
    setError(null)
    if (inverse) setUndoStack((stack) => [...stack.slice(-19), { command: inverse }])
    return true
  }

  function setStatus(card: Card, status: SelectionStatus) {
    const current = selectionOf(card.id)
    if (current?.status === status) {
      // Pulsar el estado activo lo quita: vuelve a la biblioteca sin selección.
      run(
        { type: 'selection/remove', cardId: card.id },
        current
          ? { type: 'selection/set', cardId: card.id, areaIds: current.areaIds, status: current.status }
          : null,
      )
      return
    }
    // Con una sola área, "Me interesa" ya la relaciona: evita marcarla tarjeta por tarjeta.
    const autoAreas =
      status === 'kept' && !current && session.areas.length === 1 ? [session.areas[0].id] : []
    run(
      { type: 'selection/set', cardId: card.id, areaIds: current?.areaIds ?? autoAreas, status },
      current
        ? { type: 'selection/set', cardId: card.id, areaIds: current.areaIds, status: current.status }
        : { type: 'selection/remove', cardId: card.id },
    )
  }

  function undo() {
    const last = undoStack[undoStack.length - 1]
    if (!last) return
    if (run(last.command, null)) setUndoStack((stack) => stack.slice(0, -1))
  }

  function duplicateCard(card: Card) {
    let label = `${card.label} (copia)`
    let n = 2
    while (allCards.some((c) => normalizeText(c.label) === normalizeText(label))) {
      label = `${card.label} (copia ${n})`
      n += 1
    }
    run(
      {
        type: 'card/addCustom',
        card: {
          id: newId(),
          label: label.slice(0, LIMITS.label),
          description: card.description,
          custom: true,
          duplicatedFrom: card.id,
        },
      },
      null,
    )
  }

  function setArchived(card: Card, archived: boolean) {
    run({ type: 'card/setArchived', cardId: card.id, archived }, null)
  }

  function saveEdit() {
    if (!editing) return
    const label = editing.label.trim()
    if (label === '') {
      setError('La tarjeta necesita un nombre.')
      return
    }
    if (label.length > LIMITS.label || editing.description.length > LIMITS.text) {
      setError('El texto supera el límite permitido.')
      return
    }
    const key = normalizeText(label)
    if (allCards.some((c) => c.id !== editing.cardId && normalizeText(c.label) === key)) {
      setError('Ya existe una tarjeta con ese nombre.')
      return
    }
    const ok = run(
      { type: 'card/updateCustom', cardId: editing.cardId, label, description: editing.description.trim() },
      null,
    )
    if (ok) setEditing(null)
  }

  function toggleArea(cardId: string, areaId: string) {
    const current = selectionOf(cardId)
    if (!current) return
    const has = current.areaIds.includes(areaId)
    const areaIds = has
      ? current.areaIds.filter((id) => id !== areaId)
      : [...current.areaIds, areaId]
    run(
      { type: 'selection/set', cardId, areaIds, status: current.status },
      { type: 'selection/set', cardId, areaIds: current.areaIds, status: current.status },
    )
  }

  function toggleAllAreas(cardId: string) {
    const current = selectionOf(cardId)
    if (!current) return
    const all = session.areas.map((a) => a.id)
    const areaIds = current.areaIds.length === all.length ? [] : all
    run(
      { type: 'selection/set', cardId, areaIds, status: current.status },
      { type: 'selection/set', cardId, areaIds: current.areaIds, status: current.status },
    )
  }

  function createGroup() {
    const label = groupLabel.trim()
    if (label === '') {
      setError('Escribe un nombre para el grupo.')
      return
    }
    if (groupPick.length === 0) {
      setError('Elige al menos una tarjeta para el grupo.')
      return
    }
    const ok = run(
      { type: 'group/create', group: { id: newId(), label, cardIds: groupPick } },
      null,
    )
    if (ok) {
      setGroupPick([])
      setGroupLabel('')
    }
  }

  function addCustomCard(event: FormEvent) {
    event.preventDefault()
    const label = customLabel.trim()
    if (label === '') {
      setError('Escribe el nombre de la tarjeta.')
      return
    }
    if (label.length > LIMITS.label || customDescription.length > LIMITS.text) {
      setError('El texto supera el límite permitido.')
      return
    }
    const key = normalizeText(label)
    if (allCards.some((c) => normalizeText(c.label) === key)) {
      setError('Ya existe una tarjeta con ese nombre.')
      return
    }
    const ok = run(
      {
        type: 'card/addCustom',
        card: { id: newId(), label, description: customDescription.trim(), custom: true },
      },
      null,
    )
    if (ok) {
      setCustomLabel('')
      setCustomDescription('')
    }
  }

  const groupable = session.selections

  return (
    <>
      <p className="step__text">
        Elige las tarjetas que resuenan contigo. Son propuestas: puedes editarlas, crear las tuyas
        y cambiar de opinión. Una selección no es una decisión definitiva.
      </p>

      <Field id="card-filter" label="Buscar tarjetas" hint="Filtra por nombre o descripción.">
        {({ id, describedBy }) => (
          <input
            id={id}
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-describedby={describedBy}
          />
        )}
      </Field>

      <div className="cards-toolbar">
        <Button variant="secondary" onClick={undo} disabled={undoStack.length === 0}>
          Deshacer último cambio
        </Button>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {visible.length === 0 && <p className="step__text">No hay tarjetas que coincidan con la búsqueda.</p>}

      <ul className="cards-list">
        {visible.map((card) => {
          const selection = selectionOf(card.id)
          const current = selection?.status
          return (
            <li key={card.id} className="cards-list__item cards-list__item--card">
              <div className="cards-list__left" data-initial={card.label.charAt(0).toUpperCase()}>
              <div className="cards-list__head">
                <h2 className="cards-list__title">
                  {card.label}
                  {card.custom && <span className="areas__badge"> propia</span>}
                  {card.archived && <span className="areas__badge"> archivada</span>}
                </h2>
                <p className="cards-list__desc">{card.description}</p>
              </div>
              <div className="cards-list__actions">
                {!card.custom && (
                  <Button variant="secondary" onClick={() => duplicateCard(card)}>
                    Duplicar «{card.label}»
                  </Button>
                )}
                {card.custom && editing?.cardId !== card.id && (
                  <Button
                    variant="secondary"
                    onClick={() => setEditing({ cardId: card.id, label: card.label, description: card.description })}
                  >
                    Editar «{card.label}»
                  </Button>
                )}
                {card.custom && (
                  <Button variant="secondary" onClick={() => setArchived(card, !card.archived)}>
                    {card.archived ? `Restaurar «${card.label}»` : `Archivar «${card.label}»`}
                  </Button>
                )}
              </div>
              </div>
              <div className="cards-list__right">
              <p className="cards-list__question">¿Qué tanto resuena contigo?</p>
              <div className="cards-list__statuses" role="group" aria-label={`Estado de ${card.label}`}>
                {(['kept', 'unsure'] as SelectionStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`status-btn status-btn--${status}`}
                    aria-pressed={current === status}
                    onClick={() => setStatus(card, status)}
                  >
                    <span className="status-btn__icon" aria-hidden="true">
                      <Icon name={STATUS_ICON[status]} size={22} />
                    </span>
                    {STATUS_LABEL[status]}
                  </button>
                ))}
              </div>
              {card.custom && editing?.cardId === card.id && (
                <div className="cards-list__edit">
                  <Field id={`edit-label-${card.id}`} label="Nombre de la tarjeta">
                    {({ id, describedBy }) => (
                      <input
                        id={id}
                        type="text"
                        value={editing.label}
                        maxLength={LIMITS.label + 20}
                        onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                        aria-describedby={describedBy}
                      />
                    )}
                  </Field>
                  <Field id={`edit-desc-${card.id}`} label="Descripción">
                    {({ id, describedBy }) => (
                      <textarea
                        id={id}
                        value={editing.description}
                        onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                        aria-describedby={describedBy}
                      />
                    )}
                  </Field>
                  <div className="cards-list__actions">
                    <Button onClick={saveEdit}>Guardar cambios</Button>
                    <Button variant="secondary" onClick={() => setEditing(null)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}
              {selection && (
                <div className="cards-list__areas">
                  <p className="cards-list__question">
                    ¿En qué parte de tu vida te gustaría vivirlo?{' '}
                    <span className="cards-list__optional">Opcional · toca las que quieras</span>
                  </p>
                  {session.areas.length === 0 && (
                    <p className="cards-list__hint">Añade áreas en el paso 1 para relacionarlas.</p>
                  )}
                  {session.areas.length > 0 && (
                    <div className="area-chips">
                      <button
                        type="button"
                        className="area-chip area-chip--all"
                        aria-pressed={selection.areaIds.length === session.areas.length}
                        onClick={() => toggleAllAreas(card.id)}
                      >
                        <Icon name="todas" size="1.1em" /> En todas
                      </button>
                      {session.areas.map((area) => {
                        const inputId = `${card.id}-${area.id}`
                        return (
                          <span key={area.id} className="area-chip">
                            <input
                              id={inputId}
                              type="checkbox"
                              checked={selection.areaIds.includes(area.id)}
                              onChange={() => toggleArea(card.id, area.id)}
                            />
                            <label htmlFor={inputId}>{area.label}</label>
                          </span>
                        )
                      })}
                    </div>
                  )}
                  {session.areas.length > 0 && (
                    <p className="cards-list__hint">
                      {selection.areaIds.length === 0
                        ? 'Si no eliges ninguna, la tarjeta no queda ligada a un área.'
                        : `Elegiste ${selection.areaIds.length} de ${session.areas.length} áreas.`}
                    </p>
                  )}
                  {session.groups.length > 0 && (
                    <div className="field">
                      <label className="field__label" htmlFor={`${card.id}-group`}>
                        Grupo
                      </label>
                      <select
                        id={`${card.id}-group`}
                        value={selection.groupId ?? ''}
                        onChange={(e) =>
                          run(
                            {
                              type: 'group/assign',
                              cardId: card.id,
                              groupId: e.target.value === '' ? null : e.target.value,
                            },
                            {
                              type: 'group/assign',
                              cardId: card.id,
                              groupId: selection.groupId,
                            },
                          )
                        }
                      >
                        <option value="">Sin grupo</option>
                        {session.groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
              </div>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        className="groups-tab"
        aria-expanded={groupsOpen}
        aria-controls="groups-panel"
        onClick={() => setGroupsOpen((open) => !open)}
      >
        Agrupar tarjetas
      </button>
      <aside
        id="groups-panel"
        className="groups-drawer"
        aria-labelledby="groups-title"
        hidden={!groupsOpen}
      >
        <div className="groups-drawer__head">
          <h2 id="groups-title" className="step__subtitle">
            Agrupar tarjetas
          </h2>
          <button
            type="button"
            className="groups-drawer__close"
            aria-label="Cerrar panel de grupos"
            onClick={() => setGroupsOpen(false)}
          >
            <Icon name="cerrar" size={20} />
          </button>
        </div>
        <p className="cards-list__hint">
          Los grupos son opcionales. Desagrupar no borra tarjetas.
        </p>
        {groupable.length >= 1 && (
          <fieldset className="areas">
            <legend>Tarjetas para el nuevo grupo</legend>
            {groupable.map((s) => {
              const inputId = `pick-${s.cardId}`
              return (
                <div key={s.cardId} className="areas__item">
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={groupPick.includes(s.cardId)}
                    onChange={() =>
                      setGroupPick((picked) =>
                        picked.includes(s.cardId)
                          ? picked.filter((id) => id !== s.cardId)
                          : [...picked, s.cardId],
                      )
                    }
                  />
                  <label htmlFor={inputId}>{labelOf(s.cardId)}</label>
                </div>
              )
            })}
            <Field id="group-label" label="Nombre del grupo">
              {({ id, describedBy }) => (
                <input
                  id={id}
                  type="text"
                  value={groupLabel}
                  maxLength={LIMITS.label + 20}
                  onChange={(e) => setGroupLabel(e.target.value)}
                  aria-describedby={describedBy}
                />
              )}
            </Field>
            <Button variant="secondary" onClick={createGroup}>
              Crear grupo con las seleccionadas
            </Button>
          </fieldset>
        )}

        {session.groups.map((g) => (
          <div key={g.id} className="group-row">
            <h3 className="group-row__title">{g.label}</h3>
            <p className="cards-list__hint">
              {g.cardIds.map((id) => labelOf(id)).join(', ') || 'Sin tarjetas'}
            </p>
            <div className="group-row__actions">
              <input
                type="text"
                aria-label={`Nuevo nombre para ${g.label}`}
                value={renames[g.id] ?? g.label}
                onChange={(e) => setRenames((r) => ({ ...r, [g.id]: e.target.value }))}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  run(
                    { type: 'group/rename', groupId: g.id, label: renames[g.id] ?? g.label },
                    null,
                  )
                }
              >
                Renombrar grupo
              </Button>
              <Button
                variant="secondary"
                onClick={() => run({ type: 'group/delete', groupId: g.id }, null)}
              >
                Desagrupar
              </Button>
            </div>
          </div>
        ))}
      </aside>

      <section className="cards-section" aria-labelledby="custom-card-title">
        <h2 id="custom-card-title" className="step__subtitle">
          Crear una tarjeta propia
        </h2>
        <form onSubmit={addCustomCard} noValidate>
          <Field id="custom-card-label" label="Nombre de la tarjeta">
            {({ id, describedBy }) => (
              <input
                id={id}
                type="text"
                value={customLabel}
                maxLength={LIMITS.label + 20}
                onChange={(e) => setCustomLabel(e.target.value)}
                aria-describedby={describedBy}
              />
            )}
          </Field>
          <Field id="custom-card-desc" label="Descripción (opcional)">
            {({ id, describedBy }) => (
              <textarea
                id={id}
                rows={2}
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                aria-describedby={describedBy}
              />
            )}
          </Field>
          <Button variant="secondary" type="submit">
            Añadir tarjeta propia
          </Button>
        </form>
      </section>
    </>
  )
}

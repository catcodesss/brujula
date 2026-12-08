import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { Field } from '../../components/Field'
import { newId } from '../../domain/ids'
import { LIMITS } from '../../domain/limits'
import { notesOf } from '../../domain/session'
import { nowIso } from '../../domain/time'
import { CLINICAL_NOTE_KINDS, type ClinicalNote, type ClinicalNoteKind } from '../../domain/types'
import { NOTE_KIND_LABELS } from '../../export/document'

const SOURCE_TEXT = 'Fuente: nota profesional. No es autorreporte de la persona.'

// Notas profesionales (Fase 9), separadas del autorreporte.
// Editar una nota solo cambia `clinicalNotes`; áreas, direcciones, acciones y valoraciones no se tocan.
export function NotesPanel() {
  const { session, dispatch } = useSession()
  const notes = notesOf(session)
  const [editing, setEditing] = useState<null | 'new' | string>(null)
  const [kind, setKind] = useState<ClinicalNoteKind>('observation')
  const [directionId, setDirectionId] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<ClinicalNote | null>(null)

  function directionLabel(id: string | undefined): string | null {
    if (id === undefined) return null
    return session.directions.find((d) => d.id === id)?.label ?? 'Dirección eliminada'
  }

  function startNew() {
    setError(null)
    setEditing('new')
    setKind('observation')
    setDirectionId('')
    setBody('')
  }

  function startEdit(note: ClinicalNote) {
    setError(null)
    setEditing(note.id)
    setKind(note.kind)
    setDirectionId(note.directionId ?? '')
    setBody(note.body)
  }

  function cancel() {
    setEditing(null)
    setError(null)
  }

  function save() {
    setError(null)
    const now = nowIso()
    const trimmed = body.trim()
    if (trimmed === '') {
      setError('La nota necesita texto.')
      return
    }
    if (trimmed.length > LIMITS.text) {
      setError(`La nota puede tener hasta ${LIMITS.text} caracteres.`)
      return
    }
    const result =
      editing === 'new'
        ? dispatch({
            type: 'note/add',
            note: {
              id: newId(),
              sessionId: session.id,
              kind,
              body: trimmed,
              createdAt: now,
              updatedAt: now,
              ...(directionId ? { directionId } : {}),
            },
          })
        : dispatch({
            type: 'note/update',
            noteId: editing as string,
            patch: { kind, body: trimmed, directionId: directionId || null },
          })
    if (result) {
      setError(result.message)
      return
    }
    setEditing(null)
  }

  function confirmDelete() {
    if (!pendingDelete) return
    const result = dispatch({ type: 'note/remove', noteId: pendingDelete.id })
    setPendingDelete(null)
    setError(result ? result.message : null)
  }

  return (
    <section className="pro-panel pro-panel--notes" aria-labelledby="notes-title">
      <h2 id="notes-title" className="pro-panel__title">
        Notas profesionales
      </h2>
      <p className="pro-panel__source">{SOURCE_TEXT}</p>
      <Alert tone="warning">
        Cualquier persona con acceso a este navegador podría ver estas notas. No aparecen en la exportación
        para consultante.
      </Alert>

      {error && <Alert tone="error">{error}</Alert>}

      {notes.length === 0 && editing === null && (
        <p className="cards-list__hint">Todavía no hay notas profesionales en esta sesión.</p>
      )}

      <ul className="note-list">
        {notes.map((note) => (
          <li key={note.id} className="note-list__item">
            <p className="note-list__meta">
              <strong>{NOTE_KIND_LABELS[note.kind]}</strong>
              {directionLabel(note.directionId) ? ` · ${directionLabel(note.directionId)}` : ''}
              {' · '}
              {new Date(note.updatedAt).toLocaleString('es')}
            </p>
            <p className="note-list__body">{note.body}</p>
            <div className="group-row__actions">
              <Button variant="secondary" onClick={() => startEdit(note)} disabled={editing !== null}>
                Editar nota
              </Button>
              <Button variant="secondary" onClick={() => setPendingDelete(note)}>
                Eliminar nota
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {editing === null ? (
        <Button onClick={startNew}>Añadir nota profesional</Button>
      ) : (
        <form
          className="note-form"
          aria-label={editing === 'new' ? 'Nueva nota' : 'Editar nota'}
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <Field id="note-kind" label="Tipo de nota">
            {({ id, describedBy }) => (
              <select
                id={id}
                aria-describedby={describedBy}
                value={kind}
                onChange={(e) => setKind(e.target.value as ClinicalNoteKind)}
              >
                {CLINICAL_NOTE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {NOTE_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field id="note-direction" label="Vincular a una dirección" hint="Opcional.">
            {({ id, describedBy }) => (
              <select
                id={id}
                aria-describedby={describedBy}
                value={directionId}
                onChange={(e) => setDirectionId(e.target.value)}
              >
                <option value="">Sin vincular a una dirección</option>
                {session.directions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field id="note-body" label="Texto de la nota" hint={`Hasta ${LIMITS.text} caracteres.`}>
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                rows={4}
                maxLength={LIMITS.text}
                value={body}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                onChange={(e) => setBody(e.target.value)}
              />
            )}
          </Field>
          <div className="question__actions">
            <Button variant="secondary" onClick={cancel}>
              Cancelar
            </Button>
            <Button type="submit">{editing === 'new' ? 'Guardar nota' : 'Guardar cambios'}</Button>
          </div>
        </form>
      )}

      <Dialog open={pendingDelete !== null} title="¿Eliminar esta nota?" onClose={() => setPendingDelete(null)}>
        <p>La nota se eliminará de esta sesión. Los datos reportados por la persona no cambian.</p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPendingDelete(null)}>
            Conservar
          </Button>
          <Button onClick={confirmDelete}>Eliminar nota</Button>
        </div>
      </Dialog>
    </section>
  )
}

import type { ReactNode } from 'react'

export interface FieldIds {
  id: string
  describedBy?: string
  invalid: boolean
}

interface FieldProps {
  id: string
  label: string
  hint?: string
  error?: string
  // El control recibe los ids ya enlazados (label, hint y error).
  children: (ids: FieldIds) => ReactNode
}

// Etiqueta asociada por for/id, pista y error vinculados con aria-describedby.
export function Field({ id, label, hint, error, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      {hint && (
        <p id={hintId} className="field__hint">
          {hint}
        </p>
      )}
      {children({ id, describedBy, invalid: Boolean(error) })}
      {error && (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  )
}

// Errores de almacenamiento visibles para la interfaz (Fase 3).
export type StorageErrorKind =
  | 'quota' // el navegador no tiene espacio
  | 'blocked' // el navegador bloquea el almacenamiento
  | 'unavailable' // no hay IndexedDB o la base no se puede abrir
  | 'conflict' // otra pestaña cambió la sesión
  | 'no_consent' // se intentó escribir sin consentimiento
  | 'invalid' // el dato no cumple el modelo
  | 'unknown'

export class StorageError extends Error {
  readonly kind: StorageErrorKind

  constructor(kind: StorageErrorKind, message: string) {
    super(message)
    this.name = 'StorageError'
    this.kind = kind
  }
}

function errorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    const name = (error as { name: unknown }).name
    return typeof name === 'string' ? name : ''
  }
  return ''
}

/** Convierte cualquier fallo de IndexedDB en un StorageError con mensaje en español. */
export function mapStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error
  switch (errorName(error)) {
    case 'QuotaExceededError':
      return new StorageError(
        'quota',
        'No hay espacio suficiente en este navegador. Tu información sigue en pantalla.',
      )
    case 'SecurityError':
      return new StorageError(
        'blocked',
        'El navegador bloquea el almacenamiento local. Tu información sigue en pantalla.',
      )
    case 'InvalidStateError':
      return new StorageError('unavailable', 'El almacenamiento local no está disponible ahora.')
    default:
      return new StorageError('unknown', 'No se pudo completar la operación de almacenamiento.')
  }
}

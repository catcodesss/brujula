import { useSession } from '../../app/useSession'
import { ConsentChoice } from '../privacy/ConsentChoice'
import { SaveBar } from './SaveBar'

// Cuadro desplegable (cerrado por defecto) con la elección de guardado y el estado de guardado.
// El resumen siempre muestra dónde queda el trabajo, para que el dato siga siendo visible sin
// ocupar la pantalla de inicio del recorrido.
export function StorageDisclosure() {
  const { consent, hasUnsavedChanges } = useSession()
  const status =
    consent === 'save-on-device'
      ? hasUnsavedChanges
        ? 'guardando en este navegador · hay cambios sin guardar'
        : 'guardando en este navegador'
      : 'sin guardar (solo en esta pantalla)'

  return (
    <details className="storage-details">
      <summary>
        <span className="storage-details__title">Dónde queda tu trabajo</span>
        <span className="storage-details__status">{status}</span>
      </summary>
      <div className="storage-details__body">
        <ConsentChoice />
        <SaveBar />
      </div>
    </details>
  )
}

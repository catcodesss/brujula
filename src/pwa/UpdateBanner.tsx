import { useEffect, useState } from 'react'
import { useSession } from '../app/useSession'
import { Button } from '../components/Button'
import { applyUpdate, UPDATE_READY_EVENT } from './serviceWorker'

// Aviso visible de nueva versión. No recarga por su cuenta.
// Si hay cambios sin guardar, no ofrece actualizar: recargar los perdería.
export function UpdateBanner() {
  const { hasUnsavedChanges } = useSession()
  const [ready, setReady] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const onReady = () => setReady(true)
    window.addEventListener(UPDATE_READY_EVENT, onReady)
    return () => window.removeEventListener(UPDATE_READY_EVENT, onReady)
  }, [])

  if (!ready || dismissed) return null

  return (
    <div className="update-banner" role="status" aria-live="polite">
      <p>
        Hay una versión nueva de Brújula.{' '}
        {hasUnsavedChanges
          ? 'Tienes cambios sin guardar: guárdalos antes de actualizar, porque la actualización recarga la página.'
          : 'Actualizar recarga la página. Tu sesión guardada no se borra.'}
      </p>
      <div className="update-banner__actions">
        <Button onClick={applyUpdate} disabled={hasUnsavedChanges}>
          Actualizar ahora
        </Button>
        <Button variant="secondary" onClick={() => setDismissed(true)}>
          Más tarde
        </Button>
      </div>
    </div>
  )
}

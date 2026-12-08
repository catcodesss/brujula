import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'

// Estado de guardado visible en todo momento: qué se guarda, dónde y cómo cambiarlo.
export function SaveBar() {
  const { consent, hasSavedCopy, hasUnsavedChanges, storageError, saveNow, revokeConsent, deleteLocalCopy } =
    useSession()
  const [saving, setSaving] = useState(false)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function onSave() {
    setSaving(true)
    setMessage(null)
    const ok = await saveNow()
    setSaving(false)
    setMessage(ok ? 'Sesión guardada en este navegador.' : null)
  }

  async function onRevoke(deleteCopy: boolean) {
    setRevokeOpen(false)
    await revokeConsent()
    if (deleteCopy) await deleteLocalCopy()
    setMessage(
      deleteCopy
        ? 'Dejaste de guardar y borraste la copia de este navegador. La sesión sigue en pantalla.'
        : 'Dejaste de guardar. La sesión sigue en pantalla; la copia que ya existía sigue en este navegador.',
    )
  }

  return (
    <section className="save-bar" aria-labelledby="save-bar-title">
      <h2 id="save-bar-title" className="save-bar__title">
        Guardado
      </h2>
      {consent === 'save-on-device' ? (
        <p className="save-bar__status">
          {hasUnsavedChanges
            ? 'Hay cambios sin guardar en este navegador.'
            : hasSavedCopy
              ? 'Todo está guardado en este navegador.'
              : 'Aún no hay copia guardada. Guardar es una acción tuya.'}
        </p>
      ) : (
        <p className="save-bar__status">
          Usando sin guardar: la sesión solo existe en esta pantalla. Si recargas o cierras la
          pestaña, puedes perder los datos.
        </p>
      )}

      <div className="save-bar__actions">
        {consent === 'save-on-device' && (
          <Button onClick={onSave} disabled={saving || !hasUnsavedChanges}>
            Guardar en este dispositivo
          </Button>
        )}
        {consent === 'save-on-device' && (
          <Button variant="secondary" onClick={() => setRevokeOpen(true)}>
            Dejar de guardar en este navegador
          </Button>
        )}
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {storageError && <Alert tone="error">{storageError}</Alert>}

      <Dialog open={revokeOpen} title="¿Dejar de guardar en este navegador?" onClose={() => setRevokeOpen(false)}>
        <p>
          La sesión seguirá en pantalla. Puedes borrar también la copia que ya existe en este
          navegador. Si ya hubo copias en otros dispositivos o en respaldos del navegador, esta
          acción no las elimina.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => onRevoke(false)}>
            Dejar de guardar, conservar la copia
          </Button>
          <Button onClick={() => onRevoke(true)}>Dejar de guardar y borrar la copia</Button>
        </div>
      </Dialog>
    </section>
  )
}

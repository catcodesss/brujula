import { useId, useState } from 'react'
import { useSession } from '../../app/useSession'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import type { ConsentChoice as Choice } from '../../storage/consent'

// Elección explícita antes del ejercicio. Predeterminada: "Usar sin guardar".
export function ConsentChoice({ onDone }: { onDone?: () => void }) {
  const { consent, chooseConsent } = useSession()
  const [choice, setChoice] = useState<Choice>(consent)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const groupName = useId()

  async function confirm() {
    setBusy(true)
    const ok = await chooseConsent(choice)
    setBusy(false)
    setFailed(!ok)
    if (ok) onDone?.()
  }

  return (
    <fieldset className="consent">
      <legend className="consent__legend">¿Dónde quieres que quede tu trabajo?</legend>
      <div className="consent__option">
        <input
          type="radio"
          id={`${groupName}-session`}
          name={groupName}
          value="session-only"
          checked={choice === 'session-only'}
          onChange={() => setChoice('session-only')}
        />
        <label htmlFor={`${groupName}-session`}>
          <strong>Usar sin guardar</strong> (predeterminada). La sesión solo existe mientras
          mantienes esta pestaña abierta. Si cierras o recargas, puedes perder los datos.
        </label>
      </div>
      <div className="consent__option">
        <input
          type="radio"
          id={`${groupName}-save`}
          name={groupName}
          value="save-on-device"
          checked={choice === 'save-on-device'}
          onChange={() => setChoice('save-on-device')}
        />
        <label htmlFor={`${groupName}-save`}>
          <strong>Guardar en este navegador</strong>. Se usa IndexedDB, que <strong>no cifra</strong>{' '}
          la información. Otras personas que usen este mismo dispositivo o perfil podrían acceder
          a ella. Puedes borrarla en Privacidad en cualquier momento.
        </label>
      </div>
      {choice === 'save-on-device' && (
        <div className="consent__actions">
          <Button variant="primary" onClick={confirm} disabled={busy || consent === 'save-on-device'}>
            {consent === 'save-on-device' ? 'Ya está activado' : 'Confirmar esta elección'}
          </Button>
        </div>
      )}
      {choice === 'session-only' && consent !== 'session-only' && (
        <div className="consent__actions">
          <Button variant="secondary" onClick={confirm} disabled={busy}>
            Usar sin guardar
          </Button>
        </div>
      )}
      {failed && <Alert tone="error">No se pudo guardar tu elección en este navegador.</Alert>}
    </fieldset>
  )
}

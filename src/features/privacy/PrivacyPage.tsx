import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { usePageTitle } from '../../app/usePageTitle'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { ConsentChoice } from './ConsentChoice'

// Describe el flujo real. No promete cifrado, anonimato ni borrado de copias externas.
export function PrivacyPage() {
  usePageTitle('Privacidad')
  const { purgeAll, storageError } = useSession()
  const [purgeOpen, setPurgeOpen] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  async function purge() {
    setPurgeOpen(false)
    const ok = await purgeAll()
    setResult(
      ok
        ? 'Borramos las sesiones, revisiones y la elección de guardado de este navegador, y verificamos que no queda nada.'
        : 'No pudimos verificar el borrado. Vuelve a intentarlo.',
    )
  }

  return (
    <section className="page container">
      <h1 className="page__title">Privacidad</h1>
      <div className="page__text">
        <p>
          Brújula funciona en tu navegador. No hay cuentas, no enviamos tus respuestas a ningún
          servidor y no usamos telemetría ni anuncios.
        </p>
        <ul>
          <li>
            <strong>Usar sin guardar</strong> (predeterminado): la sesión solo existe en esta
            pantalla. Si recargas o cierras la pestaña, puedes perder los datos.
          </li>
          <li>
            <strong>Guardar en este navegador</strong>: se usa IndexedDB. Esa base <strong>no
            cifra</strong> la información; otras personas que usen este mismo dispositivo o perfil
            podrían acceder a ella.
          </li>
          <li>
            Exportar y borrar son siempre gratuitos. Borrar no requiere pagar ni tener cuenta.
          </li>
        </ul>
        <p>
          Una exportación que ya descargaste no puede revocarse desde Brújula. Borrar aquí no
          elimina copias de respaldo del navegador o del sistema.
        </p>
      </div>

      <h2 className="step__subtitle">Elección de guardado</h2>
      <ConsentChoice />

      <h2 className="step__subtitle">Borrar datos de este navegador</h2>
      <p className="page__text">
        Borra todas las sesiones, revisiones y la elección de guardado. Después verificamos que no
        queda nada. La sesión que tengas abierta en pantalla no se borra.
      </p>
      <Button variant="secondary" onClick={() => setPurgeOpen(true)}>
        Borrar todo lo guardado en este navegador
      </Button>
      {result && <Alert tone="info">{result}</Alert>}
      {storageError && <Alert tone="error">{storageError}</Alert>}

      <Dialog open={purgeOpen} title="¿Borrar todo lo guardado?" onClose={() => setPurgeOpen(false)}>
        <p>Se borrarán todas las sesiones guardadas en este navegador. No se puede deshacer.</p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setPurgeOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={purge}>Borrar todo</Button>
        </div>
      </Dialog>
    </section>
  )
}

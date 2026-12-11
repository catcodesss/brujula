import { useState } from 'react'
import { useSession } from '../../app/useSession'
import { duplicateSession } from '../../domain/duplicate'
import { nowIso } from '../../domain/time'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'

// Cierre de sesión: deja los datos como están hasta hoy y los bloquea para edición.
// Reabrir es siempre posible; la siguiente sesión puede empezar desde una copia.
export function FinishSession() {
  const { session, dispatch, importSession, isDemo } = useSession()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const finished = session.status === 'completed'

  function finish() {
    const err = dispatch({ type: 'session/setStatus', status: 'completed' })
    setError(err ? err.message : null)
    setOpen(false)
  }

  function reopen() {
    const err = dispatch({ type: 'session/setStatus', status: 'draft' })
    setError(err ? err.message : null)
  }

  function startFollowUp() {
    // Copia con IDs nuevos y estado borrador. La sesión finalizada no se modifica.
    importSession(duplicateSession(session, nowIso()))
  }

  if (isDemo) return null

  return (
    <section className="finish-box" aria-labelledby="finish-title">
      <h2 id="finish-title">{finished ? 'Sesión finalizada' : 'Cerrar esta sesión'}</h2>
      {finished ? (
        <>
          <Alert tone="info">
            Esta sesión quedó finalizada: los datos están en modo de solo lectura. Recuerda guardar
            si quieres conservar este cierre en el navegador.
          </Alert>
          <div className="step__actions">
            <Button onClick={startFollowUp}>Empezar sesión de seguimiento (copia)</Button>
            <Button variant="secondary" onClick={reopen}>
              Reabrir para editar
            </Button>
          </div>
        </>
      ) : (
        <>
          <p>
            Cuando termines de trabajar esta sesión, puedes finalizarla. Quedará como registro de
            lo que la persona reportó hasta hoy y no se podrá editar por error. Podrás reabrirla o
            crear una copia para la próxima sesión.
          </p>
          <div className="step__actions">
            <Button onClick={() => setOpen(true)}>Finalizar sesión</Button>
          </div>
        </>
      )}
      {error && <Alert tone="error">{error}</Alert>}

      <Dialog open={open} title="¿Finalizar esta sesión?" onClose={() => setOpen(false)}>
        <p>
          Los datos de hoy quedarán en solo lectura. No se borra nada. Puedes reabrirla cuando
          quieras o empezar una sesión de seguimiento a partir de una copia.
        </p>
        <div className="dialog__actions">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Seguir editando
          </Button>
          <Button onClick={finish}>Sí, finalizar</Button>
        </div>
      </Dialog>
    </section>
  )
}

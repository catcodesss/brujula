import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../app/useSession'
import { usePageTitle } from '../../app/usePageTitle'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { StepLayout } from '../../components/StepLayout'
import { AreasStep } from './AreasStep'
import { CardsStep } from './CardsStep'
import { ContextStep } from './ContextStep'
import { DirectionsStep } from './DirectionsStep'
import { ActionsStep } from './ActionsStep'
import { MapStep } from './MapStep'
import { FinishSession } from './FinishSession'
import { StorageDisclosure } from './StorageDisclosure'
import { SummaryStep } from './SummaryStep'
import { STEP_NAV } from './stepIcons'

const TOTAL_STEPS = 5
const LAST_REACHABLE_STEP = 5

const STEP_TITLES: Record<number, string> = {
  1: 'Explora lo que te importa',
  2: 'Elige tarjetas que resuenen contigo',
  3: 'Define una dirección',
  4: 'Planea acciones pequeñas',
  5: 'Mi brújula personal',
}

// Flujo /explorar. Pasos 1–5: áreas, tarjetas, dirección (con su contexto opcional), planear
// (acciones y valoración opcional) y resumen/exportación. El contexto y el mapa ya no son pasos
// aparte: viven dentro del 3 y del 4 para acortar el recorrido.
export function ExplorePage() {
  usePageTitle('Explorar')
  const { session, setStep, hasUnsavedChanges } = useSession()
  const locked = session.status === 'completed'
  const navigate = useNavigate()
  const [exitOpen, setExitOpen] = useState(false)
  const [editingDirection, setEditingDirection] = useState(false)
  // No hay pantalla previa: al entrar se muestra directamente el paso 1 (las sesiones nuevas
  // empiezan en step 0, que aquí equivale al paso 1).
  const step = Math.min(Math.max(session.step, 1), LAST_REACHABLE_STEP)

  function exit() {
    if (hasUnsavedChanges) setExitOpen(true)
    else navigate('/')
  }

  const exitButton = (
    <Button variant="secondary" onClick={exit}>
      Salir
    </Button>
  )

  const back = () => setStep(step - 1)
  const forward = () => setStep(step + 1)

  return (
    <div className="container explore">
      <StorageDisclosure />
      <StepLayout
        stepKey={`step-${step}`}
        current={step}
        total={TOTAL_STEPS}
        nav={STEP_NAV}
        onNavigate={editingDirection ? undefined : setStep}
        title={STEP_TITLES[step]}
        actions={
          <>
            {!(step === 3 && editingDirection) && (
              <>
                <Button variant="secondary" onClick={back}>
                  Atrás
                </Button>
                {step < LAST_REACHABLE_STEP && (
                  <>
                    <Button variant="secondary" onClick={forward}>
                      Omitir este paso
                    </Button>
                    <Button onClick={forward}>Siguiente</Button>
                  </>
                )}
                {step === LAST_REACHABLE_STEP && (
                  <Link className="btn btn--primary" to="/historial">
                    Ver historial
                  </Link>
                )}
              </>
            )}
            {exitButton}
          </>
        }
      >
        <fieldset className="lock-fieldset" disabled={locked}>
          {step === 1 && <AreasStep />}
          {step === 2 && <CardsStep />}
          {step === 3 && (
            <>
              <DirectionsStep onEditingChange={setEditingDirection} />
              {!editingDirection && session.directions.length > 0 && (
                <section className="step__block" aria-labelledby="ctx-block-title">
                  <h2 id="ctx-block-title" className="step__subtitle">
                    Contexto de tus direcciones (opcional)
                  </h2>
                  <ContextStep />
                </section>
              )}
            </>
          )}
          {step === 4 && (
            <>
              <ActionsStep />
              <section className="step__block" aria-labelledby="map-block-title">
                <h2 id="map-block-title" className="step__subtitle">
                  Valoración por área (opcional)
                </h2>
                <details className="map-details">
                  <summary>Mostrar el mapa subjetivo</summary>
                  <MapStep />
                </details>
              </section>
            </>
          )}
          {step === LAST_REACHABLE_STEP && <SummaryStep />}
        </fieldset>
        {step === LAST_REACHABLE_STEP && <FinishSession />}
        {locked && step !== LAST_REACHABLE_STEP && (
          <p role="status">Sesión finalizada: solo lectura. Para reabrirla, ve al paso 5.</p>
        )}
      </StepLayout>

      <ExitDialog open={exitOpen} onClose={() => setExitOpen(false)} onExit={() => navigate('/')} />
    </div>
  )
}

function ExitDialog({
  open,
  onClose,
  onExit,
}: {
  open: boolean
  onClose: () => void
  onExit: () => void
}) {
  return (
    <Dialog open={open} title="¿Salir sin guardar?" onClose={onClose}>
      <p>
        Hay cambios que no están guardados en este navegador. Si sales ahora, se perderán al cerrar la
        pantalla. Puedes quedarte y guardarlos.
      </p>
      <div className="dialog__actions">
        <Button variant="secondary" onClick={onClose}>
          Seguir aquí
        </Button>
        <Button onClick={onExit}>Salir sin guardar</Button>
      </div>
    </Dialog>
  )
}

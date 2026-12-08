import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../app/useSession'
import { usePageTitle } from '../../app/usePageTitle'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { StepLayout } from '../../components/StepLayout'
import { ConsentChoice } from '../privacy/ConsentChoice'
import { AreasStep } from './AreasStep'
import { CardsStep } from './CardsStep'
import { ContextStep } from './ContextStep'
import { DirectionsStep } from './DirectionsStep'
import { SaveBar } from './SaveBar'

const TOTAL_STEPS = 7
const LAST_REACHABLE_STEP = 4

const STEP_TITLES: Record<number, string> = {
  1: 'Explora lo que te importa',
  2: 'Elige tarjetas que resuenen contigo',
  3: 'Define una dirección',
  4: 'Describe el contexto',
}

// Flujo /explorar. Pasos 1–4 implementados; 5–7 llegarán en fases posteriores.
export function ExplorePage() {
  usePageTitle('Explorar')
  const { session, setStep, hasUnsavedChanges } = useSession()
  const navigate = useNavigate()
  const [exitOpen, setExitOpen] = useState(false)
  const [editingDirection, setEditingDirection] = useState(false)
  const step = Math.min(session.step, LAST_REACHABLE_STEP)

  function exit() {
    if (hasUnsavedChanges) setExitOpen(true)
    else navigate('/')
  }

  const exitButton = (
    <Button variant="secondary" onClick={exit}>
      Salir
    </Button>
  )

  if (step === 0) {
    return (
      <section className="page container explore-intro">
        <h1 className="page__title">Explora lo que te importa</h1>
        <p className="page__text">
          Vamos a recorrer unos pasos breves. Son propuestas: puedes saltar cualquiera, dejar campos
          vacíos y volver atrás sin perder lo escrito. Nada de esto es una prueba ni un diagnóstico.
        </p>
        <ConsentChoice />
        <div className="step__actions">
          <Button onClick={() => setStep(1)}>Comenzar exploración</Button>
          {exitButton}
        </div>
        <SaveBar />
        <ExitDialog open={exitOpen} onClose={() => setExitOpen(false)} onExit={() => navigate('/')} />
      </section>
    )
  }

  const back = () => setStep(step - 1)
  const forward = () => setStep(step + 1)

  return (
    <div className="container explore">
      <StepLayout
        stepKey={`step-${step}`}
        current={step}
        total={TOTAL_STEPS}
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
        {step === 1 && <AreasStep />}
        {step === 2 && <CardsStep />}
        {step === 3 && <DirectionsStep onEditingChange={setEditingDirection} />}
        {step === LAST_REACHABLE_STEP && <ContextStep />}
      </StepLayout>

      {step === LAST_REACHABLE_STEP && (
        <p className="step__text">
          Por ahora el recorrido termina aquí. Los pasos siguientes se añadirán más adelante.
        </p>
      )}

      <SaveBar />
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

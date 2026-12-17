import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import type { IconName } from './icons'

interface StepLayoutProps {
  // Identificador del paso: al cambiarlo el foco pasa al título.
  stepKey: string
  current: number
  total: number
  title: string
  children: ReactNode
  actions?: ReactNode
  /** Barra de progreso longitudinal: un elemento por paso. */
  nav?: { label: string; icon: IconName }[]
  /** Si se da, los pasos ya recorridos son botones para volver. */
  onNavigate?: (step: number) => void
}

// Estructura de un paso de flujo. Progreso neutral, sin gamificación.
export function StepLayout({
  stepKey,
  current,
  total,
  title,
  children,
  actions,
  nav,
  onNavigate,
}: StepLayoutProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const mounted = useRef(false)

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    headingRef.current?.focus()
  }, [stepKey])

  return (
    <section className="step">
      <p className="step__progress">
        Paso {current} de {total}
      </p>
      {nav && (
        <nav aria-label="Progreso del recorrido" className="stepper">
          <ol className="stepper__list">
            {nav.map((n, i) => {
              const num = i + 1
              const state = num < current ? 'done' : num === current ? 'current' : 'todo'
              const inner = (
                <>
                  <span className="stepper__dot" aria-hidden="true">
                    <Icon name={state === 'done' ? 'check' : n.icon} size={state === 'done' ? 20 : 24} strokeWidth={state === 'done' ? 3 : 2} />
                  </span>
                  <span className="stepper__label">{n.label}</span>
                </>
              )
              return (
                <li key={n.label} className={`stepper__item stepper__item--${state}`}>
                  {state === 'done' && onNavigate ? (
                    <button
                      type="button"
                      className="stepper__btn"
                      onClick={() => onNavigate(num)}
                      aria-label={`Volver al paso ${num}: ${n.label}`}
                    >
                      {inner}
                    </button>
                  ) : (
                    <span className="stepper__btn" aria-current={state === 'current' ? 'step' : undefined}>
                      {inner}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
      )}
      <h1 ref={headingRef} tabIndex={-1} className="step__title">
        {title}
      </h1>
      <div className="step__content">{children}</div>
      {actions && <div className="step__actions">{actions}</div>}
    </section>
  )
}

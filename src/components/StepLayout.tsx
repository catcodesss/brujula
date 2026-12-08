import { useEffect, useRef, type ReactNode } from 'react'

interface StepLayoutProps {
  // Identificador del paso: al cambiarlo el foco pasa al título.
  stepKey: string
  current: number
  total: number
  title: string
  children: ReactNode
  actions?: ReactNode
}

// Estructura de un paso de flujo. Progreso neutral, sin gamificación.
export function StepLayout({
  stepKey,
  current,
  total,
  title,
  children,
  actions,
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
      <h1 ref={headingRef} tabIndex={-1} className="step__title">
        {title}
      </h1>
      <div className="step__content">{children}</div>
      {actions && <div className="step__actions">{actions}</div>}
    </section>
  )
}

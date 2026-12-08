import { usePageTitle } from './usePageTitle'

interface PendingPageProps {
  title: string
  phase: string
}

// Shell de una pantalla que aún no se implementa. No contiene datos.
export function PendingPage({ title, phase }: PendingPageProps) {
  usePageTitle(title)
  return (
    <section className="page container">
      <h1 className="page__title">{title}</h1>
      <p className="page__text">
        Esta pantalla está pendiente de implementación (Fase {phase}).
      </p>
    </section>
  )
}

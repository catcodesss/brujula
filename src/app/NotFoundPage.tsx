import { Link } from 'react-router-dom'
import { buttonClass } from '../components/buttonClass'
import { usePageTitle } from './usePageTitle'

export function NotFoundPage() {
  usePageTitle('Página no encontrada')
  return (
    <section className="page container">
      <h1 className="page__title">Página no encontrada</h1>
      <p className="page__text">La dirección que buscas no existe en Brújula.</p>
      <p>
        <Link className={buttonClass('primary')} to="/">
          Volver al inicio
        </Link>
      </p>
    </section>
  )
}

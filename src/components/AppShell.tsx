import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { UpdateBanner } from '../pwa/UpdateBanner'

const LOGO_PREVIEW = `${import.meta.env.BASE_URL}assets/brujula/logo.svg`

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand">
            <img className="brand__mark" src={LOGO_PREVIEW} alt="" />
            <span>Brújula</span>
          </Link>
          <nav aria-label="Principal" className="site-nav">
            <ul>
              <li>
                <NavLink to="/explorar">Explorar</NavLink>
              </li>
              <li>
                <NavLink to="/profesional">Espacio profesional</NavLink>
              </li>
              <li>
                <NavLink to="/comparar">Comparar</NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="site-main">
        {children}
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <nav aria-label="Pie de página">
            <ul>
              <li>
                <Link to="/historial">Historial</Link>
              </li>
              <li>
                <Link to="/privacidad">Privacidad</Link>
              </li>
              <li>
                <Link to="/acerca">Acerca de</Link>
              </li>
            </ul>
          </nav>
          <p className="site-footer__note">
            Herramienta complementaria de reflexión. No es una prueba psicológica
            ni sustituye atención profesional.
          </p>
        </div>
      </footer>
      <UpdateBanner />
    </div>
  )
}

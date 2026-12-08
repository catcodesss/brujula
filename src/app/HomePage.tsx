import { Link } from 'react-router-dom'
import { Card } from '../components/Card'
import { buttonClass } from '../components/buttonClass'
import { usePageTitle } from './usePageTitle'

const ASSETS = `${import.meta.env.BASE_URL}assets/brujula`

const HOW_IT_WORKS = [
  {
    title: 'Explora',
    text: 'Revisa áreas de la vida y elige las que te importan.',
    image: { src: `${ASSETS}/explore.svg` },
  },
  {
    title: 'Define',
    text: 'Describe con tus palabras qué significa una dirección para ti.',
    image: { src: `${ASSETS}/define.svg` },
  },
  {
    title: 'Actúa',
    text: 'Identifica una acción pequeña y posible en tu vida cotidiana.',
    image: { src: `${ASSETS}/act.svg` },
  },
]

export function HomePage() {
  usePageTitle()
  return (
    <>
      <section className="hero container" aria-labelledby="hero-titulo">
        <div className="hero__text">
          <h1 id="hero-titulo" className="hero__title">
            ¿Qué dirección quieres darle a tu vida?
          </h1>
          <p className="hero__lead">
            Explora lo que te importa y encuentra una manera concreta de
            expresarlo en tu vida cotidiana.
          </p>
          <div className="hero__actions">
            <Link className={buttonClass('primary')} to="/explorar">
              Comenzar exploración
            </Link>
            <Link className={buttonClass('secondary')} to="/profesional">
              Espacio profesional
            </Link>
          </div>
        </div>
        <div className="hero__art">
          <img
            className="hero__image"
            src={`${ASSETS}/hero.svg`}
            alt=""
            width={768}
            height={768}
          />
        </div>
      </section>

      <section className="container how" aria-labelledby="como-funciona">
        <h2 id="como-funciona" className="how__title">
          Cómo funciona
        </h2>
        <ul className="how__grid">
          {HOW_IT_WORKS.map((item) => (
            <li key={item.title}>
              <Card title={item.title} image={item.image}>
                <p>{item.text}</p>
              </Card>
            </li>
          ))}
        </ul>
        <p className="how__note">
          Herramienta complementaria de reflexión. No es una prueba psicológica
          ni sustituye atención profesional.
        </p>
      </section>
    </>
  )
}

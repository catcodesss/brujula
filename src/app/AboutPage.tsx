import { Link } from 'react-router-dom'
import { usePageTitle } from './usePageTitle'

// Página "Acerca de". Describe el producto y sus límites. No contiene datos de personas.
export function AboutPage() {
  usePageTitle('Acerca de')
  return (
    <section className="page container">
      <h1 className="page__title">Acerca de Brújula</h1>
      <p className="page__text">
        Brújula es un explorador de valores basado en ACT (Terapia de Aceptación y Compromiso).
        Sirve para reflexionar sobre las direcciones que quieres dar a tu vida y sobre pequeñas
        acciones que puedes plantearte.
      </p>

      <h2 className="page__subtitle">Lo que Brújula no es</h2>
      <ul className="page__list">
        <li>No es una prueba psicológica y no diagnostica nada.</li>
        <li>No sustituye la atención de un profesional.</li>
        <li>Las valoraciones de 0 a 10 son personales. No son una escala validada ni una calificación.</li>
        <li>Los valores no son metas ni rasgos, y Brújula no los clasifica ni los ordena.</li>
      </ul>

      <h2 className="page__subtitle">Cómo funciona tu información</h2>
      <ul className="page__list">
        <li>Todo funciona en tu navegador. No hay servidor propio ni telemetría.</li>
        <li>Por defecto, “Usar sin guardar”: al cerrar la pestaña, no queda nada.</li>
        <li>Si eliges “Guardar en este navegador”, se guarda en IndexedDB de este dispositivo. IndexedDB no cifra los datos.</li>
        <li>Puedes ver qué se guarda y borrarlo en cualquier momento desde <Link to="/privacidad">Privacidad</Link> o <Link to="/historial">Historial</Link>.</li>
        <li>Los respaldos y las exportaciones son archivos sin cifrar: guárdalos con cuidado.</li>
      </ul>

      <h2 className="page__subtitle">Estado de esta versión</h2>
      <p className="page__text">
        Brújula es un proyecto conceptual. Antes de usarla con datos reales o de ofrecerla a
        terceros, necesita revisión clínica, legal y de seguridad. Esta página no anuncia eficacia
        clínica, certificación de accesibilidad ni auditoría de seguridad.
      </p>
    </section>
  )
}

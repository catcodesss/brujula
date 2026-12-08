import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from './AppRoutes'
import { SessionProvider } from './SessionContext'

// Sin indexedDB en jsdom: el almacenamiento queda "no disponible" y la app sigue navegable.
function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <AppRoutes />
      </SessionProvider>
    </MemoryRouter>,
  )
}

describe('rutas (smoke)', () => {
  it('muestra la portada en /', () => {
    renderAt('/')
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: '¿Qué dirección quieres darle a tu vida?',
      }),
    ).toBeInTheDocument()
    const hero = document.querySelector('.hero') as HTMLElement
    expect(within(hero).getByRole('link', { name: 'Comenzar exploración' })).toHaveAttribute(
      'href',
      '/explorar',
    )
    expect(within(hero).getByRole('link', { name: 'Espacio profesional' })).toHaveAttribute(
      'href',
      '/profesional',
    )
  })

  it('/profesional muestra el espacio profesional con su aviso de acceso local', () => {
    renderAt('/profesional')
    expect(screen.getByRole('heading', { level: 1, name: 'Espacio profesional' })).toBeInTheDocument()
    expect(screen.getByText(/No es una autenticación ni una barrera de seguridad/)).toBeInTheDocument()
  })

  it('muestra la elección de guardado en /explorar con "Usar sin guardar" marcada', () => {
    renderAt('/explorar')
    expect(screen.getByRole('radio', { name: /Usar sin guardar/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Guardar en este navegador/ })).not.toBeChecked()
  })

  it('muestra Acerca de con los límites del producto y sin promesas clínicas ni de cifrado', () => {
    renderAt('/acerca')
    expect(screen.getByRole('heading', { level: 1, name: 'Acerca de Brújula' })).toBeInTheDocument()
    const text = document.querySelector('main')?.textContent ?? ''
    expect(text).toMatch(/No es una prueba psicológica/)
    expect(text).toMatch(/IndexedDB no cifra/)
    expect(text).not.toMatch(/pendiente de implementación/i)
  })

  it('muestra historial y privacidad reales', () => {
    renderAt('/privacidad')
    expect(screen.getByRole('heading', { level: 1, name: 'Privacidad' })).toBeInTheDocument()
    expect(document.querySelector('main')?.textContent).toMatch(/no cifra/)
  })

  it('muestra fallback 404 para rutas desconocidas', () => {
    renderAt('/no-existe')
    expect(screen.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeInTheDocument()
  })

  it('incluye enlace de salto al contenido principal', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#contenido')
    expect(document.getElementById('contenido')).toBeInTheDocument()
  })
})

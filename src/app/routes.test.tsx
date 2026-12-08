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

  it('muestra la elección de guardado en /explorar con "Usar sin guardar" marcada', () => {
    renderAt('/explorar')
    expect(screen.getByRole('radio', { name: /Usar sin guardar/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Guardar en este navegador/ })).not.toBeChecked()
  })

  it.each([
    ['/profesional', 'Espacio profesional', '09'],
    ['/acerca', 'Acerca de', '11'],
  ])('muestra el shell pendiente de %s', (path, title) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByText(/pendiente de implementación/i)).toBeInTheDocument()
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

// Pruebas axe-core sobre las rutas principales (Fase 11).
// Límites: jsdom no calcula contraste real ni diseño (zoom, 320 px, reflow). Esas comprobaciones
// siguen pendientes de navegador real. Esto NO certifica WCAG.
import { render } from '@testing-library/react'
import axe from 'axe-core'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '../app/AppRoutes'
import { SessionProvider } from '../app/SessionContext'

const ROUTES = ['/', '/explorar', '/profesional', '/historial', '/privacidad', '/comparar', '/no-existe']

async function violationsAt(path: string) {
  const { container, unmount } = render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <AppRoutes />
      </SessionProvider>
    </MemoryRouter>,
  )
  const result = await axe.run(container, {
    // Contraste y región no son fiables en jsdom: se documentan como límite.
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  })
  const found = result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)
  unmount()
  return found
}

describe('axe-core (rutas principales)', () => {
  for (const path of ROUTES) {
    it(`sin violaciones axe en ${path}`, async () => {
      expect(await violationsAt(path)).toEqual([])
    }, 20000)
  }
})

describe('axe-core: control negativo', () => {
  it('detecta una imagen sin texto alternativo, así que la prueba sí analiza', async () => {
    const { container, unmount } = render(<main><img src="/x.png" /></main>)
    const result = await axe.run(container)
    expect(result.violations.map((v) => v.id)).toContain('image-alt')
    unmount()
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IDBFactory } from 'fake-indexeddb'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../../app/AppRoutes'
import { SessionProvider } from '../../app/SessionContext'

// Un mismo IDBFactory simula el mismo navegador entre montajes (recargas).
function mount(factory: IDBFactory, path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider storageFactory={factory}>
        <AppRoutes />
      </SessionProvider>
    </MemoryRouter>,
  )
}

describe('guardado local con consentimiento (Fase 3)', () => {
  it('no escribe nada sin consentimiento: el historial queda vacío', async () => {
    const user = userEvent.setup()
    const factory = new IDBFactory()
    const view = mount(factory, '/explorar')
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    expect(screen.queryByRole('button', { name: 'Guardar en este dispositivo' })).not.toBeInTheDocument()
    view.unmount()

    mount(factory, '/historial')
    expect(await screen.findByRole('heading', { level: 1, name: 'Historial' })).toBeInTheDocument()
    expect(screen.getByText('No hay sesiones guardadas')).toBeInTheDocument()
  })

  it('guarda tras elegir consentimiento y una acción deliberada, y la sesión reaparece al recargar', async () => {
    const user = userEvent.setup()
    const factory = new IDBFactory()
    const view = mount(factory, '/explorar')
    await user.click(screen.getByRole('radio', { name: /Guardar en este navegador/ }))
    await user.click(screen.getByRole('button', { name: 'Confirmar esta elección' }))
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    await user.click(screen.getByRole('button', { name: 'Guardar en este dispositivo' }))
    expect(await screen.findByText('Sesión guardada en este navegador.')).toBeInTheDocument()
    view.unmount()

    mount(factory, '/historial')
    expect(await screen.findByRole('heading', { level: 2, name: 'Sesión sin alias' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Duplicar' })).toBeInTheDocument()
  })

  it('purgar borra lo guardado y verifica que no queda nada', async () => {
    const user = userEvent.setup()
    const factory = new IDBFactory()
    const first = mount(factory, '/explorar')
    await user.click(screen.getByRole('radio', { name: /Guardar en este navegador/ }))
    await user.click(screen.getByRole('button', { name: 'Confirmar esta elección' }))
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    await user.click(screen.getByRole('button', { name: 'Guardar en este dispositivo' }))
    expect(await screen.findByText('Sesión guardada en este navegador.')).toBeInTheDocument()
    first.unmount()

    const second = mount(factory, '/privacidad')
    await user.click(screen.getByRole('button', { name: 'Borrar todo lo guardado en este navegador' }))
    await user.click(screen.getByRole('button', { name: 'Borrar todo' }))
    expect(
      await screen.findByText(/Borramos las sesiones/),
    ).toBeInTheDocument()
    second.unmount()

    mount(factory, '/historial')
    expect(await screen.findByText('No hay sesiones guardadas')).toBeInTheDocument()
  })
})

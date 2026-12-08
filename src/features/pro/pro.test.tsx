// Fase 9: espacio profesional. Separación de fuentes, demo en memoria, textos sin HTML. Datos ficticios.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IDBFactory } from 'fake-indexeddb'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../../app/AppRoutes'
import { SessionProvider } from '../../app/SessionContext'

function mount(path = '/profesional') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider storageFactory={new IDBFactory()}>
        <AppRoutes />
      </SessionProvider>
    </MemoryRouter>,
  )
}

describe('espacio profesional: acceso y secciones', () => {
  it('avisa de que es una vista de trabajo local y no una barrera de seguridad', async () => {
    mount()
    expect(
      await screen.findByText(/No es una autenticación ni una barrera de seguridad/),
    ).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Secciones del espacio profesional' })
    expect(within(nav).getByRole('button', { name: 'Exploraciones' })).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: 'Detalle' })).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: 'Exportar' })).toBeInTheDocument()
  })

  it('sin consentimiento no lista sesiones y lo explica', async () => {
    mount()
    expect(await screen.findByText('No hay exploraciones guardadas')).toBeInTheDocument()
  })
})

describe('ejemplo ficticio en memoria', () => {
  it('abre un caso con banner, sin botón de guardado disponible', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(await screen.findByRole('button', { name: 'Ver ejemplo ficticio' }))
    await user.click(screen.getByRole('button', { name: 'Abrir Caso ficticio A' }))

    expect(await screen.findByRole('heading', { name: 'Detalle: Caso ficticio A' })).toBeInTheDocument()
    expect(screen.getByText(/Ejemplo ficticio\./)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar en este dispositivo' })).not.toBeInTheDocument()
    expect(screen.getByText(/Usando sin guardar/)).toBeInTheDocument()
  })

  it('añadir una nota no modifica los datos reportados', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(await screen.findByRole('button', { name: 'Ver ejemplo ficticio' }))
    await user.click(screen.getByRole('button', { name: 'Abrir Caso ficticio A' }))

    const reported = await screen.findByRole('region', { name: 'Datos reportados por la persona' })
    const before = reported.textContent

    await user.click(screen.getByRole('button', { name: 'Añadir nota profesional' }))
    await user.type(screen.getByLabelText('Texto de la nota'), 'Nota nueva ficticia')
    await user.click(screen.getByRole('button', { name: 'Guardar nota' }))

    const notes = screen.getByRole('region', { name: 'Notas profesionales' })
    expect(within(notes).getByText('Nota nueva ficticia')).toBeInTheDocument()
    expect(within(notes).getByText('Fuente: nota profesional. No es autorreporte de la persona.')).toBeInTheDocument()
    expect(reported.textContent).toBe(before)
  })

  it('el texto de una nota se muestra como texto, nunca como HTML', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(await screen.findByRole('button', { name: 'Ver ejemplo ficticio' }))
    await user.click(screen.getByRole('button', { name: 'Abrir Caso ficticio B' }))
    await user.click(await screen.findByRole('button', { name: 'Añadir nota profesional' }))
    await user.type(screen.getByLabelText('Texto de la nota'), '<img src="x" onerror="alert(1)">')
    await user.click(screen.getByRole('button', { name: 'Guardar nota' }))

    expect(screen.getByText('<img src="x" onerror="alert(1)">')).toBeInTheDocument()
    expect(document.querySelector('img[src="x"]')).toBeNull()
  })

  it('la exportación profesional no incluye notas por defecto', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(await screen.findByRole('button', { name: 'Ver ejemplo ficticio' }))
    await user.click(screen.getByRole('button', { name: 'Abrir Caso ficticio A' }))
    await user.click(screen.getByRole('button', { name: 'Exportar' }))

    expect(screen.getByRole('checkbox', { name: 'Incluir notas profesionales' })).not.toBeChecked()
    const preview = document.querySelector('.doc-preview') as HTMLElement
    expect(preview.textContent).not.toContain('Describe la situación con detalle')
  })
})

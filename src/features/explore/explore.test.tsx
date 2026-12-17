import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IDBFactory } from 'fake-indexeddb'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../../app/AppRoutes'
import { SessionProvider } from '../../app/SessionContext'

// Datos ficticios. Un mismo IDBFactory simula el mismo navegador entre montajes.
function mount(factory: IDBFactory = new IDBFactory(), path = '/explorar') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider storageFactory={factory}>
        <AppRoutes />
      </SessionProvider>
    </MemoryRouter>,
  )
}

function cardItem(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 2, name: title })
  const item = heading.closest('li')
  if (!item) throw new Error(`Sin elemento para ${title}`)
  return item
}

describe('Explorar: flujo de los pasos 1 a 3', () => {
  it('empieza con "Usar sin guardar" y lleva al paso 1 sin obligar a elegir áreas', async () => {
    const user = userEvent.setup()
    mount()
    expect(screen.getByRole('radio', { name: /Usar sin guardar/ })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    expect(screen.getByText('Paso 1 de 5')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Vínculos cercanos' })).not.toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Paso 2 de 5')).toBeInTheDocument()
  })

  it('añade y quita áreas; rechaza duplicados y nombres vacíos', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    expect(screen.getByRole('checkbox', { name: 'Aprendizaje' })).toBeChecked()
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    expect(screen.getByRole('checkbox', { name: 'Aprendizaje' })).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Añadir área' }))
    expect(screen.getByText('Escribe un nombre para el área.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Área propia'), 'Mi barrio')
    await user.click(screen.getByRole('button', { name: 'Añadir área' }))
    expect(screen.getByRole('checkbox', { name: /Mi barrio/ })).toBeChecked()

    await user.type(screen.getByLabelText('Área propia'), 'mi BARRIO')
    await user.click(screen.getByRole('button', { name: 'Añadir área' }))
    expect(screen.getByText('Ya tienes un área con ese nombre.')).toBeInTheDocument()
  })

  it('registra selección, estado activo, deshacer y recuperar descartadas', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    const aprender = cardItem('Aprender')
    await user.click(within(aprender).getByRole('button', { name: 'Me interesa' }))
    expect(within(aprender).getByRole('button', { name: 'Me interesa' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // Pulsar otra vez quita la selección.
    await user.click(within(aprender).getByRole('button', { name: 'Me interesa' }))
    expect(within(aprender).getByRole('button', { name: 'Me interesa' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    await user.click(within(aprender).getByRole('button', { name: 'No estoy seguro' }))
    expect(within(aprender).getByRole('button', { name: 'No estoy seguro' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // «Dejar de lado» ya no existe: las tarjetas sin tocar simplemente quedan sin elegir.
    expect(within(aprender).queryByRole('button', { name: 'Dejar de lado' })).not.toBeInTheDocument()
    // Ya no existe una lista aparte de tarjetas dejadas de lado.
    expect(screen.queryByRole('heading', { name: /Dejadas de lado/ })).not.toBeInTheDocument()
  })

  it('no trata la selección como dirección y permite crear grupos y desagruparlos', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(within(cardItem('Crear')).getByRole('button', { name: 'Me interesa' }))
    await user.click(within(cardItem('Colaborar')).getByRole('button', { name: 'Me interesa' }))
    await user.click(screen.getByRole('button', { name: /Agrupar tarjetas/ }))
    await user.click(screen.getByRole('checkbox', { name: 'Crear' }))
    await user.type(screen.getByLabelText('Nombre del grupo'), 'Hacer cosas')
    await user.click(screen.getByRole('button', { name: 'Crear grupo con las seleccionadas' }))
    expect(screen.getByRole('heading', { name: 'Hacer cosas' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Desagrupar' }))
    expect(screen.queryByRole('heading', { name: 'Hacer cosas' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Crear' })).toBeInTheDocument()
  })

  it('rechaza una tarjeta propia con nombre de la biblioteca', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.type(screen.getByLabelText('Nombre de la tarjeta'), 'crear')
    await user.click(screen.getByRole('button', { name: 'Añadir tarjeta propia' }))
    expect(screen.getByText('Ya existe una tarjeta con ese nombre.')).toBeInTheDocument()
  })

  it('crea una dirección con varias opciones de origen y conserva metas y valores coexistentes', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    await user.click(screen.getByRole('button', { name: 'Nueva dirección' }))
    await user.selectOptions(screen.getByLabelText('¿A qué área pertenece esta dirección?'), 'a0000000-0000-4000-8000-000000000003')
    await user.type(screen.getByLabelText(/¿Cómo llamarías a esta manera de actuar/), 'Aprender cada semana')
    await user.click(screen.getByLabelText('La elijo personalmente'))
    await user.click(screen.getByLabelText('Describe algo que quiero conseguir'))
    expect(screen.getByLabelText('La elijo personalmente')).toBeChecked()
    expect(screen.getByLabelText('Describe algo que quiero conseguir')).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Guardar dirección' }))

    expect(screen.getByRole('heading', { name: 'Aprender cada semana' })).toBeInTheDocument()
    // Volver a editar no crea una dirección duplicada.
    await user.click(screen.getByRole('button', { name: 'Profundizar «Aprender cada semana» (opcional)' }))
    await user.click(screen.getByRole('button', { name: 'Volver a la lista' }))
    expect(screen.getAllByRole('heading', { name: 'Aprender cada semana' })).toHaveLength(1)
  })

  it('en el paso 3 guarda el contexto opcional de la dirección y deja vacíos los demás', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Nueva dirección' }))
    await user.selectOptions(screen.getByLabelText('¿A qué área pertenece esta dirección?'), 'a0000000-0000-4000-8000-000000000003')
    await user.type(screen.getByLabelText(/¿Cómo llamarías/), 'Aprender')
    await user.click(screen.getByRole('button', { name: 'Guardar dirección' }))

    // El contexto vive en el mismo paso, debajo de la lista de direcciones.
    expect(screen.getByText('Paso 3 de 5')).toBeInTheDocument()
    await user.type(screen.getByLabelText('¿En qué situación te gustaría expresarla?'), 'Después del trabajo')
    await user.type(screen.getByLabelText('Nuevo ejemplo'), 'Leer diez minutos')
    await user.click(screen.getByRole('button', { name: 'Añadir ejemplo' }))
    expect(screen.getByDisplayValue('Después del trabajo')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Paso 4 de 5')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Atrás' }))

    expect(screen.getByText('Leer diez minutos')).toBeInTheDocument()
    expect(screen.getByLabelText('¿Qué haces habitualmente en esa situación?')).toHaveValue('')
  })

  it('mantiene todas las propuestas de tarjetas con un solo clic', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    const cards = screen.getAllByRole('button', { name: /^Me interesa/ })
    const n = Math.min(3, cards.length)
    for (let i = 0; i < n; i++) await user.click(cards[i])
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: new RegExp(`Mantener todas \\(${n}\\)`) }))
    expect(screen.getAllByRole('button', { name: /^Profundizar/ })).toHaveLength(n)
    expect(screen.queryByRole('button', { name: /Mantener todas/ })).not.toBeInTheDocument()
  })

  it('pide confirmación antes de salir con cambios sin guardar', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    await user.click(screen.getByRole('checkbox', { name: 'Aprendizaje' }))
    await user.click(screen.getByRole('button', { name: 'Salir' }))
    expect(screen.getByRole('dialog', { name: '¿Salir sin guardar?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Seguir aquí' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

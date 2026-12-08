// Pruebas de los pasos 5 (mapa) y 6 (acciones). Datos ficticios.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IDBFactory } from 'fake-indexeddb'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../../app/AppRoutes'
import { SessionProvider } from '../../app/SessionContext'
import { INITIAL_AREAS } from '../../content/cards'

type User = ReturnType<typeof userEvent.setup>

function mount() {
  return render(
    <MemoryRouter initialEntries={['/explorar']}>
      <SessionProvider storageFactory={new IDBFactory()}>
        <AppRoutes />
      </SessionProvider>
    </MemoryRouter>,
  )
}

/** Recorre los pasos hasta el 5 (mapa), creando una dirección ficticia si se pide. */
async function reachMap(user: User, areaNames: string[], withDirection: boolean) {
  await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
  for (const name of areaNames) await user.click(screen.getByRole('checkbox', { name }))
  await user.click(screen.getByRole('button', { name: 'Siguiente' })) // paso 2
  await user.click(screen.getByRole('button', { name: 'Siguiente' })) // paso 3
  if (withDirection) {
    await user.click(screen.getByRole('button', { name: 'Nueva dirección' }))
    await user.selectOptions(
      screen.getByLabelText('¿A qué área pertenece esta dirección?'),
      INITIAL_AREAS.find((a) => a.label === areaNames[0])!.id,
    )
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.type(screen.getByLabelText(/¿Cómo llamarías/), 'Dirección ficticia')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Terminar dirección' }))
  }
  await user.click(screen.getByRole('button', { name: 'Siguiente' })) // paso 3 -> 4
  await user.click(screen.getByRole('button', { name: 'Ir al mapa' })) // paso 4 -> 5
}

describe('Paso 5: mapa subjetivo', () => {
  it('muestra la pregunta, la nota de no escala y el botón de omitir', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje'], false)
    expect(screen.getByText('Paso 5 de 7')).toBeInTheDocument()
    expect(
      screen.getByText(/¿en qué medida sientes que tus acciones se parecieron/),
    ).toBeInTheDocument()
    expect(screen.getByText(/no escala validada ni calificación/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Omitir este paso' })).toBeInTheDocument()
  })

  it('distingue 0 de "No registrar" y no dibuja punto para áreas sin valor', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje', 'Cuidado personal', 'Vida cotidiana'], false)

    const aprendizaje = screen.getByRole('heading', { name: 'Aprendizaje' }).closest('li')!
    await user.selectOptions(within(aprendizaje).getByRole('combobox'), '0')
    expect(within(aprendizaje).getByText('Estado: 0 de 10')).toBeInTheDocument()

    const cuidado = screen.getByRole('heading', { name: 'Cuidado personal' }).closest('li')!
    await user.click(within(cuidado).getByRole('button', { name: 'No registrar' }))
    expect(within(cuidado).getByText('Estado: No registrada')).toBeInTheDocument()

    // Un radar con 3 áreas: solo el valor 0 tiene punto (en el centro).
    const points = document.querySelectorAll('.radial-map__point')
    expect(points).toHaveLength(1)
  })

  it('con 1 área usa ejes simples y la tabla equivalente lista el valor', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje'], false)
    expect(document.querySelector('.radial-map')).toBeNull()
    expect(document.querySelector('.simple-axes')).not.toBeNull()

    const aprendizaje = screen.getByRole('heading', { name: 'Aprendizaje' }).closest('li')!
    await user.selectOptions(within(aprendizaje).getByRole('combobox'), '10')
    const table = screen.getByRole('table')
    expect(within(table).getByRole('rowheader', { name: 'Aprendizaje' })).toBeInTheDocument()
    expect(within(table).getByText('10 de 10')).toBeInTheDocument()
  })

  it('oculta el radar decorativo a lectores de pantalla', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje', 'Cuidado personal', 'Vida cotidiana'], false)
    expect(document.querySelector('.radial-map')).toHaveAttribute('aria-hidden', 'true')
  })

  it('con más de 8 áreas limita el radar a 8 y avisa de cuántas se muestran', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole('button', { name: 'Comenzar exploración' }))
    for (const area of INITIAL_AREAS) await user.click(screen.getByRole('checkbox', { name: area.label }))
    await user.type(screen.getByLabelText('Área propia'), 'Área ficticia extra')
    await user.click(screen.getByRole('button', { name: 'Añadir área' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' })) // paso 2
    await user.click(screen.getByRole('button', { name: 'Siguiente' })) // paso 3
    await user.click(screen.getByRole('button', { name: 'Siguiente' })) // paso 4
    await user.click(screen.getByRole('button', { name: 'Ir al mapa' })) // paso 5

    expect(screen.getByText('Se muestran 8 de 9 áreas. La lista y la tabla incluyen todas.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Área ficticia extra' })).toBeDisabled()
    expect(screen.getByRole('table').querySelectorAll('tbody tr')).toHaveLength(9)
  })

  it('"Sin valor" quita la valoración y 0 sigue siendo un valor válido', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje'], false)
    const item = screen.getByRole('heading', { name: 'Aprendizaje' }).closest('li')!
    const select = within(item).getByRole('combobox')
    await user.selectOptions(select, '0')
    expect(within(item).getByText('Estado: 0 de 10')).toBeInTheDocument()
    await user.selectOptions(select, '')
    expect(within(item).getByText('Estado: Sin registrar')).toBeInTheDocument()
  })
})

describe('Paso 6: acciones pequeñas', () => {
  it('no permite guardar una acción vacía y explica el campo obligatorio', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje'], true)
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Paso 6 de 7')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Añadir acción' }))
    await user.click(screen.getByRole('button', { name: 'Guardar acción' }))
    expect(screen.getByText('Escribe la acción pequeña. Es el único campo obligatorio.')).toBeInTheDocument()
  })

  it('guarda varias acciones vinculadas, edita y elimina con confirmación', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje'], true)
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    await user.click(screen.getByRole('button', { name: 'Añadir acción' }))
    await user.type(screen.getByLabelText('¿Qué acción pequeña podrías realizar?'), 'Leer diez minutos')
    await user.type(screen.getByLabelText('¿Cuándo sería posible?'), 'Martes por la tarde')
    await user.click(screen.getByRole('button', { name: 'Guardar y añadir otra' }))
    await user.type(screen.getByLabelText('¿Qué acción pequeña podrías realizar?'), 'Escribir un borrador')
    await user.click(screen.getByRole('button', { name: 'Guardar acción' }))

    expect(screen.getByRole('heading', { name: 'Leer diez minutos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Escribir un borrador' })).toBeInTheDocument()

    // Edición
    await user.click(screen.getByRole('button', { name: 'Editar «Leer diez minutos»' }))
    const behavior = screen.getByLabelText('¿Qué acción pequeña podrías realizar?')
    await user.clear(behavior)
    await user.type(behavior, 'Leer quince minutos')
    await user.click(screen.getByRole('button', { name: 'Guardar acción' }))
    expect(screen.getByRole('heading', { name: 'Leer quince minutos' })).toBeInTheDocument()

    // Eliminación con confirmación
    await user.click(screen.getByRole('button', { name: 'Eliminar «Escribir un borrador»' }))
    expect(screen.getByRole('dialog', { name: '¿Eliminar esta acción?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Conservar' }))
    expect(screen.getByRole('heading', { name: 'Escribir un borrador' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Eliminar «Escribir un borrador»' }))
    await user.click(screen.getByRole('button', { name: 'Eliminar acción' }))
    expect(screen.queryByRole('heading', { name: 'Escribir un borrador' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Leer quince minutos' })).toBeInTheDocument()
  })

  it('"Todavía no quiero planear una acción" conserva la sesión y no añade datos', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje'], true)
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Todavía no quiero planear una acción' }))
    expect(screen.getByText(/lo que ya escribiste se conserva/)).toBeInTheDocument()
    expect(screen.getByText('Aún no hay acciones. Puedes añadir una o continuar sin planear ninguna.')).toBeInTheDocument()
  })

  it('sin direcciones no permite acciones y ofrece volver a crear una', async () => {
    const user = userEvent.setup()
    mount()
    await reachMap(user, ['Aprendizaje'], false)
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Para planear una acción necesitas una dirección')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Añadir acción' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Crear una dirección' }))
    expect(screen.getByText('Paso 3 de 7')).toBeInTheDocument()
  })
})

// Fase 8: paso 7 "Mi brújula personal" y exportación del paso. Datos ficticios.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../../app/AppRoutes'
import { SessionProvider } from '../../app/SessionContext'
import { emptySession, fakeId, makeAction, makeDirection, NOW } from '../../test/fixtures'
import { SeedSession } from '../../test/seed'
import type { Session } from '../../domain/types'

function base(overrides: Partial<Session> = {}): Session {
  const s = emptySession()
  return {
    ...s,
    step: 7,
    areas: [{ id: fakeId(10), label: 'Vida cotidiana', custom: false }],
    directions: [
      makeDirection(fakeId(20), fakeId(10), {
        label: 'Conversar',
        personalDefinition: 'Hablar sin motivo práctico',
        currentBehavior: 'Evito hablar',
      }),
    ],
    actions: [makeAction(fakeId(30), fakeId(20), { behavior: 'Saludar' })],
    ...overrides,
  }
}

function mountSeeded(session: Session) {
  return render(
    <MemoryRouter initialEntries={['/explorar']}>
      <SessionProvider storageFactory={new IDBFactory()}>
        <SeedSession session={session} />
        <AppRoutes />
      </SessionProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('paso 7: Mi brújula personal', () => {
  it('genera el resumen con los datos y lo muestra separado de la prosa editada', async () => {
    const user = userEvent.setup()
    mountSeeded(base())
    expect(await screen.findByRole('heading', { name: 'Mi brújula personal', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Todavía no hay resumen generado.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Generar resumen' }))
    expect(screen.getByRole('status')).toHaveTextContent('Resumen generado.')
    // Aparece en el resumen y en la vista previa de exportación: basta con que esté.
    expect(
      screen.getAllByText(/En Vida cotidiana, la persona describe Conversar como Hablar sin motivo práctico\./)
        .length,
    ).toBeGreaterThan(0)
    // La prosa editada sigue vacía: el generado no la sustituye.
    expect(screen.getByLabelText('Tu texto (opcional)')).toHaveValue('')
  })

  it('marca el resumen como desactualizado tras cambiar datos y conserva la prosa al regenerar', async () => {
    const user = userEvent.setup()
    mountSeeded(
      base({
        revision: 3,
        summary: { generated: 'Texto viejo', edited: 'Mi prosa', isEdited: true, updatedAt: NOW, basisRevision: 1 },
      }),
    )
    expect(await screen.findByText(/Cambiaste datos desde el último resumen/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Regenerar resumen' }))
    const dialog = screen.getByRole('dialog', { name: '¿Regenerar el resumen?' })
    await user.click(within(dialog).getByRole('button', { name: 'Regenerar y conservar mi texto' }))

    expect(screen.getByLabelText('Tu texto (opcional)')).toHaveValue('Mi prosa')
    expect(screen.queryByText('Texto viejo')).not.toBeInTheDocument()
  })

  it('al regenerar puede descartar la prosa editada, pero solo si lo confirma', async () => {
    const user = userEvent.setup()
    mountSeeded(
      base({
        revision: 3,
        summary: { generated: 'Texto viejo', edited: 'Mi prosa', isEdited: true, updatedAt: NOW, basisRevision: 1 },
      }),
    )
    await user.click(await screen.findByRole('button', { name: 'Regenerar resumen' }))
    expect(screen.getByLabelText('Tu texto (opcional)')).toHaveValue('Mi prosa')
    const dialog = screen.getByRole('dialog', { name: '¿Regenerar el resumen?' })
    await user.click(within(dialog).getByRole('button', { name: 'Regenerar y descartar mi texto' }))
    expect(screen.getByLabelText('Tu texto (opcional)')).toHaveValue('')
  })

  it('las notas profesionales no aparecen en el paso ni en la exportación para consultante', async () => {
    mountSeeded(
      base({
        clinicalNotes: [
          {
            id: fakeId(40),
            sessionId: fakeId(1),
            kind: 'hypothesis',
            body: 'NOTA-PROFESIONAL-FICTICIA',
            createdAt: NOW,
            updatedAt: NOW,
          },
        ],
      }),
    )
    expect(await screen.findByRole('heading', { name: 'Mi brújula personal', level: 1 })).toBeInTheDocument()
    expect(screen.queryByText(/NOTA-PROFESIONAL-FICTICIA/)).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'Incluir notas profesionales' })).not.toBeInTheDocument()
  })

  it('imprimir pide confirmación antes de abrir el diálogo del navegador', async () => {
    const user = userEvent.setup()
    const printSpy = vi.fn()
    window.print = printSpy
    mountSeeded(base())
    await user.click(await screen.findByRole('button', { name: 'Imprimir / guardar como PDF' }))
    const dialog = screen.getByRole('dialog', { name: '¿Imprimir este documento?' })
    expect(printSpy).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Abrir impresión' }))
    expect(printSpy).toHaveBeenCalledTimes(1)
  })

  it('si el resumen supera el límite, lo explica y no lo guarda truncado', async () => {
    const user = userEvent.setup()
    const longDirections = Array.from({ length: 16 }, (_, i) =>
      makeDirection(fakeId(100 + i), fakeId(10), {
        label: `Dirección ficticia número ${i + 1}`,
        personalDefinition: 'Definición ficticia bastante larga para alcanzar el límite del resumen '.repeat(2),
      }),
    )
    mountSeeded(base({ directions: longDirections, actions: [] }))
    await user.click(await screen.findByRole('button', { name: 'Generar resumen' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/El resumen tiene \d+ caracteres y el máximo es 2000/)
    expect(screen.getByText('Todavía no hay resumen generado.')).toBeInTheDocument()
  })

  it('rechaza un archivo que no es un respaldo y no cambia la sesión', async () => {
    const user = userEvent.setup()
    const { container } = mountSeeded(base())
    await screen.findByRole('heading', { name: 'Mi brújula personal', level: 1 })
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['{"version":1,"source":"otra"}'], 'otro.json', { type: 'application/json' })
    await user.upload(input, file)
    expect(await screen.findByRole('alert')).toHaveTextContent(/no es un respaldo de Brújula/)
    expect(screen.queryByRole('dialog', { name: 'Revisar respaldo antes de importar' })).not.toBeInTheDocument()
  })
})

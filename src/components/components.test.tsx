import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from './Dialog'
import { Field } from './Field'
import { StepLayout } from './StepLayout'

describe('Dialog', () => {
  function Harness({ onClose }: { onClose: () => void }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Abrir
        </button>
        <Dialog
          open={open}
          title="Confirmar"
          onClose={() => {
            onClose()
            setOpen(false)
          }}
        >
          <button type="button">Aceptar</button>
        </Dialog>
      </>
    )
  }

  it('mueve el foco dentro, cierra con Escape y devuelve el foco', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<Harness onClose={onClose} />)

    const trigger = screen.getByRole('button', { name: 'Abrir' })
    await user.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Confirmar' })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aceptar' })).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})

describe('StepLayout', () => {
  it('muestra progreso neutral y mueve el foco al título al cambiar de paso', () => {
    const { rerender } = render(
      <StepLayout stepKey="a" current={1} total={7} title="Primer paso">
        <p>Contenido</p>
      </StepLayout>,
    )
    expect(screen.getByText('Paso 1 de 7')).toBeInTheDocument()

    rerender(
      <StepLayout stepKey="b" current={2} total={7} title="Segundo paso">
        <p>Otro contenido</p>
      </StepLayout>,
    )
    expect(screen.getByText('Paso 2 de 7')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Segundo paso' })).toHaveFocus()
  })
})

describe('Field', () => {
  it('asocia etiqueta, pista y error mediante ids', () => {
    render(
      <Field id="nombre-alias" label="Alias" hint="Opcional" error="Demasiado largo">
        {({ id, describedBy, invalid }) => (
          <input id={id} aria-describedby={describedBy} aria-invalid={invalid} />
        )}
      </Field>,
    )
    const input = screen.getByLabelText('Alias')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Opcional Demasiado largo')
  })
})

import type { ReactNode } from 'react'

export type AlertTone = 'info' | 'success' | 'warning' | 'error'

interface AlertProps {
  tone?: AlertTone
  children: ReactNode
}

// Error usa role="alert"; el resto es texto normal. Nada se anuncia sin necesidad.
export function Alert({ tone = 'info', children }: AlertProps) {
  return (
    <div
      className={`alert alert--${tone}`}
      role={tone === 'error' ? 'alert' : undefined}
    >
      {children}
    </div>
  )
}

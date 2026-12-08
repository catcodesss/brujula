import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  children?: ReactNode
  image?: { src: string }
}

// Estado vacío: explica qué falta y qué puede hacerse. Imagen decorativa.
export function EmptyState({ title, children, image }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {image && <img className="empty-state__image" src={image.src} alt="" />}
      <h2 className="empty-state__title">{title}</h2>
      {children && <div className="empty-state__body">{children}</div>}
    </div>
  )
}

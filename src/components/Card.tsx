import type { ReactNode } from 'react'

interface CardProps {
  title: string
  children?: ReactNode
  image?: { src: string }
}

// Tarjeta informativa. La imagen es decorativa (alt vacío).
export function Card({ title, children, image }: CardProps) {
  return (
    <article className="card">
      {image && <img className="card__image" src={image.src} alt="" />}
      <h3 className="card__title">{title}</h3>
      {children && <div className="card__body">{children}</div>}
    </article>
  )
}

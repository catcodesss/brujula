export type ButtonVariant = 'primary' | 'secondary'

// Clase compartida para usar el mismo aspecto en <button> y en enlaces de React Router.
export function buttonClass(variant: ButtonVariant = 'primary', extra?: string) {
  return ['btn', `btn--${variant}`, extra].filter(Boolean).join(' ')
}

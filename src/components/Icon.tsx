import { ICONS, TINT_OPACITY, TINT_SHIFT, type Drawing, type IconName } from './icons'

interface IconProps {
  name: IconName
  /** Tamaño en px o cualquier unidad CSS. Por defecto crece con el texto que lo rodea. */
  size?: number | string
  strokeWidth?: number
  className?: string
}

// Icono decorativo (aria-hidden): nunca es lo único que dice algo, siempre va junto a texto o dentro
// de un control con nombre accesible. Toma el color del texto (currentColor).
export function Icon({ name, size = '1.2em', strokeWidth = 2, className }: IconProps) {
  const drawing: Drawing = ICONS[name]
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`icon ${className ?? ''}`.trim()}
      aria-hidden="true"
      focusable="false"
    >
      {drawing.t && (
        <g
          transform={`translate(${TINT_SHIFT} ${TINT_SHIFT})`}
          fill="currentColor"
          fillOpacity={TINT_OPACITY}
          stroke="none"
        >
          {drawing.t.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      )}
      {drawing.l.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}

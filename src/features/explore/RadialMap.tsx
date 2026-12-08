import { radialPoint, valueFraction, type AreaRating } from './mapModel'

const SIZE = 320
const CENTER = SIZE / 2
const RADIUS = 110
const NUMBER_OFFSET = 22
const RINGS = [2, 4, 6, 8, 10]

interface RadialMapProps {
  /** Ejes a dibujar (3 a 8). Cada eje es independiente; no hay polígonos ni líneas entre puntos. */
  axes: AreaRating[]
}

// Mapa radial decorativo. Los datos completos están en la tabla equivalente de la pantalla,
// por eso el SVG se oculta a lectores de pantalla. Las etiquetas van en la tabla, no dentro
// del gráfico: aquí solo aparece el número de eje.
export function RadialMap({ axes }: RadialMapProps) {
  const count = axes.length
  return (
    <svg
      className="radial-map"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      aria-hidden="true"
      focusable="false"
    >
      {RINGS.map((tick) => (
        <circle
          key={tick}
          cx={CENTER}
          cy={CENTER}
          r={(tick / 10) * RADIUS}
          className="radial-map__ring"
        />
      ))}
      {axes.map((item, index) => {
        const end = radialPoint(index, count, 1, RADIUS, CENTER)
        const numberAt = radialPoint(index, count, 1, RADIUS + NUMBER_OFFSET, CENTER)
        return (
          <g key={item.area.id}>
            <line x1={CENTER} y1={CENTER} x2={end.x} y2={end.y} className="radial-map__axis" />
            <text x={numberAt.x} y={numberAt.y} className="radial-map__number" textAnchor="middle" dominantBaseline="middle">
              {index + 1}
            </text>
          </g>
        )
      })}
      {axes.map((item, index) => {
        const fraction = valueFraction(item.value)
        if (fraction === null) return null
        const point = radialPoint(index, count, fraction, RADIUS, CENTER)
        return (
          <circle
            key={`point-${item.area.id}`}
            cx={point.x}
            cy={point.y}
            r={6}
            className="radial-map__point"
          />
        )
      })}
    </svg>
  )
}

interface SimpleAxesProps {
  /** Con 1 o 2 áreas se usan ejes simples: una barra 0–10 por área. */
  axes: AreaRating[]
}

export function SimpleAxes({ axes }: SimpleAxesProps) {
  return (
    <ul className="simple-axes" aria-hidden="true">
      {axes.map((item, index) => {
        const fraction = valueFraction(item.value)
        return (
          <li key={item.area.id} className="simple-axes__row">
            <span className="simple-axes__number">{index + 1}</span>
            <span className="simple-axes__track">
              {fraction !== null && (
                <span className="simple-axes__fill" style={{ width: `${fraction * 100}%` }} />
              )}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

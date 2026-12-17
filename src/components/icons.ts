// Familia de iconos de Brújula: dibujados a medida, sin bibliotecas ni emojis.
// Reglas (mismas que en Cadena Viva):
//  - Rejilla de 24 × 24, trazo de 2 px con remates y uniones redondos.
//  - Firma «tinte desplazado»: mancha plana al 20 % del mismo color, corrida 1,5 px abajo y a la derecha.
//  - Una metáfora por concepto. El color se hereda (currentColor).
// Son decorativos: el significado siempre lo lleva el texto que los acompaña.

export interface Drawing {
  /** Líneas (trazo). */
  l: string[]
  /** Manchas de tinte (relleno, desplazadas). */
  t?: string[]
}

export const TINT_SHIFT = 1.5
export const TINT_OPACITY = 0.2

const f = (n: number) => +n.toFixed(2)
const circ = (cx: number, cy: number, r: number) =>
  `M${f(cx - r)} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`

const CORAZON =
  'M12 20.5C6.2 16.6 3.5 13.2 3.5 9.6 3.5 7 5.5 5 8 5c1.6 0 3 .8 4 2.2C13 5.8 14.4 5 16 5c2.5 0 4.5 2 4.5 4.6 0 3.6-2.7 7-8.5 10.9z'
const CASA = 'M5.5 10.2V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-8.8L12 4.5z'
const LIBRO =
  'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z'
const PALETA =
  'M12 3.5C7 3.5 3.5 7 3.5 11.5S7 20.5 11 20.5c1.6 0 2-1 1.6-2-.5-1.3.2-2.5 1.8-2.5H17a3.5 3.5 0 0 0 3.5-3.5C20.5 7 17 3.5 12 3.5z'
const MAPA = 'M3.5 6.5 9 4.5l6 2 5.5-2v13L15 19.5l-6-2-5.5 2z'
const BANDERA = 'M6 4.5h11.5l-2.8 3.7 2.8 3.8H6z'
const DESTELLO =
  'M12 3.5c.6 4.4 1.9 6 7.5 8.5-5.6 2.5-6.9 4.1-7.5 8.5-.6-4.4-1.9-6-7.5-8.5C10.1 9.5 11.4 7.9 12 3.5z'
const AGUJA = 'M15.8 8.2 13.6 13.6 8.2 15.8 10.4 10.4z'
const ESCALERA = 'M3.5 20.5v-4.5h4.5v-4.5h4.5V7H17V3.5h3.5v17z'

export const ICONS = {
  // Pasos del recorrido
  areas: { l: [MAPA, 'M9 4.5v13', 'M15 6.5v13'], t: [MAPA] },
  tarjetas: {
    l: [rr(4.5, 7.5, 11, 13, 2.5), 'M8.5 4h8A3 3 0 0 1 19.5 7v9.5'],
    t: [rr(4.5, 7.5, 11, 13, 2.5)],
  },
  direccion: { l: [circ(12, 12, 8.5), AGUJA], t: [circ(12, 12, 8.5)] },
  acciones: { l: [ESCALERA], t: [ESCALERA] },
  resumen: { l: ['M6 21V4', BANDERA], t: [BANDERA] },

  // Áreas vitales
  vinculos: { l: [CORAZON], t: [CORAZON] },
  comunidad: {
    l: [circ(8.5, 8, 2.7), 'M3.5 19c0-3 2.2-5 5-5s5 2 5 5', circ(16.5, 9, 2.2), 'M15.4 14.1c2.9-.4 5.1 1.5 5.1 4.9'],
    t: [circ(8.5, 8, 2.7), circ(16.5, 9, 2.2)],
  },
  aprendizaje: { l: [LIBRO, 'M12 6.5v13'], t: [LIBRO] },
  trabajo: {
    l: [rr(3.5, 8, 17, 12, 3), 'M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8', 'M3.5 13.5h17'],
    t: [rr(3.5, 8, 17, 12, 3)],
  },
  cuidado: {
    l: [
      'M12 21v-8.5',
      'M12 14.5C12 10.8 9.2 8.5 5 8.5c0 3.8 2.2 6 7 6z',
      'M12 11.5c0-3.4 2.3-5.8 7-5.8 0 3.9-2.4 5.8-7 5.8z',
      'M8.5 21h7',
    ],
    t: ['M12 14.5C12 10.8 9.2 8.5 5 8.5c0 3.8 2.2 6 7 6z', 'M12 11.5c0-3.4 2.3-5.8 7-5.8 0 3.9-2.4 5.8-7 5.8z'],
  },
  ocio: { l: [PALETA, 'M8 10.5h.01', 'M12 8h.01', 'M16 10.5h.01'], t: [PALETA] },
  participacion: {
    l: ['M8 12V5.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1V12', rr(4, 12, 16, 8, 2), 'M9 16h6'],
    t: [rr(4, 12, 16, 8, 2)],
  },
  cotidiana: { l: [CASA, 'M10 20v-5h4v5'], t: [CASA] },
  propia: { l: [DESTELLO], t: [DESTELLO] },

  // Estado de tarjetas y acciones de interfaz
  meInteresa: { l: [CORAZON], t: [CORAZON] },
  noSeguro: {
    l: [circ(12, 12, 8.5), 'M9.7 9.7a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.7', 'M12 16.8h.01'],
    t: [circ(12, 12, 8.5)],
  },
  todas: { l: [DESTELLO], t: [DESTELLO] },
  check: { l: ['M5 12.5l4.5 4.5L19 7.5'] },
  cerrar: { l: ['M6 6l12 12', 'M18 6 6 18'] },
} satisfies Record<string, Drawing>

export type IconName = keyof typeof ICONS

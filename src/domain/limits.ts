// Límites de longitud y tamaño. Se rechaza la entrada; nunca se trunca en silencio.
export const LIMITS = {
  label: 120,
  text: 2000,
  collection: 100,
  rating: { min: 0, max: 10 },
} as const

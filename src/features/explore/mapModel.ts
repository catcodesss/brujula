// Modelo puro del mapa subjetivo (Fase 6). Sin React: fácil de probar.
// Una valoración `null` es "no registrada" y no dibuja punto; `0` es un valor válido y dibuja
// un punto en el centro. No hay promedios, percentiles ni comparaciones entre áreas.
import { LIMITS } from '../../domain/limits'
import type { Area, Rating } from '../../domain/types'

/** Máximo de ejes en el radar. Con más áreas, la persona elige hasta 8; la lista muestra todas. */
export const MAP_MAX_AXES = 8
/** Con menos de 3 áreas el radar no aporta: se usan ejes simples. */
export const MAP_MIN_RADIAL = 3

export interface AreaRating {
  area: Area
  /** Valoración más reciente del área, o null si no existe ninguna. */
  rating: Rating | null
  /** Valor de la valoración: número 0–10, o null si no está registrada. */
  value: number | null
}

/** Valoración más reciente por área. Si hay empate de fecha, gana la última en la lista. */
export function latestRatings(ratings: readonly Rating[]): Map<string, Rating> {
  const latest = new Map<string, Rating>()
  for (const rating of ratings) {
    const previous = latest.get(rating.areaId)
    if (!previous || rating.recordedAt >= previous.recordedAt) latest.set(rating.areaId, rating)
  }
  return latest
}

/** Une cada área con su valoración más reciente, en el orden de las áreas. */
export function areaRatings(areas: readonly Area[], ratings: readonly Rating[]): AreaRating[] {
  const latest = latestRatings(ratings)
  return areas.map((area) => {
    const rating = latest.get(area.id) ?? null
    return { area, rating, value: rating ? rating.value : null }
  })
}

/**
 * Áreas que aparecen en el radar. Por defecto, las primeras 8.
 * `chosenIds` es la selección de la persona; se limita a 8 y se ignoran ids que no existen.
 */
export function mapSelection(all: readonly AreaRating[], chosenIds: readonly string[] | null): AreaRating[] {
  if (chosenIds === null) return all.slice(0, MAP_MAX_AXES)
  const chosen = new Set(chosenIds)
  return all.filter((item) => chosen.has(item.area.id)).slice(0, MAP_MAX_AXES)
}

/** Fracción 0–1 de un valor 0–10. null no tiene posición. */
export function valueFraction(value: number | null): number | null {
  if (value === null) return null
  return (value - LIMITS.rating.min) / (LIMITS.rating.max - LIMITS.rating.min)
}

/**
 * Posición en el radar. El eje `index` de `count` empieza arriba y avanza en sentido horario.
 * `fraction` 0 queda en el centro; 1 queda sobre el radio.
 */
export function radialPoint(
  index: number,
  count: number,
  fraction: number,
  radius: number,
  center: number,
): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count
  const distance = fraction * radius
  return {
    x: center + distance * Math.cos(angle),
    y: center + distance * Math.sin(angle),
  }
}

/** Texto del valor para la lista y la tabla. */
export function describeValue(value: number | null, hasRating: boolean): string {
  if (value !== null) return `${value} de 10`
  return hasRating ? 'No registrada' : 'Sin registrar'
}

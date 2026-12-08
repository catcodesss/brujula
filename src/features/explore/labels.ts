import type { DirectionOrigin } from '../../domain/types'

export const ORIGIN_LABELS: Record<DirectionOrigin, string> = {
  chosen: 'La elijo personalmente',
  socialExpectation: 'También responde a expectativas de otras personas',
  rule: 'Se relaciona con una regla que suelo seguir',
  goal: 'Describe algo que quiero conseguir',
  unsure: 'Todavía no lo sé',
  other: 'Otra',
}

/** Texto de revisión: un campo vacío se muestra como "Sin registrar". */
export function orUnrecorded(value: string): string {
  return value.trim() === '' ? 'Sin registrar' : value
}

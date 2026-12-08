// Generador de resumen (Fase 8). Determinista y puro: sin IA externa ni datos inventados.
// Plantilla: "En [área], la persona describe [dirección] como [definición]. En [situación],
// refiere [conducta actual]. Identifica [barreras]. Como acción posible, plantea [acción]."
// Si falta un dato, su cláusula se omite. Nunca se usan notas profesionales (Fase 9).
import type { Action, Direction, Session } from '../domain/types'

export interface SummaryFields {
  /** "como [definición]" */
  definition: boolean
  /** "En [situación], refiere [conducta actual]." */
  behavior: boolean
  /** "Identifica [barreras]." */
  barriers: boolean
  /** "Como acción posible, plantea [acción]." */
  actions: boolean
}

export const ALL_SUMMARY_FIELDS: SummaryFields = {
  definition: true,
  behavior: true,
  barriers: true,
  actions: true,
}

export interface SummaryOptions {
  /** Áreas incluidas. Por defecto, todas. */
  areaIds?: readonly string[]
  /** Direcciones incluidas. Por defecto, todas las de las áreas incluidas. */
  directionIds?: readonly string[]
  fields?: SummaryFields
}

export interface SummaryItem {
  directionId: string
  areaLabel: string
  text: string
}

/** Texto cuando la dirección no tiene ningún dato más allá de su nombre. */
export const NO_EXTRA_DATA = 'No hay más datos registrados para esta dirección.'

function clean(value: string): string {
  return value.trim()
}

function sentencesFor(
  direction: Direction,
  areaLabel: string,
  actions: readonly Action[],
  fields: SummaryFields,
): string {
  const sentences: string[] = []
  const definition = clean(direction.personalDefinition)
  const behavior = clean(direction.currentBehavior)
  const situation = clean(direction.situation)
  const privateBarriers = clean(direction.privateBarriers)
  const environmentalBarriers = clean(direction.environmentalBarriers)

  // En [área], la persona describe [dirección] como [definición].
  const first = `En ${areaLabel}, la persona describe ${clean(direction.label)}`
  sentences.push(fields.definition && definition !== '' ? `${first} como ${definition}.` : `${first}.`)

  // En [situación], refiere [conducta actual].  Sin situación: "Refiere [conducta actual]."
  if (fields.behavior && behavior !== '') {
    sentences.push(
      situation !== '' ? `En ${situation}, refiere ${behavior}.` : `Refiere ${behavior}.`,
    )
  }

  // Identifica [barreras].
  if (fields.barriers) {
    const parts: string[] = []
    if (privateBarriers !== '') parts.push(`barreras privadas: ${privateBarriers}`)
    if (environmentalBarriers !== '') parts.push(`barreras del entorno: ${environmentalBarriers}`)
    if (parts.length > 0) sentences.push(`Identifica ${parts.join(' y ')}.`)
  }

  // Como acción posible, plantea [acción].
  if (fields.actions) {
    for (const action of actions) {
      const behaviorText = clean(action.behavior)
      if (behaviorText !== '') sentences.push(`Como acción posible, plantea ${behaviorText}.`)
    }
  }

  // Solo quedó el nombre de la dirección: se indica sin inventar nada.
  if (sentences.length === 1 && definition === '' && behavior === '') {
    sentences.push(NO_EXTRA_DATA)
  }
  return sentences.join(' ')
}

/** Un texto por dirección incluida, en el orden de la sesión. */
export function buildSummaryItems(session: Session, options: SummaryOptions = {}): SummaryItem[] {
  const fields = options.fields ?? ALL_SUMMARY_FIELDS
  const areaIds = options.areaIds ? new Set(options.areaIds) : null
  const directionIds = options.directionIds ? new Set(options.directionIds) : null
  const areaLabel = new Map(session.areas.map((a) => [a.id, a.label]))

  const items: SummaryItem[] = []
  for (const direction of session.directions) {
    if (areaIds && !areaIds.has(direction.areaId)) continue
    if (directionIds && !directionIds.has(direction.id)) continue
    const actions = session.actions.filter((a) => a.directionId === direction.id)
    items.push({
      directionId: direction.id,
      areaLabel: areaLabel.get(direction.areaId) ?? '',
      text: sentencesFor(direction, areaLabel.get(direction.areaId) ?? '', actions, fields),
    })
  }
  return items
}

/** Resumen completo como texto: un párrafo por dirección. Vacío si no hay direcciones. */
export function buildSummaryText(session: Session, options: SummaryOptions = {}): string {
  return buildSummaryItems(session, options)
    .map((item) => item.text)
    .join('\n\n')
}

/**
 * El resumen guardado está desactualizado si hay texto generado y la sesión cambió
 * desde la revisión sobre la que se generó (o no hay registro de esa revisión).
 */
export function isSummaryStale(session: Session): boolean {
  if (session.summary.generated.trim() === '') return false
  return session.summary.basisRevision !== session.revision
}

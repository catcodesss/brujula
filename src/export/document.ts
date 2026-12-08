// Modelo del documento exportable (Fase 8, reutilizado en Fase 9).
// Construye SOLO con datos seleccionados: lo no seleccionado no entra en el documento.
// - Alias y notas de procedencia: desactivados por defecto.
// - Prosa editada: solo si se incluye Y la persona la ha revisado; el resumen se regenera filtrado.
// - Notas profesionales: solo en la exportación profesional y solo si se elige.
import { ORIGIN_LABELS } from '../features/explore/labels'
import { notesOf } from '../domain/session'
import type { ClinicalNoteKind, Session, SessionMode } from '../domain/types'
import { buildSummaryText, type SummaryFields } from './summary'

export const EXPORT_FIELDS = [
  'definition',
  'origin',
  'examples',
  'situation',
  'currentBehavior',
  'privateBarriers',
  'environmentalBarriers',
  'resources',
  'actions',
] as const
export type ExportField = (typeof EXPORT_FIELDS)[number]

export const EXPORT_FIELD_LABELS: Record<ExportField, string> = {
  definition: 'Definición personal',
  origin: 'Origen de la elección',
  examples: 'Ejemplos',
  situation: 'Situación',
  currentBehavior: 'Conducta actual',
  privateBarriers: 'Barreras privadas',
  environmentalBarriers: 'Barreras del entorno',
  resources: 'Recursos y apoyos',
  actions: 'Acciones pequeñas',
}

export const NOTE_KIND_LABELS: Record<ClinicalNoteKind, string> = {
  observation: 'Observación',
  hypothesis: 'Hipótesis de trabajo',
  decision: 'Decisión',
}

export interface ExportOptions {
  areaIds: string[]
  fields: ExportField[]
  includeAlias: boolean
  includeOriginNotes: boolean
  includeSummary: boolean
  includeEditedText: boolean
  /** La persona confirma que ha revisado la prosa editada. Sin esto no se incluye. */
  editedTextReviewed: boolean
  /** Solo exportación profesional. */
  includeClinicalNotes: boolean
}

/** Valores por defecto: áreas todas, campos básicos, alias y notas desactivados. */
export function defaultExportOptions(session: Session): ExportOptions {
  return {
    areaIds: session.areas.map((a) => a.id),
    fields: ['definition', 'situation', 'currentBehavior', 'privateBarriers', 'environmentalBarriers', 'actions'],
    includeAlias: false,
    includeOriginNotes: false,
    includeSummary: true,
    includeEditedText: false,
    editedTextReviewed: false,
    includeClinicalNotes: false,
  }
}

export interface DocField {
  field: ExportField
  label: string
  values: string[]
}

export interface DocDirection {
  id: string
  label: string
  fields: DocField[]
  originNotes: string | null
}

export interface DocArea {
  id: string
  label: string
  directions: DocDirection[]
}

export interface DocNote {
  id: string
  kind: ClinicalNoteKind
  kindLabel: string
  directionLabel: string | null
  body: string
  updatedAt: string
}

export interface ExportDocument {
  title: string
  alias: string | null
  mode: SessionMode
  exportDate: string
  timeZone: string
  areas: DocArea[]
  summaryText: string | null
  editedText: string | null
  clinicalNotes: DocNote[] | null
  /** Avisos que la interfaz muestra antes de imprimir. */
  warnings: string[]
}

const TITLE = 'Mi brújula personal'

function nonBlank(value: string): string | null {
  return value.trim() === '' ? null : value
}

/** Campos que la plantilla de resumen necesita, derivados de la selección de campos. */
export function summaryFieldsFor(fields: readonly ExportField[]): SummaryFields {
  return {
    definition: fields.includes('definition'),
    behavior: fields.includes('situation') || fields.includes('currentBehavior'),
    barriers: fields.includes('privateBarriers') || fields.includes('environmentalBarriers'),
    actions: fields.includes('actions'),
  }
}

export function buildExportDocument(
  session: Session,
  options: ExportOptions,
  exportDate: string,
): ExportDocument {
  const warnings: string[] = []
  const selectedAreas = new Set(options.areaIds)
  const areaList = session.areas.filter((a) => selectedAreas.has(a.id))
  if (areaList.length === 0) {
    warnings.push('No hay áreas seleccionadas: el documento no incluye direcciones.')
  }
  const selectedFields = new Set(options.fields)
  const includedDirectionIds = new Set<string>()

  const areas: DocArea[] = areaList.map((area) => {
    const directions = session.directions
      .filter((d) => d.areaId === area.id)
      .map((d): DocDirection => {
        includedDirectionIds.add(d.id)
        const fields: DocField[] = []
        const add = (field: ExportField, values: string[]) => {
          if (selectedFields.has(field) && values.length > 0) {
            fields.push({ field, label: EXPORT_FIELD_LABELS[field], values })
          }
        }
        const one = (text: string) => {
          const value = nonBlank(text)
          return value === null ? [] : [value]
        }
        add('definition', one(d.personalDefinition))
        add('origin', d.origin.map((o) => ORIGIN_LABELS[o]))
        add('examples', d.examples.map((e) => e.trim()).filter((e) => e !== ''))
        add('situation', one(d.situation))
        add('currentBehavior', one(d.currentBehavior))
        add('privateBarriers', one(d.privateBarriers))
        add('environmentalBarriers', one(d.environmentalBarriers))
        add('resources', one(d.resources))
        add(
          'actions',
          session.actions
            .filter((a) => a.directionId === d.id)
            .map((a) => a.behavior.trim())
            .filter((b) => b !== ''),
        )
        return {
          id: d.id,
          label: d.label,
          fields,
          originNotes: options.includeOriginNotes ? nonBlank(d.originNotes) : null,
        }
      })
    return { id: area.id, label: area.label, directions }
  })

  // Resumen regenerado con la selección actual (nunca el guardado completo).
  const summaryText =
    options.includeSummary && includedDirectionIds.size > 0
      ? buildSummaryText(session, {
          areaIds: options.areaIds,
          fields: summaryFieldsFor(options.fields),
        })
      : null

  let editedText: string | null = null
  if (options.includeEditedText) {
    if (!options.editedTextReviewed) {
      warnings.push('El texto editado no se incluyó porque no has confirmado que lo revisaste.')
    } else {
      editedText = nonBlank(session.summary.edited)
    }
  }

  let clinicalNotes: DocNote[] | null = null
  if (options.includeClinicalNotes) {
    clinicalNotes = notesOf(session)
      .filter((n) => n.directionId === undefined || includedDirectionIds.has(n.directionId))
      .map((n) => ({
        id: n.id,
        kind: n.kind,
        kindLabel: NOTE_KIND_LABELS[n.kind],
        directionLabel:
          n.directionId === undefined
            ? null
            : (session.directions.find((d) => d.id === n.directionId)?.label ?? null),
        body: n.body,
        updatedAt: n.updatedAt,
      }))
  }

  return {
    title: TITLE,
    alias: options.includeAlias ? nonBlank(session.alias ?? '') : null,
    mode: session.mode,
    exportDate,
    timeZone: session.timeZone,
    areas,
    summaryText,
    editedText,
    clinicalNotes,
    warnings,
  }
}

/** Fecha y hora legibles en la zona de la sesión. */
export function formatExportDate(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('es', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

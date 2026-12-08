// Casos demo sintéticos (Fase 9). Datos completamente ficticios: solo se muestran en memoria,
// bajo el botón "Ver ejemplo ficticio". Nunca se guardan automáticamente ni entran al historial.
import { createSession } from '../../domain/session'
import type { Session } from '../../domain/types'

const CREATED = '2026-03-02T09:00:00.000Z'
const UPDATED = '2026-03-05T16:30:00.000Z'

function fid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
}

/** Caso A: en curso, con valoración, acción y dos notas profesionales ficticias. */
export function demoCaseA(): Session {
  const base = createSession({ id: fid(101), now: CREATED, timeZone: 'America/Lima', mode: 'professional' })
  return {
    ...base,
    revision: 3,
    updatedAt: UPDATED,
    alias: 'Caso ficticio A',
    status: 'draft',
    step: 0,
    areas: [
      { id: fid(111), label: 'Vida cotidiana', custom: false },
      { id: fid(112), label: 'Trabajo y contribución', custom: false },
    ],
    directions: [
      {
        id: fid(121),
        areaId: fid(111),
        label: 'Conversar con una vecina',
        personalDefinition: 'Hablar sin tener un motivo práctico',
        origin: ['chosen'],
        originNotes: '',
        examples: ['Saludar en el ascensor'],
        situation: 'Reuniones del edificio',
        currentBehavior: 'Evito hablar salvo que sea necesario',
        privateBarriers: 'Anticipar que parecerá insistente',
        environmentalBarriers: 'Reuniones cortas y sin espacio informal',
        resources: '',
        createdAt: CREATED,
        updatedAt: UPDATED,
      },
    ],
    actions: [
      {
        id: fid(131),
        directionId: fid(121),
        behavior: 'Saludar a una vecina el lunes',
        context: 'Entrada del edificio',
        when: 'Lunes por la mañana',
        barriers: '',
        alternative: 'Enviar un mensaje corto',
        createdAt: CREATED,
        updatedAt: UPDATED,
      },
    ],
    ratings: [{ id: fid(141), areaId: fid(111), value: 6, context: 'Semana ficticia', recordedAt: UPDATED }],
    clinicalNotes: [
      {
        id: fid(151),
        sessionId: fid(101),
        directionId: fid(121),
        kind: 'observation',
        body: 'Describe la situación con detalle y no menciona consecuencias.',
        createdAt: CREATED,
        updatedAt: UPDATED,
      },
      {
        id: fid(152),
        sessionId: fid(101),
        directionId: fid(121),
        kind: 'hypothesis',
        body: 'Posible evitación ligada a anticipar juicio. Hipótesis de trabajo, no diagnóstico.',
        createdAt: CREATED,
        updatedAt: UPDATED,
      },
    ],
  }
}

/** Caso B: completado, sin notas, dos áreas. */
export function demoCaseB(): Session {
  const base = createSession({ id: fid(201), now: CREATED, timeZone: 'America/Bogota', mode: 'professional' })
  return {
    ...base,
    revision: 5,
    updatedAt: UPDATED,
    alias: 'Caso ficticio B',
    status: 'completed',
    step: 7,
    areas: [{ id: fid(211), label: 'Aprendizaje', custom: false }],
    directions: [
      {
        id: fid(221),
        areaId: fid(211),
        label: 'Practicar lectura en voz alta',
        personalDefinition: 'Leer con calma aunque cometa errores',
        origin: ['goal', 'unsure'],
        originNotes: '',
        examples: [],
        situation: 'Tarde de estudio en casa',
        currentBehavior: 'Lee solo en silencio',
        privateBarriers: '',
        environmentalBarriers: 'Ruido de la calle',
        resources: 'Un grupo de lectura en línea',
        createdAt: CREATED,
        updatedAt: UPDATED,
      },
    ],
    actions: [],
    ratings: [{ id: fid(231), areaId: fid(211), value: null, context: '', recordedAt: UPDATED }],
    clinicalNotes: [],
  }
}

export const DEMO_CASES: ReadonlyArray<{ label: string; make: () => Session }> = [
  { label: 'Caso ficticio A', make: demoCaseA },
  { label: 'Caso ficticio B', make: demoCaseB },
]

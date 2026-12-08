// Contenido original de Brújula (Fase 4). Todas las tarjetas son propuestas no normativas:
// la persona puede editarlas con una copia personal o crear las suyas.
import type { Area, Card } from '../domain/types'

/** Áreas vitales iniciales. No son jerárquicas ni obligatorias. Los ids son UUID v4 fijos. */
export const INITIAL_AREAS: Area[] = [
  { id: 'a0000000-0000-4000-8000-000000000001', label: 'Vínculos cercanos', custom: false },
  { id: 'a0000000-0000-4000-8000-000000000002', label: 'Amistades y comunidad', custom: false },
  { id: 'a0000000-0000-4000-8000-000000000003', label: 'Aprendizaje', custom: false },
  { id: 'a0000000-0000-4000-8000-000000000004', label: 'Trabajo y contribución', custom: false },
  { id: 'a0000000-0000-4000-8000-000000000005', label: 'Cuidado personal', custom: false },
  { id: 'a0000000-0000-4000-8000-000000000006', label: 'Ocio y creatividad', custom: false },
  { id: 'a0000000-0000-4000-8000-000000000007', label: 'Participación social', custom: false },
  { id: 'a0000000-0000-4000-8000-000000000008', label: 'Vida cotidiana', custom: false },
]

/** Biblioteca de tarjetas originales, en el orden de la especificación. */
export const LIBRARY_CARDS: Card[] = [
  { id: 'card-escuchar', label: 'Escuchar', description: 'Dar espacio a lo que otra persona expresa', custom: false },
  { id: 'card-cuidar', label: 'Cuidar', description: 'Atender necesidades relevantes propias o ajenas', custom: false },
  { id: 'card-conectar', label: 'Conectar', description: 'Buscar momentos de intercambio significativo', custom: false },
  { id: 'card-aprender', label: 'Aprender', description: 'Explorar y practicar algo que deseas comprender', custom: false },
  { id: 'card-crear', label: 'Crear', description: 'Dar forma a ideas o experiencias', custom: false },
  { id: 'card-colaborar', label: 'Colaborar', description: 'Participar en esfuerzos compartidos', custom: false },
  { id: 'card-expresar', label: 'Expresar', description: 'Comunicar lo que consideras importante', custom: false },
  { id: 'card-ser-claro', label: 'Ser claro', description: 'Expresar límites y necesidades de forma comprensible', custom: false },
  { id: 'card-actuar-curiosidad', label: 'Actuar con curiosidad', description: 'Explorar antes de cerrar una posibilidad', custom: false },
  { id: 'card-respetar', label: 'Respetar', description: 'Considerar límites y decisiones propias y ajenas', custom: false },
  { id: 'card-contribuir', label: 'Contribuir', description: 'Aportar a algo que consideras significativo', custom: false },
  { id: 'card-practicar', label: 'Practicar', description: 'Volver a una actividad que deseas desarrollar', custom: false },
  { id: 'card-descansar', label: 'Descansar', description: 'Dar espacio a la recuperación cuando lo necesitas', custom: false },
  { id: 'card-jugar', label: 'Jugar', description: 'Participar en experiencias de disfrute', custom: false },
  { id: 'card-ser-flexible', label: 'Ser flexible', description: 'Ajustar una respuesta a las circunstancias', custom: false },
  { id: 'card-ser-honesto', label: 'Ser honesto', description: 'Comunicar de manera congruente con lo que eliges', custom: false },
  { id: 'card-proteger', label: 'Proteger', description: 'Tomar medidas de cuidado ante riesgos', custom: false },
  { id: 'card-acompanar', label: 'Acompañar', description: 'Estar presente de una manera elegida', custom: false },
  { id: 'card-explorar', label: 'Explorar', description: 'Acercarte a posibilidades nuevas cuando sea viable', custom: false },
  { id: 'card-ser-constante', label: 'Ser constante', description: 'Retomar una dirección cuando resulte pertinente', custom: false },
  { id: 'card-pedir-apoyo', label: 'Pedir apoyo', description: 'Buscar ayuda cuando lo necesitas', custom: false },
  { id: 'card-compartir', label: 'Compartir', description: 'Ofrecer tiempo, conocimientos o experiencias', custom: false },
  { id: 'card-reconocer', label: 'Reconocer', description: 'Prestar atención a aportes y esfuerzos', custom: false },
  { id: 'card-elegir-autonomia', label: 'Elegir con autonomía', description: 'Considerar qué quieres hacer y por qué', custom: false },
]

export const LIBRARY_CARD_IDS: ReadonlySet<string> = new Set(LIBRARY_CARDS.map((c) => c.id))

// Emojis decorativos (siempre aria-hidden). No aportan significado: el texto lo lleva todo.
export const STEP_NAV: { label: string; emoji: string }[] = [
  { label: 'Áreas', emoji: '🗺️' },
  { label: 'Tarjetas', emoji: '🃏' },
  { label: 'Dirección', emoji: '🧭' },
  { label: 'Contexto', emoji: '📝' },
  { label: 'Mapa', emoji: '📊' },
  { label: 'Acciones', emoji: '🪜' },
  { label: 'Resumen', emoji: '🏁' },
]

const CARD_EMOJI: Record<string, string> = {
  Escuchar: '👂', Cuidar: '🌱', Conectar: '🤝', Aprender: '📖', Crear: '🎨', Colaborar: '🧩',
  Expresar: '💬', 'Ser claro': '🔍', 'Actuar con curiosidad': '🔭', Respetar: '🕊️', Contribuir: '🎁',
  Practicar: '🔁', Descansar: '😴', Jugar: '🎲', 'Ser flexible': '🌾', 'Ser honesto': '💎',
  Proteger: '🛡️', Acompañar: '🫂', Explorar: '🧭', 'Ser constante': '⏳', 'Pedir apoyo': '🙋',
  Compartir: '🍃', Reconocer: '🌟', 'Elegir con autonomía': '🧗',
}
export const cardEmoji = (label: string) => CARD_EMOJI[label] ?? '✨'

const AREA_EMOJI: Record<string, string> = {
  'Vínculos cercanos': '💞', 'Amistades y comunidad': '🏘️', Aprendizaje: '📚',
  'Trabajo y contribución': '💼', 'Cuidado personal': '🧘', 'Ocio y creatividad': '🎨',
  'Participación social': '🗳️', 'Vida cotidiana': '🏡',
}
export const areaEmoji = (label: string) => AREA_EMOJI[label] ?? '📍'

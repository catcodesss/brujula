import type { IconName } from '../../components/icons'

// Iconos decorativos del recorrido (siempre aria-hidden). El texto lleva todo el significado.
export const STEP_NAV: { label: string; icon: IconName }[] = [
  { label: 'Áreas', icon: 'areas' },
  { label: 'Tarjetas', icon: 'tarjetas' },
  { label: 'Dirección', icon: 'direccion' },
  { label: 'Planear', icon: 'acciones' },
  { label: 'Resumen', icon: 'resumen' },
]

// Mismo orden que INITIAL_AREAS.
export const AREA_ICONS: IconName[] = [
  'vinculos',
  'comunidad',
  'aprendizaje',
  'trabajo',
  'cuidado',
  'ocio',
  'participacion',
  'cotidiana',
]

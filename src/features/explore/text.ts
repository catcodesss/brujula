// Normaliza texto para búsqueda y comparación de duplicados: minúsculas y sin tildes.
export function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
}

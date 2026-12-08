import { useEffect } from 'react'

// Título de documento por ruta: "<página> · Brújula".
export function usePageTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} · Brújula` : 'Brújula'
  }, [page])
}

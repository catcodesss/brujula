// Registro del service worker y aviso de actualización (Fase 11).
// - Solo en producción y en contextos seguros que el navegador admita.
// - No fuerza instalación ni recarga sola: la actualización la pide la persona.
export const UPDATE_READY_EVENT = 'brujula:update-ready'

let waiting: ServiceWorkerRegistration | null = null

function announce(registration: ServiceWorkerRegistration) {
  waiting = registration
  window.dispatchEvent(new Event(UPDATE_READY_EVENT))
}

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return
  if (!('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) announce(registration)
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) announce(registration)
          })
        })
      })
      // Sin registro, la app funciona en línea como antes; no se muestra error técnico.
      .catch(() => undefined)
  })
}

/** Activa la versión en espera y recarga cuando el control cambia. Lo llama solo la persona. */
export function applyUpdate(): void {
  if (!waiting?.waiting) return
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
  waiting.waiting.postMessage({ type: 'SKIP_WAITING' })
}

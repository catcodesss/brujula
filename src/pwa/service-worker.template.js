/*
 * Service worker de Brújula (Fase 11). Plantilla: el plugin de vite.config.ts completa la
 * lista de precache y la versión al hacer build y escribe dist/sw.js.
 *
 * Qué cachea: SOLO el shell y los assets generados por el build (la lista de rutas).
 * Qué NO cachea: datos del usuario (IndexedDB no pasa por aquí), respuestas de red para
 * otras rutas, solicitudes a otros orígenes, peticiones no GET, JSON de respaldo.
 * Actualización: la nueva versión queda en espera; la página decide cuándo activarla.
 */
const VERSION = '__VERSION__'
const CACHE = 'brujula-' + VERSION
const PRECACHE = __PRECACHE__
const SHELL = '/index.html'
const PRECACHE_SET = new Set(PRECACHE)

// Se guarda una copia limpia de cada archivo: el cuerpo ya decodificado y solo con
// Content-Type. cache.addAll guardaba la cabecera Content-Encoding (gzip del servidor) sobre un
// cuerpo ya descomprimido; el navegador no podía cargar esos scripts y hojas sin red.
async function precacheAll(cache) {
  await Promise.all(
    PRECACHE.map(async (path) => {
      const res = await fetch(path, { cache: 'reload' })
      if (!res.ok) throw new Error('Precache: ' + path + ' ' + res.status)
      const body = await res.blob()
      await cache.put(
        path,
        new Response(body, { status: 200, headers: { 'content-type': res.headers.get('content-type') || '' } }),
      )
    }),
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => precacheAll(cache)))
})

// Solo se activa cuando la página lo pide (botón "Actualizar"). No se fuerza.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith('brujula-') && key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  // Otros orígenes (CDN, fuentes, analítica) no se interceptan: no deberían existir.
  if (url.origin !== self.location.origin) return

  // Navegación de la SPA: red primero; sin red, el shell cacheado (la ruta la resuelve React).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match(SHELL).then((hit) => hit || Response.error())),
    )
    return
  }

  // Solo assets de la lista de precache. Todo lo demás pasa directamente a la red.
  if (PRECACHE_SET.has(url.pathname)) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request)))
  }
})

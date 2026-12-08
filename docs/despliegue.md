# Despliegue estático y PWA

Estado: **configuración preparada; no desplegado. No se ha verificado contra un servidor de
producción.** Las cabeceras de `public/_headers` son recomendadas y solo tienen efecto si el hosting
las aplica.

## Requisitos

- **HTTPS obligatorio** fuera de `localhost`: el service worker solo se registra en contextos seguros.
- **Fallback SPA**: cualquier ruta debe servir `index.html`. Está en `public/_redirects`
  (formato Netlify y Cloudflare Pages). Otros hostings necesitan su propia regla equivalente.
- **Base path**: la app asume la raíz (`/`). Para desplegar en subruta, cambia `base` en
  `vite.config.ts` y, en `public/manifest.webmanifest`, `start_url` y `scope`. El service worker
  se registra en `/sw.js` y la precache usa rutas absolutas: también cambiaría con la base.

## Build

```powershell
npm run build
```

`dist/` contiene la app, `manifest.webmanifest`, los iconos, `_headers`, `_redirects` y **`sw.js`**.
El plugin de `vite.config.ts` genera `sw.js` al final del build con:

- la lista de precache: solo el shell y los assets del build (`index.html`, JS, CSS, iconos, SVG de
  `public/assets/brujula`);
- una versión derivada del contenido (hash). Un build nuevo cambia la versión.

No se precachean `_headers`, `_redirects`, ficheros que empiezan por punto ni los fuentes `*-source.svg`.

## Service worker: qué hace y qué no

| Solicitud | Comportamiento |
| --- | --- |
| Navegación (rutas de la SPA) | Red primero. Sin red, sirve el `index.html` cacheado y React resuelve la ruta. |
| Assets de la lista de precache | Caché primero, red si no están. |
| Otros orígenes | No se interceptan. |
| Otras rutas del mismo origen, API, JSON de usuario | Pasan a la red; **no se cachean**. |
| Peticiones no GET | No se tocan. |

- **No cachea datos clínicos ni del usuario.** Las sesiones están en IndexedDB, que el service worker
  no toca.
- **No fuerza instalación** ni se activa sola: una versión nueva queda en espera.

## Actualización visible

- Cuando hay una versión nueva aparece un aviso (`role="status"`, `aria-live="polite"`) con
  "Actualizar ahora" y "Más tarde".
- "Actualizar ahora" recarga la página. **Si hay cambios sin guardar, el botón se desactiva** y el
  aviso pide guardar primero: recargar perdería el estado no guardado.
- Las sesiones guardadas no se borran al actualizar.

## Instalación

- El manifiesto (`name`, `short_name` "Brújula", `lang` "es", `theme_color` `#31594E`,
  `background_color` `#F4F3EE`, iconos 192, 512 y maskable) permite instalar la app si el navegador
  lo ofrece. No hay botón de instalación propio ni se fuerza.

## Cabeceras recomendadas (`public/_headers`)

Política propuesta:

```
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:;
font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self';
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

Antes de publicar, comprueba en el hosting real que:

- la app carga sin errores de CSP en la consola del navegador;
- las exportaciones y la descarga de respaldos funcionan (usan enlaces `blob:`; revisa si necesitan
  una directiva adicional según el navegador);
- el service worker se registra.

El código no usa `eval`, `new Function` ni HTML crudo (comprobado por `src/security/audit.test.ts`).

## Auditoría de red

- `src/security/audit.test.ts` comprueba el código fuente: sin URLs externas, sin CDN ni fuentes
  remotas, sin `eval`, sin HTML crudo y sin `console.*` en producción.
- **Esto es una auditoría estática.** No sustituye una inspección de la red en producción (DevTools →
  Network) ni un análisis de los encabezados reales del servidor.

## Verificación offline

Comprobado con Playwright (Chromium, `e2e/matrix.spec.ts`): recarga de `/` sin red tras la primera carga y navegación interna sin red, ambas PASS. Pendiente en otros navegadores y en un hosting real. Lista a comprobar tras la primera carga:

1. Cargar la app en línea y esperar al registro del service worker y a que controle la página (`navigator.serviceWorker.controller`). Una recarga sin red antes de eso no tiene caché que servir.
2. Desconectar la red y recargar `/`, `/explorar` y `/historial`: deben cargar.
3. Comprobar que las sesiones guardadas siguen visibles (vienen de IndexedDB).
4. Publicar una versión nueva y comprobar que aparece el aviso y que "Actualizar" recarga.
5. Con cambios sin guardar, comprobar que "Actualizar ahora" está desactivado.

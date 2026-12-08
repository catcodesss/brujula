# CLAUDE.md — Brújula

Brújula es un explorador de valores basado en ACT. Es una herramienta complementaria de reflexión: no es una prueba psicológica, no diagnostica y no sustituye atención profesional. El producto es conceptual y requiere revisión clínica, legal y de seguridad antes de producción.

## Invariantes (todas las fases)

- Español natural, cercano y sin jerga clínica innecesaria.
- Local-first: todo funciona en el navegador. Sin API propia, sin telemetría, sin CDN, sin fuentes remotas, sin peticiones a terceros.
- Datos exclusivamente ficticios en pruebas, ejemplos y fixtures. Nunca datos clínicos reales.
- Los valores no son metas ni rasgos. No hay clasificación automática ni ranking de valores.
- No hay diagnóstico ni lenguaje que lo sugiera.
- Los datos son opcionales: los campos de reflexión pueden quedar vacíos, nunca se inventan.
- Salida visible: el usuario ve qué se guarda, dónde y qué puede borrar.
- Sin gamificación: nada de rachas, puntos, medallas ni progreso emocional.
- No anunciar eficacia clínica, cumplimiento WCAG certificado ni auditoría.
- Privacidad gratuita: borrar y purgar nunca tienen coste ni se bloquean.
- Separar vistas (consultante / profesional) no equivale a control de acceso.
- Sin consentimiento explícito no se escriben datos clínicos ni preferencias identificables en el almacenamiento del navegador. El modo predeterminado es "Usar sin guardar".
- IndexedDB no cifra. Nunca prometer cifrado ni anonimato.
- Una selección de tarjeta no es una dirección definitiva.
- Un rating `null` significa "no registrado"; `0` es un valor válido.
- No truncar datos en silencio: se rechaza la entrada y se explica.

## Stack

- React 19 + TypeScript + Vite. Rutas con React Router.
- CSS nativo modular en `src/styles/` (tokens, base, componentes, páginas).
- Vitest + Testing Library + jsdom; `fake-indexeddb` para el repositorio.
- oxlint para lint; `tsc -b` para typecheck.

## Estructura

- `src/app` — shell de rutas, páginas de portada y shells pendientes.
- `src/components` — Button, Field, Card, Dialog, StepLayout, EmptyState, Alert, AppShell.
- `src/domain` — tipos, validadores, reducer puro, IDs y fechas (esquema v1).
- `src/storage` — consentimiento y repositorio IndexedDB (stores sessions, revisions, settings).
- `src/features/explore`, `src/features/history`, `src/features/pro` — flujos.
- `src/content` — textos y tarjetas de la biblioteca.
- `src/export` — exportaciones (fase 8).
- `public/assets/brujula` — SVG entregados por el propietario; no regenerar.

## Comandos

- `npm run dev`, `npm run build`, `npm run preview`
- `npm run lint`, `npm run typecheck`, `npm test`

## Estado

El estado de fases vive en `docs/estado.md`. Actualízalo al terminar cada fase con resultados reales de los comandos.

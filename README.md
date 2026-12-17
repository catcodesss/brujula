# Brújula

Explorador de valores basado en ACT. Herramienta complementaria de reflexión. **No es una prueba psicológica ni sustituye atención profesional.** El producto es conceptual y requiere revisión clínica, legal y de seguridad antes de producción.

## Requisitos

- Node.js 24 (probado con 24.16.0)
- npm 11 (probado con 11.13.0)

## Comandos

```powershell
npm ci            # instala dependencias desde package-lock.json
npm run dev       # servidor de desarrollo (http://localhost:5173)
npm run build     # typecheck + build de producción en dist/
npm run preview   # sirve dist/ localmente
npm run lint      # oxlint
npm run typecheck
npm test          # Vitest, una sola ejecución (sin watch)
```

## Rutas

| Ruta | Estado |
| --- | --- |
| `/` | Portada (Fase 1) |
| `/explorar` | Pasos 1–5: áreas, tarjetas, direcciones (con su contexto opcional), planear (acciones y valoración opcional) y "Mi brújula personal" con resumen, impresión y respaldo JSON (Fases 4–8); guardado con consentimiento (Fase 3) |
| `/profesional` | Espacio profesional: lista con filtros, detalle con datos reportados y notas separados, revisiones, ejemplos ficticios en memoria (Fase 9). No es control de acceso. |
| `/historial` | Sesiones guardadas con consentimiento (Fase 3) |
| `/privacidad` | Flujo real, elección de guardado y purga (Fase 3) |
| `/acerca` | Pendiente (Fase 11) |
| cualquier otra | Página no encontrada |

## Datos y privacidad

Sin datos clínicos reales. Las pruebas usan datos ficticios. No hay telemetría, CDN ni peticiones a terceros.

Más detalle en [CLAUDE.md](CLAUDE.md) y [docs/estado.md](docs/estado.md).

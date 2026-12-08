# Estado del proyecto — Brújula

Actualizado tras ejecutar las fases 00 a 05. Los resultados son los de la última ejecución real de los comandos (ver al final).

## Tabla de fases

| Fase | Contenido | Estado | Notas |
| --- | --- | --- | --- |
| 00 | Contrato, estructura, CLAUDE.md, rutas, README | Hecha | CLAUDE.md creado; scripts `test` y `typecheck` añadidos; plantilla de Vite (`src/App.tsx`) eliminada por no estar en uso. |
| 01 | Sistema visual, portada, componentes base | Hecha, verificación parcial | Tokens, portada y componentes en repositorio. Comprobación visual a 320/390/768/1440 px y teclado **no ejecutada en navegador real**. |
| 02 | Modelo de dominio, validadores, reducer | Hecha | Tipos, validadores, reducer puro, duplicado de sesiones con nuevos IDs y pruebas. |
| 03 | Consentimiento, IndexedDB, historial, privacidad | Hecha | Repositorio con transacciones, consentimiento explícito, /historial, /privacidad, duplicar y borrar, purga verificada. Conflicto entre pestañas cubierto por pruebas de repositorio, no por prueba E2E. |
| 04 | Áreas vitales y biblioteca de tarjetas (pasos 1–2) | Hecha | Áreas propias, biblioteca con filtro, estados, deshacer, recuperar, tarjetas propias, grupos. |
| 05 | Clarificación y contexto (pasos 3–4) | Hecha | Direcciones por área, origen de selección múltiple, contexto opcional y revisión con "Sin registrar". |
| 06–08 | Mapa, acciones, resumen y respaldo | Pendiente | Sin implementar. |
| 09 | Espacio profesional | Pendiente | `/profesional` es un shell. |
| 10 | Funciones avanzadas e interoperabilidad | Pendiente | Sin implementar. |
| 11 | PWA, seguridad y accesibilidad | Pendiente | `/acerca` es un shell. |
| 12 | QA integral y entrega | Pendiente | Sin E2E. |

Pasos 5 a 7 de /explorar: pendientes (corresponden a fases posteriores). El flujo termina en el paso 4 con un aviso.

## Resultados reales de verificación

| Comando | Resultado |
| --- | --- |
| `npm run lint` | Exit 0. 1 aviso: `HistoryPage.tsx` (setState síncrono en efecto). |
| `npm run typecheck` | Exit 0. |
| `npm test` | 8 archivos, 74 pruebas: todas pasan. |
| `npm run build` | Exit 0. |
| Smoke de rutas con `vite preview` | `/`, `/explorar`, `/historial`, `/privacidad`, `/no-existe` responden 200 (fallback SPA). |

No se ha ejecutado Playwright ni ninguna prueba E2E en navegador real.

## Pruebas

- `src/domain/*.test.ts` — validadores, reducer, duplicado.
- `src/storage/repository.test.ts` — IndexedDB con `fake-indexeddb`: guardado, consentimiento, cuota, conflicto, purga.
- `src/components/components.test.tsx` — componentes base.
- `src/app/routes.test.tsx` — rutas.
- `src/features/explore/explore.test.tsx` — pasos 1–4: áreas, selección, deshacer, grupos, direcciones, contexto, salida.
- `src/features/privacy/privacy.test.tsx` — sin consentimiento no se escribe; guardado y recarga; purga.

Datos de prueba: ficticios (`src/test/fixtures.ts`).

## Pendiente

1. Verificar 320/390/768/1440 px y teclado en navegador real (fase 01).
2. Resolver el aviso de `HistoryPage.tsx` (efecto con setState).
3. Revisiones (`revisions`) se acumulan sin límite; decidir política de retención.
4. Ejecutar fases 06 a 12 en orden.

## Riesgos y límites

- Producto conceptual. Requiere revisión clínica, legal y de seguridad antes de producción.
- IndexedDB no cifra. Otras personas del mismo dispositivo podrían acceder a lo guardado.
- No se afirma cumplimiento WCAG certificado, eficacia clínica ni preparación para producción.
- Borrar en Brújula no elimina copias de respaldo del navegador o del sistema.

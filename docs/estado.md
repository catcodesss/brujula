# Estado del proyecto — Brújula

Actualizado tras ejecutar las fases 10 y 11 sobre la base de las fases 00 a 09. Los resultados son los de la última ejecución real de los comandos (ver al final).

## Tabla de fases

| Fase | Contenido | Estado | Notas |
| --- | --- | --- | --- |
| 00 | Contrato, estructura, CLAUDE.md, rutas, README | Hecha | CLAUDE.md creado; scripts `test` y `typecheck` añadidos; plantilla de Vite eliminada. |
| 01 | Sistema visual, portada, componentes base | Hecha, verificación parcial | Tokens, portada y componentes. Comprobación visual a 320/390/768/1440 px y teclado **no ejecutada en navegador real** (solo 375 px, ver abajo). |
| 02 | Modelo de dominio, validadores, reducer | Hecha | Tipos, validadores, reducer puro, duplicado de sesiones con nuevos IDs. |
| 03 | Consentimiento, IndexedDB, historial, privacidad | Hecha | Repositorio con transacciones, consentimiento explícito, /historial, /privacidad, purga verificada. |
| 04 | Áreas vitales y biblioteca de tarjetas (pasos 1–2) | Hecha | Áreas propias, biblioteca con filtro, estados, deshacer, recuperar, tarjetas propias, grupos. |
| 05 | Clarificación y contexto (pasos 3–4) | Hecha | Direcciones por área, origen de selección múltiple, contexto opcional, "Sin registrar". |
| 06 | Mapa subjetivo de direcciones (paso 5) | Hecha, verificación parcial | Valoración 0–10 sin valor inicial, "No registrar", radar SVG, tabla equivalente. Pruebas de etiquetas largas y movimiento reducido **no añadidas**. |
| 07 | Acciones comprometidas (paso 6) | Hecha | Acciones vinculadas a una dirección, solo la acción es obligatoria, editar, eliminar con confirmación. |
| 08 | Paso 7 "Mi brújula personal", resumen, PDF, respaldo | Hecha, con límites (ver abajo) | Resumen determinista, prosa editada separada, impresión con confirmación, respaldo JSON con validación e importación con conflictos. |
| 09 | Espacio profesional (`/profesional`) | Hecha, con límites (ver abajo) | Aviso de acceso local, lista con filtros, detalle con dos paneles separados, notas profesionales, revisiones, casos demo en memoria. |
| 10 | Funciones avanzadas e interoperabilidad | Hecha, con límites (ver abajo) | Comparación temporal (`/comparar`), transferencia a Trayectoria (contrato JSON), biblioteca: duplicar, editar y archivar tarjetas propias. |
| 11 | PWA, seguridad y accesibilidad | Hecha, verificación parcial (ver abajo) | Manifiesto, service worker generado en build, aviso de actualización, cabeceras recomendadas, auditoría estática y axe. Offline probado con E2E en Chromium. `/acerca` implementada. |
| 12 | QA integral y entrega | Hecha, con límites | Playwright E2E: 34 pasan. Matriz casi completa: quedan parciales los casos 13 (texto largo) y 19 (valores de comparación). Límites externos en `docs/entrega.md` §11. |

## Fase 08 — qué se hizo

- **Paso 7 de /explorar.** Vista del autorreporte por área, dirección, definición, situación, conducta, barreras y acciones. Las notas profesionales no aparecen ahí.
- **Resumen determinista** (`src/export/summary.ts`). Plantilla "En [área], la persona describe [dirección] como [definición]. En [situación], refiere [conducta]. Identifica [barreras]. Como acción posible, plantea [acción]." Las cláusulas sin dato se omiten. Sin datos adicionales, se indica "No hay más datos registrados para esta dirección."
- **Generado y editado por separado.** `summary.generated` y `summary.edited`. Al cambiar datos, el resumen aparece como desactualizado (`summary.basisRevision` frente a `revision`). Regenerar pregunta si conservar o descartar la prosa editada.
- **Exportación PDF** por CSS print: A4, márgenes de 18 mm, fecha y zona, logo pequeño, texto con ajuste de línea. Vista previa exacta del mismo documento y confirmación antes de abrir el diálogo de impresión. El texto de los datos nunca se interpreta como HTML.
- **Selección.** Áreas: todas marcadas por defecto. Campos básicos marcados; ejemplos, recursos y origen desactivados. Alias, notas de procedencia y prosa editada desactivados por defecto. La prosa editada solo se incluye tras confirmar su revisión.
- **Respaldo JSON** con `version`, `source`, `exportDate`, `session` y `revisions` (opcional). Avisa de que contiene datos sin cifrar.
- **Importación.** Selección de archivo local, límite de 2 MB comprobado antes de leer, validación de versión y estructura antes de cualquier cambio, vista previa y confirmación. Versión desconocida, referencias inválidas o revisión de otra sesión se rechazan. Si el identificador coincide con la sesión abierta o con una sesión guardada, se ofrece importar como copia con IDs nuevos o cancelar. Nunca se fusiona en silencio.

**Límites de la fase 08:**
- Las revisiones incluidas en un respaldo se validan, pero no se añaden al historial en esta versión.
- El resumen guardado tiene el límite de 2000 caracteres del modelo. Si se supera, la interfaz lo explica y no guarda nada truncado. La exportación no tiene ese límite porque no se guarda.
- La impresión está comprobada por CSS y vista previa, no con un diálogo de impresión real.

## Fase 09 — qué se hizo

- **`/profesional`** con aviso visible: "No es una autenticación ni una barrera de seguridad". Cualquier persona con acceso al navegador puede ver estos datos.
- **Navegación.** Exploraciones, Detalle, Exportar. En pantallas estrechas, la navegación se muestra como fila compacta.
- **Lista de sesiones guardadas** con filtros por alias (sin distinguir mayúsculas), fecha desde/hasta (día UTC) y estado. Estados de carga, vacío, sin coincidencias, error y "sin consentimiento".
- **Nueva exploración** abre /explorar con `mode: professional`. Si hay cambios sin guardar, pide confirmación.
- **Detalle en dos paneles separados.** "Datos reportados por la persona" (solo lectura, fuente autorreporte) y "Notas profesionales" (fuente visible, aviso de acceso al navegador). Editar una nota solo cambia `clinicalNotes`; una prueba comprueba que el autorreporte no cambia.
- **Modelo `ClinicalNote`** `{id, sessionId, directionId?, kind: observation|hypothesis|decision, body, createdAt, updatedAt}`. Validación de sesión propia y de dirección vinculada.
- **Historial de revisiones.** Lista de revisiones guardadas de forma deliberada. "Restaurar como nueva revisión" nunca reescribe las anteriores. "Eliminar todo el historial de revisiones" conserva la sesión. "Borrar esta sesión definitivamente" elimina sesión y revisiones.
- **Exportación profesional.** Las notas profesionales se incluyen solo si se marca la casilla, desactivada por defecto. La exportación para consultante nunca las incluye.
- **Casos demo sintéticos** ("Ver ejemplo ficticio"). Solo en memoria, con banner. No se pueden guardar ni aparecen en el historial.

**Migración de esquema (documentada):**
- `Session.clinicalNotes` es **opcional**. Las sesiones anteriores no lo tienen y se leen como lista vacía (`notesOf` en `src/domain/session.ts`). Las sesiones nuevas lo escriben como `[]`.
- `SessionSummary.basisRevision` es **opcional**. Sin él, un resumen con texto generado se trata como desactualizado.
- `schemaVersion` sigue en 1 y la versión de IndexedDB no cambia: ambos campos son aditivos y opcionales. Sesiones existentes siguen siendo válidas (cubierto por prueba).

**Límites de la fase 09:**
- **"Comparación" no estaba habilitada en la fase 09.** Se habilitó en la fase 10 (ver abajo).
- El aviso de acceso es informativo. La vista no protege nada.
- Sin navegador real no se ha probado la sincronización entre pestañas en /profesional.

## Fase 10 — qué se hizo

- **Comparación temporal** (`/comparar`, `src/features/compare`). Solo compara sesiones guardadas que la persona elige (de 2 a 6). Exige confirmar que son la misma persona. Las áreas se emparejan por nombre normalizado, **nunca por alias**. Solo se comparan áreas presentes en todas las sesiones; las demás aparecen como no comparables con las sesiones que faltan. Mapa superpuesto de **máximo 2 series** (círculo frente a rombo, con marcador distinto). Tabla con valor y fecha de registro; `null` como "No registrado" y sin interpolar. Descriptivo: sin flechas, sin mejora ni causalidad.
- **Transferencia a Trayectoria** (`src/interop/trayectoria.ts`, `src/export/TrayectoriaTransfer.tsx`, en el paso 7). Contrato `schemaVersion: 1`, `sourceApp: brujula`, `targetApp: trayectoria`. Selección de direcciones y campos opcionales, vista previa del JSON exacto, confirmación y descarga. Alias, notas profesionales y revisiones nunca entran. Validación al recibir: versión, origen, UUID, fechas, duplicados y referencias rotas. Deduplicación por `sourceApp + sourceId`. Documentado en `docs/interoperabilidad.md`.
- **Biblioteca.** Duplicar tarjetas base como tarjetas propias (con `duplicatedFrom`), editar tarjetas propias y archivarlas/restaurarlas (`card/setArchived`). Archivar no borra: las selecciones existentes siguen apuntando a la tarjeta y la archivada solo sale de la lista si no tiene selección.

**Límites de la fase 10:**
- Las preferencias de biblioteca viven en la sesión, no como preferencias globales del navegador: no hay un almacén aparte que pida consentimiento propio.
- El mapa superpuesto dibuja solo puntos (círculo y rombo); no dibuja polígonos ni líneas entre áreas.
- La comparación no se ha probado con sesiones reales guardadas en navegador: la lógica tiene pruebas unitarias y la página se ha renderizado vacía (sin consentimiento).
- No hay importación de la transferencia en Trayectoria (no existe).

## Fase 11 — qué se hizo

- **PWA.** `public/manifest.webmanifest` con nombre "Brújula", `lang: es`, `theme_color #31594E`, `background_color #F4F3EE` e iconos 192, 512 y maskable ya entregados. Enlazado desde `index.html`. No hay botón de instalación ni se fuerza.
- **Service worker** (`src/pwa/service-worker.template.js`). El plugin de `vite.config.ts` genera `dist/sw.js` en build con la lista de precache (shell y assets del build) y una versión por hash. Solo cachea esa lista; navegación en red primero con fallback al shell; no cachea datos, JSON, API ni otros orígenes. No se activa solo.
- **Actualización visible** (`src/pwa/UpdateBanner.tsx`). Aviso `role="status"` cuando hay versión nueva. "Actualizar ahora" está desactivado si hay cambios sin guardar. Sin recarga automática.
- **Despliegue estático.** `public/_redirects` (fallback SPA) y `public/_headers` con CSP recomendada, marcada como no verificada en servidor. Ver `docs/despliegue.md`.
- **Seguridad (estática).** `src/security/audit.test.ts`: sin URLs externas en producción (salvo el espacio de nombres SVG), sin CDN ni fuentes remotas, sin `eval`/`new Function`, sin HTML crudo y sin `console.*` en producción.
- **Accesibilidad.** `src/security/axe.test.tsx`: axe-core sobre siete rutas, con control negativo. Sin violaciones. Documentado en `docs/accesibilidad.md` con sus límites.

**Límites de la fase 11:**
- **El service worker no se ha podido registrar en el panel de navegador de esta sesión**: falla incluso con un worker mínimo, así que es un límite del entorno, no del código. La verificación offline queda pendiente en navegador real; la lista de comprobaciones está en `docs/despliegue.md`.
- La CSP no está verificada contra un hosting real.
- El contraste AA, el zoom 200 %, 320 px y el teclado completo no se han medido en navegador real. Lector de pantalla: pendiente.
- `/acerca` sigue siendo un shell.
- Purga: no cambia. Las cachés del service worker solo contienen el shell, no datos del usuario.

## Resultados reales de verificación (última ejecución)

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` (`tsc -b`) | Exit 0. `tsconfig.app.json` añade el tipo `node` para la auditoría. |
| `npm run lint` (oxlint) | Exit 0. 1 aviso ya existente: `HistoryPage.tsx`. Sin avisos nuevos. |
| `npm test` (vitest) | 23 archivos, **204 pruebas, todas pasan** (161 previas + 43 nuevas de fases 10 y 11). |
| `npm run build` | Exit 0. Genera `dist/sw.js` con 15 entradas de precache. |
| Navegador (`vite preview`, `/explorar`, `/comparar`) | Carga, título por ruta, `lang=es`, manifiesto servido y con nombre correcto. **Registro del service worker fallido en el panel de navegador del entorno** (también con un worker mínimo). |

Pruebas nuevas: `src/interop/trayectoria.test.ts` (15), `src/features/compare/compare.test.ts` (10), `src/domain/library.test.ts` (5), `src/security/audit.test.ts` (5), `src/security/axe.test.tsx` (8).


## Fase 12 — qué se hizo

- Playwright (`@playwright/test` 1.65.2, devDependency) y `playwright.config.ts`. Script `npm run test:e2e`.
- Navegador: Chromium 149 ya presente en la caché local (`BRUJULA_CHROME`), porque la revisión exacta de Playwright (1255) no estaba descargada. No se descargó ningún navegador nuevo.
- Matriz E2E en `e2e/matrix.spec.ts`: flujo invitado, recarga sin registro, persistencia, abandonar y reabrir, borrado total, importación inválida, descarte con deshacer, desbordamiento a 320/390/768/1440 px, zoom aproximado 200 %, offline.
- Tercera tanda en `e2e/cierre-fase12.spec.ts` (9 casos): agrupación, origen social y propio, barrera, varias acciones, restaurar revisión, JSON de Trayectoria, purga con lectura de IndexedDB, exclusión en PDF y comparación.
- Segunda matriz en `e2e/casos-restantes.spec.ts` (10 casos): área propia, valoración 0/null, omisión de mapa, resumen con texto editado, PDF (vista previa), importación duplicada, aviso del modo profesional, comparación (parcial), teclado y contraste con axe-core.
- Bug real encontrado y corregido: la copia importada volvía al paso 0 y el aviso de importación quedaba oculto (`src/export/BackupImport.tsx` conserva el paso actual).
- Capturas en `docs/evidencia/` (portada y /explorar a 320 y 1440 px). Revisada /explorar a 320 px.
- Documento de entrega: `docs/entrega.md` (arquitectura, versiones, instrucciones, hosting, datos, privacidad, licencias, matriz, riesgos, revisiones, criterios de salida).
- Fallo offline (recarga de la portada) **corregido**. Causa: `cache.addAll` guardaba los JS/CSS con cabecera `Content-Encoding: gzip` (que Vite preview envía) sobre el cuerpo ya descomprimido; al cargarlos desde caché el navegador fallaba (`ERR_FAILED`). Corrección en `src/pwa/service-worker.template.js`: precache con copia limpia (cuerpo decodificado, solo Content-Type). Verificado: el caso pasa, y las 23 pruebas unitarias y el build siguen en verde.
- Límite documentado: una recarga sin red justo tras la primera visita falla si el service worker aún no controla la página.

## Resultados Fase 12 (última ejecución)

| Comando | Resultado |
| --- | --- |
| `npm run lint` | Exit 0 (1 aviso existente en HistoryPage.tsx) |
| `npm run typecheck` | Exit 0 |
| `npm test` | 23 archivos, 204 pruebas, todas pasan |
| `npm run build` | Exit 0 |
| `npm run test:e2e` | 34 pasan, 0 fallan |

## Simplificación de los pasos 3, 4 y 6 (última ejecución)

Motivo: con muchas tarjetas, el flujo pedía más de 100 pantallas. Ahora cada tarjeta que interesa pasa a dirección con un clic y el detalle es opcional.

- Paso 3: «Mantener todas (N)»; tarjetas sin área se asignan con un desplegable; con una sola área, «Me interesa» la relaciona sola; formulario único (área y nombre; significado opcional; origen en «Más detalle»).
- Paso 4: una pregunta visible y el resto en «Más detalle (opcional)»; aviso suave si se profundiza en más de 3 direcciones. Se quitó la pantalla de revisión.
- Paso 6: solo la acción es visible; el resto en «Más detalle (opcional)».
- `dispatch` usa una referencia al estado más reciente para poder encadenar comandos en un mismo evento.

| Comando | Resultado |
| --- | --- |
| `npm run lint` | Exit 0 |
| `npm run typecheck` | Exit 0 |
| `npm test` | 23 archivos, 209 pruebas, todas pasan |
| E2E (Playwright, Chromium, build con base `/`) | 36 pasan; el caso 6 se corrigió después (panel de agrupación) y pasa al ejecutarlo solo |

Límite: los E2E del repositorio abren `/explorar`, pero el build usa la base `/brujula/` (Pages). Con la configuración actual casi todos fallan por eso, no por la interfaz; para ejecutarlos hay que compilar temporalmente con base `/`. No se ha corregido la configuración de E2E. No se ejecutó el conjunto completo tras la corrección del caso 6.

## Cierre de pendientes que no requieren a nadie más (última pasada)

| Pendiente | Estado |
| --- | --- |
| Caso 13 (PDF, texto largo) | Cerrado. Prueba unitaria: 3000 caracteres salen completos en el documento, sin "…". |
| Caso 19 (comparación, valores) | Cerrado. E2E comprueba que la tabla muestra "Sin registrar" en cada sesión y el nombre del área, sin lenguaje de mejora. |
| Fase 06: etiquetas largas | Cerrado. Prueba: etiqueta de 300 caracteres sin truncar; con 8 ejes, puntos dentro del viewBox. |
| Fase 06: movimiento reducido | Cerrado. E2E con `prefers-reduced-motion: reduce`: duración de transiciones y animaciones de controles en 0 s. |
| Aviso de lint en `HistoryPage.tsx` | Cerrado. La carga del historial se resuelve en una promesa y no hace setState síncrono dentro del efecto. `npm run lint` sin avisos. |
| Fase 09: sincronización entre pestañas | Parcial. E2E: una sesión guardada en una pestaña aparece en el historial de otra al recargar. El conflicto de revisión ya tenía prueba de repositorio. No hay actualización en vivo: la vista se refresca al recargar o al cambiar de sección. |
| Fase 11: `/acerca` | Cerrado. Página real con qué es y qué no es, cómo se guarda la información y el estado de la versión. |
| Limpieza | `test-results/` y `playwright-report/` añadidos a `.gitignore`. `e2e-run.log` y `dist/` ya estaban ignorados (`*.log`, `dist`). Los archivos se conservan. |

Nota: la comparación muestra "Sin registrar" para valores nulos (no "No registrado" como indicaba la tabla de fase 10). El texto de la interfaz es el de referencia.

### Resultados de esta pasada

| Comando | Resultado |
| --- | --- |
| `npm run lint` | Exit 0, sin avisos |
| `npm run typecheck` | Exit 0 |
| `npm test` | 23 archivos, 209 pruebas, todas pasan |
| `npm run build` | Exit 0 |
| `npm run test:e2e` | 37 pasan, 0 fallan (Chromium 146/149 local vía `BRUJULA_CHROME`) |

Se corrigió una carrera en los casos de comparación: tras "Duplicar" ahora se espera el aviso "Copia creada." antes de cambiar de página.

## Recorrido acortado (7 → 5 pasos) e iconos propios

- **Pasos:** 1 Áreas, 2 Tarjetas, 3 Dirección, 4 Planear, 5 Resumen ("Mi brújula personal"). El contexto (antes paso 4) vive dentro del paso 3, debajo de la lista de direcciones, y solo aparece si hay direcciones y no se está editando una. Las acciones (antes paso 6) y el mapa (antes paso 5) viven en el paso 4; el mapa va en un `<details>` cerrado «Mostrar el mapa subjetivo». El botón "Ir al mapa" desapareció: siempre es «Siguiente».
- **Sin cambios de datos:** el modelo, el reducer y los validadores no cambian. `session.step` es solo la posición de navegación: una sesión guardada con el recorrido de 7 pasos se abre en el paso equivalente más cercano (se recorta a 5) sin perder datos.
- **Iconos:** los emojis se sustituyeron por una familia SVG propia (`src/components/icons.ts`, `Icon.tsx`): rejilla 24, trazo 2, tinte desplazado, `currentColor`, siempre `aria-hidden` y acompañados de texto. `emojis.ts` se eliminó (sus mapas por tarjeta y por área no se usaban).
- **E2E:** `baseURL` pasa a `/brujula/` y las rutas de los tests son relativas (la base de GitHub Pages había roto los e2e).

## Rediseño visual

- Tipografía propia autoalojada: Fraunces (títulos) y Figtree (cuerpo), subconjunto latino, sin peticiones externas. Ambas con licencia OFL (paquetes `@fontsource-variable`).
- Tarjetas y propuestas con superficie plana; sin marcas de agua ni rotaciones. Guía en `DESIGN.md`.
- Comprobado: lint, typecheck, 209 pruebas, build y 37 e2e (una prueba de comparación falló una vez por tiempo de espera y pasó al repetirla).

## Pendiente (requiere personas o entornos reales, o decisiones de producto)

1. Navegadores: offline y app completa solo probados en Chromium. Falta Firefox y Safari.
2. Accesibilidad real: lector de pantalla, revisión manual de contraste, teclado en todo el flujo, zoom 200 % real (hoy aproximado a 720 px) y 320 px en navegador real.
3. Hosting: CSP de `public/_headers` sin comprobar en servidor HTTPS. Sin despliegue (ver `docs/despliegue.md`).
4. Verificación offline y de actualización del service worker en navegador real (checklist en `docs/despliegue.md`).
5. Licencias de dependencias y de `public/assets/brujula/`: origen de los activos por confirmar.
6. Revisión clínica, legal y de seguridad (exigida por `CLAUDE.md`).
7. Decisiones de producto: cifrado en IndexedDB, uso con datos reales, hipótesis de monetización (S/ 19.90).
8. Retención de revisiones (hoy sin límite) y si las revisiones de un respaldo se añaden al historial.
9. Git: no hay commits; los cambios están en el árbol de trabajo.

## Riesgos y límites

- Producto conceptual. Requiere revisión clínica, legal y de seguridad antes de producción.
- IndexedDB no cifra. Otras personas del mismo dispositivo podrían acceder a lo guardado.
- Los respaldos JSON no están cifrados. Quien tenga el archivo puede leerlo.
- Las valoraciones 0–10 son personales: no son una escala validada ni una calificación.
- No se afirma cumplimiento WCAG certificado, eficacia clínica ni preparación para producción.
- Borrar en Brújula no elimina copias de respaldo del navegador, del sistema ni archivos ya descargados.

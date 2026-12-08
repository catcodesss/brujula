# Entrega — Brújula (piloto local)

Estado: **piloto local para revisión. No está desplegado, no es un producto validado y no se
declara preparado para producción.** Brújula es un explorador de valores basado en ACT, una
herramienta complementaria de reflexión. No es una prueba psicológica, no diagnostica y no sustituye
atención profesional. Requiere revisión clínica, legal y de seguridad antes de cualquier uso con
personas reales. Todos los datos de pruebas y ejemplos son ficticios.

## 1. Arquitectura

- SPA estática: React 19 + TypeScript + Vite. Rutas con React Router 7.
- Sin backend propio, sin API, sin telemetría, sin CDN ni fuentes remotas.
- Almacenamiento: IndexedDB en el navegador, **solo tras consentimiento explícito**. Por defecto
  "Usar sin guardar" (la sesión existe solo en la pestaña).
- Service worker generado en build (`dist/sw.js`) que precachea solo el shell y los assets. No
  cachea datos del usuario.
- Vistas: consultante (`/explorar`, `/historial`, `/privacidad`, `/comparar`) y profesional
  (`/profesional`). Separar vistas **no es control de acceso**.

Estructura de código: ver `CLAUDE.md` (sección Estructura).

## 2. Versiones

Desde `package.json` (rangos) y dependencias instaladas en la última ejecución:

| Componente | Versión declarada |
| --- | --- |
| react / react-dom | ^19.3.1 |
| react-router-dom | ^7.18.7 |
| vite | ^8.4.0 (instalada 8.4.2) |
| typescript | ~7.0.2 |
| vitest | ^5.1.2 (instalada 5.1.2) |
| @playwright/test | instalada 1.65.2 (devDependency, E2E) |
| oxlint | ^1.94.0 |
| axe-core | ^4.14.1 |

## 3. Instrucciones

Requisito: Node.js y npm. Desde la carpeta `brujula/`:

```powershell
npm ci
npm run dev
npm run build
npm run preview
```

Comprobaciones:

```powershell
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

`npm run test:e2e` usa Playwright. Si Playwright no tiene su propio navegador instalado, puede
indicarse un Chrome existente con la variable `BRUJULA_CHROME` (ruta a `chrome.exe`). En esta
ejecución se usó un Chromium 149 ya presente en la caché local, porque la revisión exacta de
Playwright (1255) no estaba descargada. No se descargó ningún navegador nuevo.

## 4. Hosting estático

- Publicar la carpeta `dist/` tras `npm run build`. Requiere **HTTPS** fuera de `localhost` (el
  service worker lo exige).
- Fallback SPA: `public/_redirects` (formato Netlify / Cloudflare Pages). Otros hostings necesitan
  su regla equivalente.
- Cabeceras recomendadas en `public/_headers` (CSP). **No verificadas contra un hosting real.**
- Detalle y lista de comprobaciones: `docs/despliegue.md`.

## 5. Modelo de datos

- Esquema v1 (`src/domain/types.ts`, `src/domain/validate.ts`). Entidades: sesión (áreas, tarjetas
  propias, selecciones, grupos, direcciones, valoraciones, acciones, notas profesionales,
  resumen), revisiones y consentimiento.
- Valoración: `null` = "no registrado"; `0` es un valor válido.
- IndexedDB (`src/storage/schema.ts`, `src/storage/repository.ts`). Almacenes: sessions, revisions,
  settings.
- Exportaciones: PDF por CSS de impresión (con confirmación), respaldo JSON (versionado, validado
  antes de importar, nunca fusiona en silencio) y transferencia JSON para Trayectoria
  (`docs/interoperabilidad.md`).

## 6. Límites de privacidad

- **IndexedDB no cifra.** Otras personas con acceso al mismo dispositivo o perfil podrían leer lo
  guardado.
- Los respaldos JSON no están cifrados.
- Borrar en Brújula no elimina copias del navegador, del sistema, de otros dispositivos ni archivos
  ya descargados.
- El espacio profesional muestra un aviso de acceso, pero no protege nada.
- No hay telemetría, pero el hosting (logs de servidor) está fuera del control de la app.
- Borrar y exportar son gratuitos y no se bloquean.

## 7. Monetización

Solo documentada como **hipótesis**: pago único de S/ 19.90, rango S/ 15–25. Sin checkout, sin
paywall, sin publicidad. Decisión futura. El acceso a registros propios y el borrado siempre serán
libres.

## 8. Dependencias, licencias y activos

- Dependencias de producción: react, react-dom, react-router-dom. El resto son de desarrollo.
- Licencias: **no verificadas de forma exhaustiva en esta entrega.** Pendiente de revisión.
- Activos: SVG y PNG de `public/assets/brujula/` entregados por el propietario; no se regeneran.
  Su licencia y origen deben confirmarse por el propietario.
- Sin fuentes ni recursos remotos (comprobado por `src/security/audit.test.ts`).

## 9. Resultados de verificación (última ejecución)

| Comando | Resultado |
| --- | --- |
| `npm run lint` | Exit 0. 1 aviso ya existente en `HistoryPage.tsx` (setState en efecto). |
| `npm run typecheck` | Exit 0. |
| `npm test` | 23 archivos, 204 pruebas: todas pasan. |
| `npm run build` | Exit 0. Genera `dist/sw.js`. |
| `npm run test:e2e` | 34 pasan, 0 fallan (`e2e/matrix.spec.ts` 15, `e2e/casos-restantes.spec.ts` 10, `e2e/cierre-fase12.spec.ts` 9). |

Última ejecución completa: 2026-12-08, Windows 11, Chromium 149 (caché local de Playwright). Lint: 1 aviso ya existente (`HistoryPage.tsx`).

**Correcciones hechas durante el QA** (cada una verificada con la prueba correspondiente):

1. Service worker: el precache guardaba JS y CSS con `Content-Encoding: gzip` sobre un cuerpo ya descomprimido; sin red no cargaban. Ahora se guarda una copia limpia (`src/pwa/service-worker.template.js`). Casos 21 y 22.
2. Importación como copia nueva: la copia volvía al paso 0 y el aviso quedaba oculto. `src/export/BackupImport.tsx` conserva el paso actual. Caso 15.

## 10. Matriz de QA

Leyenda: **PASS** (verificado en navegador), **FAIL** (falló en navegador), **NO EJECUTADO**
(no hay prueba E2E; puede estar cubierta por pruebas unitarias, indicado en la columna de
evidencia). Evidencias: `e2e/matrix.spec.ts`, `docs/evidencia/`, pruebas `src/**/*.test.*`.

| # | Caso | Esperado | Observado | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- |
| 1 | Flujo completo invitado | Llega al paso 7 sin registrar | Llega al paso 7, muestra "Usando sin guardar" | PASS | matrix.spec.ts |
| 2 | Recarga temporal sin registro | Vuelve al inicio, sin datos | Sin datos tras recargar | PASS | matrix.spec.ts |
| 3 | Persistencia con consentimiento | Datos tras recargar | Área marcada tras recargar | PASS | matrix.spec.ts |
| 4 | Abandonar y reabrir | Reabrir desde /historial | Área marcada tras "Editar" | PASS | matrix.spec.ts |
| 5 | Área/valor propios | Crear área propia y dirección propia | Área propia añadida y visible; direcciones propias creadas en E2E (casos 7, 8, 11) | PASS | casos-restantes.spec.ts; cierre-fase12.spec.ts |
| 6 | Descarte reversible y agrupación | «Deshacer» restaura; agrupación de tarjetas | Descarte con deshacer y grupo creado con dos tarjetas | PASS | matrix.spec.ts; cierre-fase12.spec.ts |
| 7 | Origen social y propio coexistentes | Ambos orígenes a la vez | Dos direcciones, una con origen social y otra propio, visibles en el resumen | PASS | cierre-fase12.spec.ts |
| 8 | Barrera ambiental | Se registra la barrera | Barrera registrada en la acción y visible | PASS | cierre-fase12.spec.ts |
| 9 | Valoración 0 y null | 0 válido, null = no registrado | «0 de 10» se muestra; «Sin valor» vuelve a no registrado | PASS | casos-restantes.spec.ts |
| 10 | Omisión de mapa y acción | Se puede omitir | Llega al resumen omitiendo los pasos 5 y 6 | PASS | casos-restantes.spec.ts |
| 11 | Varias acciones | Varias acciones por dirección | Dos acciones guardadas para la misma dirección | PASS | cierre-fase12.spec.ts |
| 12 | Resumen editado y regeneración | Prosa editada se conserva al regenerar con confirmación | Con una dirección creada: texto propio guardado y conservado al regenerar | PASS | casos-restantes.spec.ts |
| 13 | PDF: exclusiones y texto largo | Exclusiones aplicadas, sin truncar | Área desmarcada no aparece en el documento. Texto largo no probado en E2E | PARCIAL | cierre-fase12.spec.ts; `document.test.ts` |
| 14 | Importación inválida | Rechazada con "No se importó nada" | Mensaje visible, nada importado | PASS | matrix.spec.ts |
| 15 | Importación duplicada | Ofrece copia nueva o cancelar | Ofrece «Importar como copia nueva»; importa y muestra el aviso. **Bug corregido**: la copia volvía al paso 0 y el aviso quedaba oculto | PASS (tras corrección) | casos-restantes.spec.ts |
| 16 | Revisión y restauración | Restaurar crea revisión nueva | Restaurar añade una revisión nueva y el aviso lo confirma | PASS | cierre-fase12.spec.ts |
| 17 | Purga de todas las versiones | Borra sesiones y revisiones | Tras «Borrar todo», las stores de sesiones y revisiones quedan en 0 (lectura directa de IndexedDB) | PASS | matrix.spec.ts; cierre-fase12.spec.ts |
| 18 | Modo profesional sin falsas garantías | Aviso visible de acceso | Aviso «No es una autenticación ni una barrera de seguridad» visible; sin palabras de cifrado o seguridad | PASS | casos-restantes.spec.ts |
| 19 | Comparación sin inferencia | Solo datos de las sesiones elegidas | Dos sesiones elegidas, comparación ejecutada, tabla visible y sin lenguaje de mejora. Valores de la tabla no verificados en E2E | PARCIAL | cierre-fase12.spec.ts; `compare.test.ts` |
| 20 | JSON Trayectoria | Sin alias, notas ni revisiones | Descarga con schemaVersion 1 y targetApp trayectoria; sin alias, notas ni revisiones | PASS | cierre-fase12.spec.ts |
| 21 | Offline: navegación interna | Ruta responde sin red | Navega sin red | PASS | matrix.spec.ts |
| 22 | Offline: recarga de la portada | Recarga responde sin red | Pasa tras corregir el service worker. Causa: el precache guardaba los JS/CSS con cabecera `Content-Encoding: gzip` sobre un cuerpo ya descomprimido, y el navegador no podía cargarlos desde caché. Ahora se guarda una copia limpia (`service-worker.template.js`). Precondición: el service worker debe controlar la página (primera visita sin control: no hay caché que servir). | PASS (tras corrección) | matrix.spec.ts |
| 23 | 320 px sin desbordamiento | Sin scroll horizontal | Sin desbordamiento en /, /explorar, /privacidad, /comparar | PASS | matrix.spec.ts |
| 24 | 390 px sin desbordamiento | Idem | Idem | PASS | matrix.spec.ts |
| 25 | 768 px sin desbordamiento | Idem | Idem | PASS | matrix.spec.ts |
| 26 | 1440 px sin desbordamiento | Idem | Idem | PASS | matrix.spec.ts |
| 27 | Zoom 200 % (aprox. 720 px) | Sin desbordamiento | Sin desbordamiento en /explorar | PASS (aproximación, no es zoom real) | matrix.spec.ts |
| 28 | Teclado y foco visible | Operable solo con teclado | Tab llega a «Comenzar exploración», foco con contorno visible y Enter entra al flujo | PASS | casos-restantes.spec.ts |
| 29 | Contraste | AA | axe-core (regla color-contrast, WCAG 2 AA) sin violaciones en /, /explorar, /privacidad, /profesional, /comparar. Solo automatizado: no sustituye revisión manual | PASS (automatizado) | casos-restantes.spec.ts |

Revisión visual: capturas de la portada y de /explorar a 320 y 1440 px en `docs/evidencia/`.
Revisada la de /explorar a 320 px: sin desbordamiento, texto legible, estados de guardado visibles.

## 11. Riesgos pendientes

- Offline verificado con Playwright en Chromium, no en varios navegadores reales. Una recarga sin red
  justo tras la primera visita falla si el service worker aún no controla la página (comportamiento
  normal de un service worker; se documenta como límite).
- Quedan parciales: caso 13 (texto largo en PDF), caso 19 (valores de la tabla de comparación no verificados en E2E). El caso 5 se interpreta como área y dirección propias.
- Contraste: solo automatizado con axe-core (regla color-contrast) en cinco rutas. Revisión manual, lector de pantalla y teclado completo no hechos.
- CSP no verificada en hosting real.
- Licencias de dependencias y activos no verificadas exhaustivamente.
- Aviso existente en `HistoryPage.tsx` (setState dentro de efecto).
- Revisiones sin límite de retención; las revisiones de un respaldo no se añaden al historial.
- Fase 06: etiquetas muy largas y movimiento reducido sin pruebas.
- `/acerca` sigue siendo un shell.

## 12. Pasos para revisión

- **Clínica:** revisar el marco ACT, el lenguaje de las tarjetas y el texto del resumen. Confirmar
  que no sugieren diagnóstico ni eficacia.
- **Legal:** revisar la política de privacidad (`/privacidad`), el aviso de no cifrado, licencias de
  dependencias y activos, y la hipótesis de monetización.
- **Seguridad:** revisar la CSP, el service worker, la validación de importaciones y la ausencia de
  cifrado. Probar en hosting real con HTTPS.
- **Usabilidad y accesibilidad:** prueba con teclado, lector de pantalla, zoom real y contraste.
- **Datos:** confirmar que no se introducen datos reales hasta completar las revisiones anteriores.

## 13. Criterios de salida

Para pasar de piloto local a piloto con personas:

1. Todos los casos de la matriz en PASS o con decisión documentada (sin NO EJECUTADO ni FAIL sin
   resolver).
2. Caso 22 (offline) verificado en navegador real.
3. Contraste AA y teclado medidos y registrados.
4. CSP verificada en hosting real con HTTPS.
5. Revisión clínica, legal y de seguridad completadas y registradas.
6. Licencias y origen de activos confirmados.
7. Decisión explícita sobre cifrado y sobre el uso con datos reales.

No se afirma eficacia clínica, auditoría, cumplimiento WCAG certificado ni preparación para
producción.

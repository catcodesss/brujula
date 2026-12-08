# Accesibilidad: qué se comprueba y qué no

Estado: **revisión parcial. No hay certificación WCAG.** Brújula no declara cumplimiento WCAG
certificado ni auditoría externa.

## Comprobado automáticamente

- **axe-core** (`src/security/axe.test.tsx`) sobre `/`, `/explorar`, `/profesional`, `/historial`,
  `/privacidad`, `/comparar` y la página de no encontrada. Sin violaciones.
  - Control negativo: una imagen sin texto alternativo sí se detecta.
- Estructura y semántica en el código: enlace de salto "Saltar al contenido", landmarks (`header`,
  `nav`, `main`, `footer`), `lang="es"`, título de documento por ruta (`usePageTitle`), foco al
  cambiar de paso (`StepLayout`), aviso de error con `role="alert"` solo para errores, aviso de
  actualización con `aria-live="polite"`.
- Movimiento reducido: `prefers-reduced-motion` en `base.css` y `explore.css`.

## Límites de las pruebas automáticas

- jsdom **no calcula el contraste real** ni el diseño: la regla `color-contrast` está desactivada.
  El contraste AA está pendiente de medición en navegador real.
- jsdom no hace reflow: **zoom 200 %, 320 px y el orden visual** no se han comprobado.
- axe detecta una fracción de los problemas. Una prueba sin errores no significa que la página sea
  accesible.

## Pendiente de verificación manual

- Teclado completo en navegador real (recorrer los pasos de Explorar, el mapa, los diálogos).
- Lector de pantalla: **pendiente** (no disponible en este entorno). Hay que probar con al menos un
  lector en navegador real antes de afirmar algo sobre él.
- Zoom 200 % y 320 px sin pérdida de contenido ni scroll horizontal.
- Contraste AA medido en los estados de foco y en los textos de error.
- Alternativa textual del mapa: la tabla equivalente existe; hay que comprobar que es navegable.

## Decisiones ya tomadas

- Los gráficos (radar y mapa superpuesto) son decorativos (`aria-hidden`) y van acompañados de una
  tabla con los mismos datos.
- Un valor no registrado se lee como "no registrado", nunca como cero.

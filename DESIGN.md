# DESIGN.md — Brújula

Guía corta para quien (persona o agente) toque la interfaz. Tokens en `src/styles/tokens.css`.

## Principios
- Calmado, cercano y claro. Es una herramienta de reflexión: nada de ruido visual ni de gamificación.
- Superficies planas: sin sombras decorativas, sin marcas de agua ni rotaciones. Un color de énfasis (`--petroleo`) y el resto neutros. La única excepción al plano son las áreas elegidas (paso 1).
- Las áreas elegidas tienen un degradado oscuro propio según su posición (`--tile-1`, `--tile-2`), con texto e icono en blanco. En el resto de controles el color no se reparte por posición.
- **Sin emojis.** Los iconos son una familia SVG propia (`src/components/icons.ts`, componente `Icon`). Decorativos con `aria-hidden`; el significado lo lleva siempre el texto.
- Contraste AA mínimo (4,5:1). Foco visible global de 3 px.
- Sin peticiones externas: las fuentes están autoalojadas (`src/styles/fonts.css`, subconjunto latino).

## Tipografía
- Títulos: Fraunces Variable (`--font-editorial`). Cuerpo: Figtree Variable (`--font-body`).
- Para añadir un icono: dibujarlo en `icons.ts` (rejilla 24, trazo 2, remates redondos, tinte desplazado 1,5 px al 20 %).

## Skills de diseño (`.claude/skills/`, solo en local: no están en el repositorio)
`impeccable`, `web-design-guidelines`, `ui-ux-pro-max`, `accessibility` (copiadas de Cadena Viva). Las reglas del proyecto (`CLAUDE.md`) mandan sobre las skills: sin gamificación, sin CDN, sin fuentes remotas.

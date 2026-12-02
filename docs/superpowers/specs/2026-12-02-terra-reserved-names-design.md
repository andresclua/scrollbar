# Scrollbar 2.0 — nombres reservados de Terra — diseño

Fecha: 2026-12-02 · Estado: aprobado por Andrés ("dale sí") · Cambio con ruptura de compatibilidad (2.0.0)

## Intención

Las clases que genera la librería deben respetar las palabras reservadas de Terra (skill `terra:component`, "BEM — Reserved Element Names Only" y "Reserved Modifiers Only"). Hoy no lo hacen: `__track`, `__thumb`, `--is-dragging`, y también `--y`, `--x`, `--page`.

## Reglas de Terra que aplican (copiadas del skill)

- Elementos tras `__`: `hd bd ft wrapper item list-item item-left item-right list-group` · `title subtitle content date category author` · `btn link icon badge pill logo` · `media media-wrapper video artwork` · `dash overlay loader ft-items bg-items`.
- Modificadores tras `--`: `is-hidden is-active is-scroll is-loading is-loaded` · `fade fade-in fade-out slide-in slide-out` · `second third fourth fifth sixth seventh eighth ninth tenth` · (solo formularios) `valid error disabled focused required`.
- Las clases BEM deben reflejar el anidado real del DOM: un elemento dentro de `__overlay` se llama `__overlay__item`. Anidado máximo: 5 niveles.

## Mapa de nombres (decidido)

| 1.x | 2.0 |
|---|---|
| `.c--scrollbar-a__track--y` | `.c--scrollbar-a__overlay` con `data-scrollbar-axis="y"` |
| `.c--scrollbar-a__track--x` | `.c--scrollbar-a__overlay` con `data-scrollbar-axis="x"` |
| `.c--scrollbar-a__track--page` | `.c--scrollbar-a__overlay` con `data-scrollbar-page` (además del eje) |
| `.c--scrollbar-a__thumb` | `.c--scrollbar-a__overlay__item` (hijo del overlay) |
| `.c--scrollbar-a--is-dragging` (`draggingClass`) | `.c--scrollbar-a--second` |
| `.c--scrollbar-a--is-active` (`activeClass`) | sin cambio (ya reservado) |
| `.c--scrollbar-a__content` | sin cambio (ya reservado) |

Las opciones siguen llamándose `baseClass`, `activeClass` y `draggingClass`; solo cambia el valor por defecto de `draggingClass`. Los atributos `data-scrollbar-style`, `-autohide`, `-both`, `-css`, `-disabled`, `-layout`, `-base`, `-page` (style de la hoja) y `data-scrollbar-theme` no cambian de significado; el atributo de pista `data-scrollbar-page` es nuevo y se pone en las pistas, no en el host.

## Objetivos

- Ninguna clase generada por la librería (JS, SCSS, CSS compilado, temas, panel, docs) usa una palabra no reservada.
- La cascada no cambia: toda regla que antes ganaba a otra sigue ganando (los selectores nuevos tienen otra especificidad: `.overlay[data-scrollbar-axis='y']` es (0,2,0) frente a (0,1,0) de `.track--y`; hay que recalcular y mantener los resultados).
- Un test guarda la regla para siempre: recorre las clases generadas y falla si aparece una palabra no reservada.
- Un test de equivalencia sigue demostrando que el CSS compilado de 2.0 es el de 1.0.0 con los nombres renombrados (mapa de renombrado aplicado sobre la instantánea de 1.0.0).

## No objetivos

- Auditar el CSS del sitio de demo con las reglas de Terra (sus clases `c--hero-a`, etc. son del sitio, no de la librería). Queda como opción posterior (`terra:audit`).
- Cambiar nombres de opciones, atributos `data-*` existentes, ni el comportamiento.
- Alias de compatibilidad para los nombres 1.x (es una 2.0 limpia; el changelog trae la tabla de migración).

## Restricciones

- Commits de Andrés, sin `Co-Authored-By`. Nada de push ni `npm publish` sin su OK explícito.
- Versión `2.0.0` (decisión de Andrés al aprobar la propuesta recomendada).
- El skill debe saber que 2.x usa estos nombres y que 1.x usa los antiguos (verifica la versión instalada y avisa).

## Decisiones mías (a revisar)

- Los ejes y la página se marcan con atributos de datos en lugar de modificadores ordinales (`--second`/`--third`), porque no son variantes visuales y las reglas de Terra solo restringen clases.
- `activeClass` se queda en `--is-active` (reservado); solo `draggingClass` pasa a `--second`, igual que `clickingClass` en `custom-cursor`.
- No hay alias retrocompatibles.

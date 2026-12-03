# Scrollbar 3.0 — nombres propios de la librería — diseño

Fecha: 2026-12-03 · Estado: aprobado por Andrés ("puedes implementarlo ahora") · Cambio con ruptura de compatibilidad (3.0.0)

Prototipo interactivo de la nomenclatura: https://claude.ai/artifact/TKfNMz8ka69c6y5zL51FBF (es una maqueta, no usa el paquete).

## Intención

En 2.0.0 las clases generadas se forzaron a las palabras reservadas de Terra (`c--scrollbar-a`, `__overlay__item`, `--second`). El resultado cumple la lista pero no su significado: en Terra los ordinales (`--second`) son variantes visuales que pone el markup, y aquí `--second` era un estado de arrastre que pone el JS; las variantes (`thin`, `rail`) iban en atributos `data-*`.

Andrés quiere que el scrollbar haga lo mismo que SliderKit: la librería pública tiene su propia nomenclatura, sin `c--`, sin letra y sin depender de Terra; un proyecto Terra pone al lado su clase hermana (`c--scrollbar-a`) y estila desde ahí con la nomenclatura de la librería.

## Objetivos

- La librería genera solo estas clases:

| Qué es | 2.0.0 | 3.0.0 |
|---|---|---|
| Contenedor | `c--scrollbar-a` | `scrollbar` |
| Contenido | `c--scrollbar-a__content` | `scrollbar__content` |
| Pista | `c--scrollbar-a__overlay` | `scrollbar__wrapper` |
| Eje | `[data-scrollbar-axis="y\|x"]` | `scrollbar__wrapper--y`, `scrollbar__wrapper--x` |
| Pista de página | `[data-scrollbar-page]` | `scrollbar__wrapper--page` (además del eje) |
| Thumb | `c--scrollbar-a__overlay__item` | `scrollbar__item` (hijo de `__wrapper`, nombre plano) |
| Haciendo scroll | `c--scrollbar-a--is-active` | `scrollbar--is-scrolling` |
| Arrastrando | `c--scrollbar-a--second` | `scrollbar--is-active` |
| Variantes | `[data-scrollbar-style="thin\|rail"]` | `scrollbar--secondary` / `scrollbar--tertiary` (`primary` = base, sin modificador) |

- La opción `style` pasa de `'pill' | 'thin' | 'rail'` a `'primary' | 'secondary' | 'tertiary'` (por defecto `'primary'`). En modo `css`, `secondary` se traduce a `scrollbar-width: thin` y el resto a `auto` (como hacía `thin`). Los temas que recomendaban un estilo pasan a recomendar el equivalente (`pill`→`primary`, `thin`→`secondary`, `rail`→`tertiary`).
- Nombres fijos: se eliminan las opciones `baseClass`, `activeClass` y `draggingClass` y la variable SCSS `$base-class`.
- Variables SCSS con prefijo: `$scrollbar-width`, `$scrollbar-radius`, `$scrollbar-thumb`, `$scrollbar-thumb-hover`, `$scrollbar-track`, `$scrollbar-track-rail` (y `$scrollbar-theme`). `sb.thin` pasa a `sb.secondary` y `sb.rail` a `sb.tertiary` (mismo argumento `$fixed`); `sb.base`, `sb.autohide`, `sb.all` y el resto no cambian de nombre.
- Los atributos de configuración se quedan como están: `data-scrollbar-autohide`, `-both`, `-css`, `-disabled`, `-theme`, y los marcadores de `<style>` inyectado (`data-scrollbar-layout`, `data-scrollbar-base`). Desaparecen `data-scrollbar-axis`, `data-scrollbar-page` (en las pistas) y `data-scrollbar-style`.
- Los cinco temas, `themes.css` y el panel de Styling de la demo se quedan, solo renombrados.
- Las reglas inyectadas por el JS pasan a clases simples (`.scrollbar__wrapper--y`), sin el truco de especificidad por atributo. Se borran de docs y skill los párrafos de especificidad (0,2,0)/(0,3,0) y se reescriben con las especificidades nuevas.
- Proyecto Terra: la documentación y el skill explican la clase hermana y el paso de añadir `'scrollbar'` a `stylelint-terra/flexible.mjs` (como ya está `'slider'`). Comprobado: con esa línea, un `_c--scrollbar-a.scss` que usa `.scrollbar__wrapper`, `.scrollbar--is-active`, `.scrollbar--secondary` y `.scrollbar__wrapper--y` pasa sin errores; sin ella da 4 errores.
- Migración: tablas 2.0 → 3.0 y 1.x → 3.0 en CHANGELOG, readme y `skill/references/migration.md`, con un aviso explícito de que `--is-active` cambia de significado (en 2.0 era "haciendo scroll", en 3.0 es "arrastrando").
- Tests: `terra-reserved.test.js` se sustituye por un test que recorre todas las clases generadas (DOM, estilos inyectados, CSS compilado, temas) y falla si alguna no está en la lista de arriba o empieza por `c--`. `stale-names.test.js` pasa a vigilar los nombres 2.0 (y 1.x), con la misma lista blanca de docs de migración. El resto de la suite debe seguir pasando con los nombres nuevos.

## No objetivos

- Alias de compatibilidad con 2.0 o 1.x.
- Cambiar comportamiento, modos (`native`, `css`, `simulated`), opciones que no sean las tres de clases, o el aspecto de los temas.
- Editar `stylelint-terra` en punky o en proyectos existentes (se documenta; el cambio en punky lo decide Andrés aparte).

## Antigoals

- Que algún estado o variante vuelva a expresarse con ordinales o con palabras de Terra por obligación.
- Que la cascada cambie: toda regla que en 2.0 ganaba a otra sigue ganando (los temas sobre la base, secondary/tertiary sobre la base, autohide).
- Que un contenedor sin instancia, desactivado, destruido o en modo `css` pierda su barra nativa (hoy eso cuelga de `data-scrollbar-style`; ver más abajo).

## Restricciones

- Commits de Andrés, sin `Co-Authored-By`. Nada de push ni `npm publish` sin su OK explícito.
- Versión 3.0.0.
- El skill detecta la versión instalada y avisa si el proyecto usa nombres 2.x o 1.x.

## Enfoques considerados

1. **Nombres propios + `flexible.mjs` (elegido).** La librería usa `scrollbar*` con modificadores descriptivos; Terra lo acepta igual que SliderKit, marcando la familia como flexible en su linter. Coste: en ese archivo el linter no valida nada más (anidado, IDs).
2. **Nombres propios pero solo modificadores reservados** (`--is-scroll`, `--is-active`, `--second` para thin). Pasaría el linter sin tocarlo, pero vuelve a atar la librería a Terra y repite el error de usar ordinales para cosas que no son variantes.
3. **Quedarse en 2.0.** No resuelve el problema de significado.

## Decisiones de Andrés

- Seguir el modelo de SliderKit con clase hermana `c--scrollbar-a`.
- `scrollbar__wrapper` para la pista y `scrollbar__item` para el thumb.
- `scrollbar--is-scrolling` y `scrollbar--is-active` para los estados.
- Variantes por número (`primary`/`secondary`/`tertiary`) en lugar de por aspecto.
- Bloque `scrollbar`, igual al nombre del paquete (como `sliderkit`); `scroll-bar` descartado.
- El arreglo sin publicar `edbed76` entra en la 3.0.0; no se publica 2.0.1 antes. El CHANGELOG lo recoge en la entrada 3.0.0.

(Las tres últimas: propuestas mías en el artifact, aprobadas con "puedes implementarlo ahora".)

## Decisiones mías (a revisar)

- Riesgo aceptado del bloque `scrollbar`: un `.scrollbar` ajeno en la misma página recibiría solo el layout inyectado a especificidad cero. Se documenta en las limitaciones conocidas del readme.
- Elementos planos (`scrollbar__item`, no `scrollbar__wrapper__item`), como SliderKit.
- Eje y página como modificadores del `__wrapper`; `autohide`, `both`, `css`, `theme` siguen como atributos.
- Opciones de clase eliminadas.
- Temas y panel de Styling se quedan.
- `flexible.mjs` como vía para Terra.
- Quién pone la clase `scrollbar`: el markup, como hoy con `c--scrollbar-a` (el proyecto escribe `c--scrollbar-a scrollbar` y `scrollbar__content`). Así el layout `:where(.scrollbar)` sobrevive a `destroy()`, `disable` y a las instancias inertes igual que en 2.0, sin cambio de comportamiento. El constructor sigue lanzando error si falta `.scrollbar__content`.
- Modo página: `<body>` recibe solo los modificadores (`scrollbar--secondary`, `--tertiary`, `--is-scrolling`, `--is-active`), nunca el bloque `scrollbar`, igual que en 2.0 body no llevaba la clase base. Las reglas de secondary, tertiary, autohide y temas se escriben sobre el modificador (`.scrollbar--secondary > .scrollbar__wrapper--y`), que vale para contenedor y body; las reglas de layout y de ocultar la barra nativa, que cuelgan de `.scrollbar`, no tocan body.
- El test de clases cubre solo lo que sale de la librería: DOM generado, estilos inyectados, `dist/style.css`, `themes.css` y el CSS que compila el partial SCSS. El CSS del sitio de demo queda fuera (tiene sus propias clases `c--`).

## Lo que queda al builder

- Qué marca sustituye a `data-scrollbar-style` como "hay una instancia activa" para ocultar la barra nativa solo entonces (antigoal de arriba), siempre que los tests de `hide-scope`, `css-mode` y `layout` sigan pasando.
- Cómo se reescribe el test de equivalencia de estilos (`style-equivalence.test.js`): mapa de renombrado 2.0 → 3.0 sobre la instantánea, o instantánea nueva justificada.
- Orden de los cambios y reparto en commits.

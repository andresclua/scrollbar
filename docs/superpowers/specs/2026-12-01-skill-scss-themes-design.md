# Scrollbar 1.1 — SCSS partial, themes, body example and a Claude skill — diseño

Fecha: 2026-12-01 · Estado: pendiente de aprobación · Parte de `@andresclua/scrollbar` 1.0.0 (ya publicado en GitHub)

## Intención y por qué

Andrés no usa variables CSS: escribe SCSS anidado con BEM (como en `custom-cursor`). Hoy `style.css` solo ofrece una vía con variables CSS. Además quiere trabajar rápido en sus proyectos: un **skill de Claude Code** que se instala dentro del proyecto, le hace preguntas paso a paso (human-in-the-loop) y le monta la configuración de la librería (opciones de la API, SCSS mínimo, tema, integración con su framework). Y quiere ver, en el sitio, qué lleva el SCSS para copiar solo lo mínimo, con opciones de temas, y un ejemplo que aplique la librería al `body`.

## Objetivos

1. **Parcial SCSS publicado** (`@andresclua/scrollbar/scss`): variables SCSS configurables (`@use … with (...)`), mixins por bloque y SCSS anidado BEM. Sin variables CSS obligatorias.
2. **Una sola fuente de verdad visual**: `style.scss` (la vía CSS con variables) se genera con los mismos mixins, pasándoles `var(--scrollbar-*)` como valores. No hay dos copias que se desincronicen.
3. **Temas**: cinco presets (light, dark, neon, paper, glass) como mapas SCSS (`$themes`), con un mixin `theme($name)`; además `dist/themes.css` con los mismos presets como bloques `[data-scrollbar-theme='neon']` para quien use CSS.
4. **Panel "Styling" en la página de API**: elegir bloques (base obligatoria; thin, rail, autoHide, css-mode, reduced-motion opcionales), tema y formato de salida (SCSS anidado o CSS con variables), ver cuántas líneas lleva cada bloque, y copiar lo mínimo.
5. **Ejemplo del body**: el ejemplo "Smooth page scroll" pasa a ser "Page scrollbar": la barra de toda la página con interruptor de scroll suave, selector de estilo y de tema en vivo.
6. **Skill `scrollbar` dentro del paquete npm** (`skill/`), instalable copiándolo a `.claude/skills/scrollbar/`, y un **botón de descarga** en el sitio que baja el mismo skill como `.zip`.
7. **Guías de instalación de estilos** para CSS y para SCSS, en tres sitios con el mismo contenido: la sección "Styling" del readme, una pestaña "Install" en el sitio (página de API) y `skill/references/install.md`.

## No objetivos

- Un CLI o `bin` de instalación (basta con un `cp -r`, documentado).
- Que el skill consulte documentación en la red (usa los archivos instalados).
- Soporte para otros agentes que no sean Claude Code en esta versión (el formato `SKILL.md` es estándar, pero no se prueba en otros).
- Cambios de comportamiento de la librería (JS) o de su API. 1.1.0 es aditivo.
- Un editor visual de temas libres (los temas son presets; los colores propios se piden en el skill o se editan en el SCSS).

## Anti-objetivos

- Que el skill escriba archivos en el proyecto sin mostrar antes el SCSS y el código y recibir aprobación.
- Que el skill invente opciones o valores por defecto que no existen en la versión instalada.
- Que `style.css` cambie visualmente respecto a 1.0.0 al refactorizarlo sobre los mixins (el resultado compilado debe ser equivalente).
- Que el SCSS del consumidor dependa de `thumbColor`, `trackColor` o `width` de la API (esas opciones solo alimentan las variables CSS).

## Restricciones

- JS vanilla, sin dependencias nuevas en runtime. Una devDependency solo para el sitio (zip en el navegador).
- `package.json`: `files` incluye `dist`, `scss` y `skill`; `exports` añade `./scss/*`; `sideEffects` sigue siendo `["*.css"]`. El tarball sigue sin contener `src/`, `docs/` ni `tests/`.
- Versión `1.1.0`, entrada nueva en `CHANGELOG.md`. Los commits son de Andrés, sin `Co-Authored-By` (decisión suya).
- Convenciones del repo: SCSS anidado con BEM `c--scrollbar-a`, English en docs y código, español en la conversación.
- Los textos del skill están en inglés y le dicen a Claude que converse en el idioma del usuario.

## Enfoques considerados

| Enfoque | Pros | Contras | Decisión |
|---|---|---|---|
| 1. Skill autónomo solo en el sitio | Cero instalación | Se desincroniza con la API | Descartado |
| 2. Skill dentro del paquete npm + botón del sitio con el mismo zip | Coincide con la versión instalada, una sola fuente, el botón y el `cp` entregan lo mismo | Unos KB más en el tarball | **Elegido por Andrés** |
| 3. Skill que consulta docs en vivo | Siempre actualizado | Depende de la red, frágil | Descartado |

## Diseño

### 1. Parcial SCSS (`scss/`)

```
scss/
  _index.scss        # forward de todo; punto de entrada: @use '@andresclua/scrollbar/scss'
  _config.scss       # $width, $radius, $thumb, $thumb-hover, $track, $track-rail, $base-class con !default
  _themes.scss       # $themes: (light: (...), dark: (...), neon: (...), paper: (...), glass: (...)) y mixin theme($name)
  _blocks.scss       # mixins: base, thin, rail, autohide, css-mode, reduced-motion, all
```

- Cada mixin emite SCSS anidado BEM: `.c--scrollbar-a { &__track--y {…} &__thumb { &:hover {…} } … }`. Aceptan valores sueltos; por defecto leen `_config.scss`.
- Uso del consumidor: `@use '@andresclua/scrollbar/scss' as sb with ($thumb: #111, $width: 6px); @include sb.base; @include sb.thin;` o `@include sb.theme(neon);`.
- `style.scss` (la vía CSS) pasa a ser `@use 'scss' as sb with ($thumb: var(--scrollbar-thumb, …), …); @include sb.all;`. El CSS compilado debe seguir definiendo `--scrollbar-width`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-radius` en `:root` y respetar el contrato actual de `--scrollbar-track` y `--scrollbar-track-rail`.
- `dist/themes.css`: generado en el build desde `$themes`, bloques `[data-scrollbar-theme='<name>']` que fijan las variables CSS.
- Los mixins no incluyen layout ni ocultar la barra nativa (lo inyecta el JS). Una cabecera de `_blocks.scss` lo explica.
- Test: compilar el parcial con `sass` y comprobar que (a) cada mixin emite los selectores esperados y (b) `style.scss` compilado conserva las reglas y variables de 1.0.0 (comparación de selectores y declaraciones, no de texto).

### 2. Temas y estilos: contrato exacto

Cada tema define solo lo del scrollbar: `thumb`, `thumb-hover`, `track`, `track-rail`, `width`, `radius` y un `style` **recomendado** (`pill`, `thin` o `rail`). Todo lo demás del ejemplo "Five themes" (fondos, tipografía, brillos como `--t-thumb-glow`) se queda en el ejemplo y no entra en la librería. Los valores de los cinco temas salen de `src/js/site/examples/support/themes-data.js`; la fuente pasa a ser `_themes.scss` y el ejemplo mantiene su tabla de decoración con un test que compara los valores del scrollbar con `_themes.scss`.

Hay dos formas de usar un tema, y ninguna obliga a usar variables CSS:

- **Compilación fija (lo normal para quien usa SCSS):** `@use '@andresclua/scrollbar/scss' as sb with ($theme: neon);`. `$theme` elige una entrada de `$themes` y rellena `$thumb`, `$thumb-hover`, `$track`, `$track-rail`, `$width` y `$radius`; cualquiera de esas variables que se pase en el mismo `with()` gana sobre el tema. Los mixins (`base`, `thin`, …) emiten valores literales ya resueltos. Sin `$theme` se usan los valores neutros por defecto.
- **Cambio en caliente (varios temas en la misma página):** `@include sb.themes;` emite, para cada tema, reglas con alcance por atributo y valores **literales**: `[data-scrollbar-theme='neon'] .c--scrollbar-a__thumb { background: … }` y las de las pistas (incluida la pista de página `__track--page`). El atributo `data-scrollbar-theme` va en el host, en un ancestro o en `<html>`, así sirve para contenedor y para modo página. `dist/themes.css` es lo mismo, pero con bloques que fijan las variables CSS, para quien use la vía CSS.

El `style` del tema es una **recomendación**, no un efecto: `style` es una opción del JS (`data-scrollbar-style`) y el CSS no puede fijarla. El skill y el ejemplo del body la aplican con `update({ style })` al elegir el tema; el SCSS no la usa.

Los mixins `thin` y `rail` emiten por defecto las mismas reglas que hoy, con clave en `[data-scrollbar-style='thin'|'rail'] > .c--scrollbar-a__…` (el JS pone el atributo). Con `$fixed: true` emiten las reglas sin condición, para quien tiene un aspecto fijo. `$base-class` (por defecto `c--scrollbar-a`) cambia los selectores emitidos y debe coincidir con la opción `baseClass` del JS.

### 3. Panel "Styling" en la página de API

- Lista de bloques con su peso en líneas y una marca "mínimo" en base. Casillas para thin, rail, autoHide, css-mode, reduced-motion. Selector de tema (ninguno + los cinco). Interruptor de salida: **SCSS anidado** o **CSS con variables**. Botón "Copy".
- El SCSS mostrado es exactamente la salida de los mixins (se compila en el navegador o se pre-genera en el build; el constructor decide, pero no puede mostrar texto escrito a mano que se desincronice).
- Una nota "qué no lleva": layout y ocultar la barra nativa lo hace el JS; con SCSS propio no uses `thumbColor`, `trackColor` ni `width`.

### 4. Ejemplo del body ("Page scrollbar")

Sustituye al ejemplo `page-smooth` (mismo `id` o uno nuevo, a decidir por el constructor; no pueden convivir dos ejemplos peleando por la única instancia del `body`). Conserva: toggle `enable()/disable()` y el HUD. Añade: selector de estilo (`pill`/`thin`/`rail`), de tema (los cinco) y de `autoHide`, aplicados con `update()` a la instancia del body, con el CSS del tema cargado desde `themes.css`. El snippet mostrado debe ser el que realmente funciona. La instancia nativa de la propia página se sustituye (ruling R9 de 1.0).

### 5. Skill `scrollbar`

```
skill/
  SKILL.md                    # frontmatter (name: scrollbar, description con disparadores) + flujo HITL
  references/
    options.md                # opciones, defaults y cuándo usar cada una (verificado contra defaults.js por un test)
    scss-blocks.md            # catálogo de bloques SCSS con líneas y dependencias, y cómo ensamblar el mínimo
    themes.md                 # los cinco temas (SCSS y CSS)
    integration.md            # recetas: vanilla, Vue/Nuxt, React/Next, Astro, WordPress; init en cliente, SSR, destroy al desmontar
    pitfalls.md               # límites conocidos del readme (overlay, update({}), táctil inerte, max-height, scroll-snap…)
```

**Flujo HITL** (una pregunta por turno, con propuesta por defecto):
1. **Detectar** sin preguntar: framework y gestor de paquetes, si la librería está instalada y su versión, carpeta de SCSS, convención de nombres, si hay `.claude/skills` o convenciones del proyecto (p. ej. handlers). Si la librería no está instalada, ofrecer instalarla (no instalar sin confirmación).
2. **Preguntar**: ¿contenedor o página?, ¿modo (`native`/`css`/`simulated`)?, ¿ejes?, ¿estilo y `autoHide`?, ¿tema o colores propios?, ¿SCSS anidado (por defecto si el proyecto usa SCSS) o CSS con variables?
3. **Verificar contra la versión instalada**: leer `node_modules/@andresclua/scrollbar/dist/index.d.ts` y el readme; si una opción de las referencias no existe o hay una nueva, mandan los archivos instalados y se avisa del desfase.
4. **Proponer**: mostrar el SCSS mínimo, el marcado, la llamada al constructor (con SSR y `destroy()` según framework) y los archivos que se tocarían. **Esperar aprobación.**
5. **Escribir** solo lo aprobado y, si hay un script de tests o lint, ofrecer ejecutarlo; ofrecer ajustes (cambiar tema, estilo, opciones) con `update()` o editando el SCSS.
- Reglas: no tocar archivos fuera de lo aprobado; no usar `thumbColor/trackColor/width` si el usuario eligió SCSS; usar el idioma del usuario; no inventar opciones.
- Test de deriva: cada clave de `src/js/core/defaults.js` aparece en `skill/references/options.md`; cada mixin de `_blocks.scss` aparece en `skill/references/scss-blocks.md`; cada tema de `_themes.scss` aparece en `themes.md`. Un test falla si no.

### 6. Página/sección "Skill" del sitio y botón de descarga

- Nueva página `skill.html` (enlace en la navegación) o sección en `api.html` (decide el constructor según el espacio, pero debe ser alcanzable desde la navegación): qué es, qué hace paso a paso (el flujo HITL), qué lleva (lista de archivos), cómo instalarlo (`cp -r node_modules/@andresclua/scrollbar/skill .claude/skills/scrollbar`) y el botón **Download skill (.zip)**.
- El `.zip` se genera **en el navegador al pulsar** con una librería de zip (devDependency del sitio, p. ej. `fflate`), a partir de los archivos de `skill/` importados como texto (`?raw`) en el build. Así el botón y el paquete usan los mismos archivos. Accesible por teclado, con confirmación visible de la descarga y un enlace alternativo (los archivos individuales en GitHub) si falla.
- El botón no usa el atributo `download` sobre `blob:` de forma que rompa en navegadores que lo bloqueen: si la descarga programática falla, se muestra el aviso y el enlace alternativo.

### 7. Guías de instalación de estilos (CSS y SCSS)

Tres caminos, cada uno con sus pasos, un ejemplo mínimo que funciona al pegarlo y una **comprobación** ("cómo sé que funciona": qué debe verse y qué atributos aparecen en el DOM):

- **CSS con variables.** `npm install @andresclua/scrollbar`; `import '@andresclua/scrollbar/style.css'` (bundler) o `<link rel="stylesheet">` apuntando al archivo; cómo sobreescribir `--scrollbar-*` en tu CSS; cómo activar un tema con `themes.css` y `data-scrollbar-theme`.
- **SCSS (el camino principal para Andrés).** `@use '@andresclua/scrollbar/scss' as sb with (...)` y cómo resuelve cada entorno: Vite y Nuxt (resuelven `node_modules` solos), webpack con `sass-loader`, Next (`sassOptions.includePaths` solo si hace falta), Astro, y Sass de línea de comandos (`--load-path=node_modules`). Variables de configuración, mixins por bloque, `$theme` y `@include sb.themes`.
- **Copiar lo mínimo, sin dependencia de SCSS ni de CSS.** El bloque base más los opcionales elegidos, pegado en tu propio archivo, con la lista de qué NO hace falta (layout y ocultar la barra nativa los hace el JS).
- Una tabla "qué camino elegir" (¿ya usas SCSS?, ¿quieres cambiar de tema en caliente?, ¿quieres cero dependencias de estilos?) y los errores típicos (importar el JS pero no el estilo, `baseClass` que no coincide con `$base-class`, usar `thumbColor/trackColor/width` junto con SCSS propio).
- **Solo se escribe lo verificado.** Cada guía se prueba contra el paquete empaquetado (`npm pack`, instalado en un proyecto temporal): el `@use` se resuelve con `sass` desde `node_modules`, el CSS compila, y los ejemplos de código de las guías son los que se ejecutan en el test (no texto suelto). El enlace por CDN (jsDelivr/unpkg) solo se documenta cuando el paquete esté publicado en npm; mientras no lo esté, la guía lo omite.
- Las guías están en inglés; el skill las usa como fuente al proponerte el camino y los pasos de instalación en tu proyecto.

## Qué se decide en la implementación (lo deja el diseño al constructor)

- Nombres exactos de mixins y parámetros, siempre que cubran los bloques listados.
- Si el panel "Styling" compila SCSS en el navegador o usa salida pre-generada.
- Página nueva o sección para el skill.
- Reutilizar o derivar los temas del ejemplo de temas.
- La redacción de los textos del skill (guiado por el flujo HITL de arriba).

## Decisiones de Andrés

- Skill dentro del paquete npm más botón de descarga con el mismo zip (opción 2).
- SCSS anidado BEM como forma de uso principal; la vía CSS con variables se mantiene.
- Temas como opciones.
- Un ejemplo aplicado al `body`.

## Decisiones mías (a revisar)

- Una sola fuente visual: `style.scss` se genera con los mixins y valores `var(...)`.
- Sin CLI de instalación: `cp -r` documentado.
- El ejemplo del body sustituye a `page-smooth` en vez de añadir un segundo.
- El zip se genera en el navegador (`fflate`) y no en el build.
- Versión `1.1.0`.
- Los textos del skill en inglés, conversando en el idioma del usuario.
- Tests de deriva del skill contra `defaults.js`, `_blocks.scss` y `_themes.scss`.
- Sin `Co-Authored-By` en los commits (petición de Andrés).
- Los temas se usan por compilación fija (`with ($theme: neon)`) o por cambio en caliente con atributo (`@include sb.themes`, con valores literales); `style` del tema es solo una recomendación que aplica el JS con `update({ style })`.
- Solo los valores del scrollbar entran en `_themes.scss`; la decoración de las demos (fondos, brillos, fuentes) se queda en el ejemplo, con un test que compara los valores comunes.
- El parcial vive en `scss/` en la raíz del repo (se publica); `src/scss/style.scss` hace `@use` de él. `dist/themes.css` lo genera un plugin de Vite que escribe tras el `emptyOutDir`, como el que ya copia los tipos. La entrada de `exports` incluye la condición `sass` y se verifica con un test que resuelve `@use '@andresclua/scrollbar/scss'` desde un paquete empaquetado.
- La equivalencia de `style.css` se prueba contra una instantánea (fixture) del CSS compilado de 1.0.0, comparando selectores y declaraciones; se amplía `tests/style-css.test.js`.
- El ejemplo del body se renombra a `page-scrollbar` y se actualizan los tests y referencias de `page-smooth` (el sitio aún no está publicado).
- Los recuentos de líneas del panel "Styling" se calculan de la salida compilada (no a mano); `scss-blocks.md` del skill es manual y un test comprueba que nombra cada mixin.
- El zip: un test unitario de la función que arma el zip (archivos → bytes) y comprobación manual de la descarga en el navegador; los archivos de `skill/` se importan con `?raw` fuera de la raíz `src`, ajustando `server.fs.allow`.

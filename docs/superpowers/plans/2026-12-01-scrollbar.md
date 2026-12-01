# @andresclua/scrollbar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar `@andresclua/scrollbar`, una librería vanilla que reemplaza la barra de scroll (contenedor o página) con tres modos, dos ejes, estilos y auto-ocultar, más un sitio de ejemplos.

**Architecture:** Una clase `Scrollbar` con la matemática en un módulo puro (`geometry.js`) para poder probarla sin layout. El scroll real nunca se sustituye: `native` sincroniza thumbs con `scrollTop/scrollLeft`, `css` solo aplica propiedades de barra, `simulated` interpola el scroll real. El modo página usa `window` y `document.scrollingElement`.

**Tech Stack:** JS ES modules, SCSS, Vite (modo librería y sitio), vitest + jsdom, npm. Sin dependencias en runtime.

**Spec:** `docs/superpowers/specs/2026-12-01-scrollbar-design.md`

## Global Constraints

- Paquete `@andresclua/scrollbar`, clase `Scrollbar`, export default; `"type": "module"`, `main` `./dist/Scrollbar.umd.js`, `module` `./dist/Scrollbar.es.js`, `files: ["dist"]`, como `custom-cursor`.
- Sin dependencias en runtime; no tocar `window` ni `document` al importar (SSR).
- Clases BEM `c--scrollbar-a`, `__content`, `__track--y`, `__track--x`, `__thumb`, `--is-active`, `--is-dragging`.
- Opciones y valores por defecto exactos del spec: `mode 'native'`, `axis 'y'`, `style 'pill'`, `autoHide false`, `autoHideDelay 800`, `width 8`, `minThumbSize 32`, `thumbColor null`, `trackColor null`, `lerp 0.1`, `disableTouch true`.
- Los thumbs son `aria-hidden`; no se rompe teclado, anclas ni buscar en la página.
- Si falta una capacidad, queda la barra nativa. `destroy()` restaura el elemento.
- Sin RTL ni TypeScript en v1; tipos `.d.ts` a mano.
- Repo público `andresclua/scrollbar` en GitHub, con la misma estructura que `custom-cursor`.

## Review Focus

- `element` no existe o el selector no coincide: error claro, no `TypeError` (Task 3).
- Contenedor sin `__content`: error claro (Task 3).
- Contenido que no desborda o mide 0 (sin NaN, track oculto) (Task 2 y 3).
- Contenido enorme: el thumb no baja de `minThumbSize` y el arrastre llega al final (Task 2).
- `wheel` con `ctrlKey` (zoom) y en el límite del scroll: no se bloquea el scroll de la página (Task 6).
- Doble `new Scrollbar` sobre el mismo elemento y doble `destroy()`: no duplica ni falla (Task 3 y 4).

## Estructura de archivos

- `package.json`, `vite.config.js`, `vite.config.site.js`, `vitest.config.js`, `netlify.toml`, `.gitignore`: configuración.
- `src/js/core/geometry.js`: funciones puras de tamaños y posiciones.
- `src/js/core/Scrollbar.js`: clase y modos.
- `src/js/core/defaults.js`: opciones por defecto.
- `src/scss/style.scss`: estilos opcionales con variables CSS.
- `src/types/index.d.ts`: tipos a mano.
- `tests/*.test.js`: vitest.
- `src/index.html`, `api.html`, `examples.html`, `src/js/site/**`, `src/scss/site/**`: sitio de ejemplos.
- `readme.md`, `CHANGELOG.md`.

---

### Task 1: Scaffold, build y repo de GitHub

**Files:**
- Create: `package.json`, `vite.config.js`, `vitest.config.js`, `.gitignore`, `src/js/core/Scrollbar.js` (stub), `tests/smoke.test.js`

**Interfaces:**
- Produces: `npm run build` genera `dist/Scrollbar.es.js` y `dist/Scrollbar.umd.js`; `npm test` corre vitest con jsdom; repo `andresclua/scrollbar`.

- [ ] **Step 1: Test de humo** en `tests/smoke.test.js`: `import Scrollbar from '../src/js/core/Scrollbar.js'; test('exporta una clase', () => expect(typeof Scrollbar).toBe('function'))`.
- [ ] **Step 2:** `npm test` falla (no hay archivo).
- [ ] **Step 3:** Crear `package.json` con los campos de Global Constraints, scripts `dev`, `build`, `test`, `dev:site`, `build:site`, y devDependencies `vite`, `sass`, `vitest`, `jsdom`. `vite.config.js` en modo `build.lib` con `name: 'Scrollbar'`, `fileName: (f) => 'Scrollbar.' + f + '.js'`, formatos `es` y `umd`, copiando `custom-cursor/vite.config.js`. Stub: `export default class Scrollbar {}`.
- [ ] **Step 4:** `npm install && npm test && npm run build`. Esperado: test pasa y existen los dos archivos en `dist/`.
- [ ] **Step 5:** `git init`, `gh repo create andresclua/scrollbar --public --source=. --description "Custom scrollbar for the web: native, CSS or smooth, vertical and horizontal"`, commit `chore: scaffold @andresclua/scrollbar` y `git push -u origin main`.

---

### Task 2: Geometría pura

**Files:**
- Create: `src/js/core/geometry.js`
- Test: `tests/geometry.test.js`

**Interfaces:**
- Produces:
  - `hasOverflow(client: number, size: number): boolean` — `size > client + 1`.
  - `thumbSize(client, size, track, min): number` — `min(track, max(min, track * client / size))`; `0` si no hay overflow o `size <= 0`.
  - `thumbOffset(scroll, client, size, track, thumb): number` — `0` si no hay overflow; si no, `(scroll / (size - client)) * (track - thumb)` acotado a `[0, track - thumb]`.
  - `scrollFromThumb(startScroll, delta, client, size, track, thumb): number` — inversa, acotada a `[0, size - client]`; `startScroll` si `track <= thumb`.
  - `progress(scroll, client, size): number` — `0..1`, `0` sin overflow.

- [ ] **Step 1: Tests** con valores exactos: `thumbSize(200, 1000, 200, 32) === 40`; `thumbSize(200, 100000, 200, 32) === 32`; `thumbSize(200, 200, 200, 32) === 0`; `thumbOffset(400, 200, 1000, 200, 40) === 80`; `thumbOffset(0, 0, 0, 0, 0) === 0` (sin NaN); `scrollFromThumb(0, 80, 200, 1000, 200, 40) === 400`; `scrollFromThumb(0, 9999, 200, 1000, 200, 40) === 800`; `progress(400, 200, 1000) === 0.5`.
- [ ] **Step 2:** `npx vitest run tests/geometry.test.js` falla.
- [ ] **Step 3:** Implementar las cinco funciones con las firmas de arriba.
- [ ] **Step 4:** El mismo comando pasa.
- [ ] **Step 5:** Commit `feat: add scroll geometry helpers`.

---

### Task 3: Núcleo `native` con ejes, opciones y errores

**Files:**
- Create: `src/js/core/defaults.js`, `tests/helpers.js`
- Modify: `src/js/core/Scrollbar.js`
- Test: `tests/native.test.js`

**Interfaces:**
- Consumes: funciones de `geometry.js`.
- Produces:
  - `defaults.js`: `export default { mode, axis, style, autoHide, autoHideDelay, width, minThumbSize, thumbColor, trackColor, lerp, disableTouch, baseClass, activeClass, draggingClass, onInit, onScroll, onDestroy }` con los valores del spec.
  - `tests/helpers.js`: `mockLayout(el, { clientHeight, scrollHeight, clientWidth, scrollWidth })` con `Object.defineProperty`.
  - `new Scrollbar(options)`: resuelve `element` (string o HTMLElement), mezcla con `defaults`, `this.el`, `this.options`, `this.scroller` (el hijo `.c--scrollbar-a__content`). Crea por cada eje activo un `.__track--{y|x}` con un `.__thumb` `aria-hidden="true"`. Oculta (`hidden`) el track de un eje sin overflow. Posiciona thumbs en `scroll` con `style.transform`. Recalcula en `scroll`, con `ResizeObserver` (si existe) o `resize`. `update(newOptions = {})` mezcla y recalcula. `destroy()` quita listeners, tracks y observer; es idempotente.
  - Errores: `Error('Scrollbar: element not found')` y `Error("Scrollbar: missing .c--scrollbar-a__content")`.
  - Un segundo `new Scrollbar` sobre el mismo elemento destruye la instancia anterior (se guarda en un `WeakMap`).

- [ ] **Step 1: Tests**: crea tracks para `axis: 'both'` y solo uno para `'y'`; con `mockLayout` 200/1000, el thumb de y tiene `style.height === '40px'` (track mockeado con `clientHeight 200`); sin overflow el track tiene `hidden`; con `size` 0 no hay `NaN` en `style`; selector inexistente lanza `'Scrollbar: element not found'`; contenedor sin `__content` lanza el segundo error; dos instancias sobre el mismo elemento dejan un solo track por eje; `destroy()` dos veces no lanza y deja 0 tracks.
- [ ] **Step 2:** `npx vitest run tests/native.test.js` falla.
- [ ] **Step 3:** Implementar `defaults.js` y la clase. Importar solo en el constructor lo que toque `window`/`document`.
- [ ] **Step 4:** El comando pasa.
- [ ] **Step 5:** Commit `feat: native mode with both axes`.

---

### Task 4: Arrastre, auto-ocultar, clases, callbacks, enable/disable

**Files:**
- Modify: `src/js/core/Scrollbar.js`
- Test: `tests/interaction.test.js`

**Interfaces:**
- Consumes: `scrollFromThumb`, `progress`.
- Produces: `disable()` quita tracks y listeners y deja la barra nativa visible (`data-scrollbar-disabled`); `enable()` los restaura; `onInit(el)` tras el constructor; `onScroll({ x, y, progressX, progressY }, el)` en cada scroll; `onDestroy(el)` al destruir. `activeClass` mientras hay scroll hasta `autoHideDelay`; `draggingClass` durante el arrastre.

- [ ] **Step 1: Tests** con `vi.useFakeTimers()`: `pointerdown` en el thumb + `pointermove` con `clientY` +80 deja `scroller.scrollTop === 400` (200/1000/track 200); al `pointerup` se quita `draggingClass`; un evento `scroll` añade `activeClass` y a los `autoHideDelay` ms lo quita; `onScroll` recibe `progressY === 0.5` con `scrollTop 400`; `onInit` y `onDestroy` se llaman una vez; tras `disable()` no hay tracks y tras `enable()` vuelven.
- [ ] **Step 2:** `npx vitest run tests/interaction.test.js` falla.
- [ ] **Step 3:** Implementar con pointer events y `setPointerCapture` (con guarda si no existe).
- [ ] **Step 4:** Pasa.
- [ ] **Step 5:** Commit `feat: dragging, autoHide, callbacks and enable/disable`.

---

### Task 5: Modo `css` y táctil

**Files:**
- Modify: `src/js/core/Scrollbar.js`
- Test: `tests/css-mode.test.js`

**Interfaces:**
- Produces: con `mode: 'css'` no se crean tracks ni se escucha scroll; se aplica `scrollbar-width` (`'thin'` si `style === 'thin'`, si no `'auto'`) y `scrollbar-color` (`thumbColor trackColor`, con `transparent` por defecto) al scroller. Con `disableTouch: true` y `matchMedia('(pointer: coarse)').matches`, el constructor no hace nada y `this.active === false`.

- [ ] **Step 1: Tests**: en `css` hay 0 tracks y `scroller.style.scrollbarWidth === 'thin'` con `style: 'thin'`; `scrollbarColor` incluye el `thumbColor` dado; con `matchMedia` mockeado a `matches: true`, `active === false` y 0 tracks.
- [ ] **Step 2:** `npx vitest run tests/css-mode.test.js` falla.
- [ ] **Step 3:** Implementar. `destroy()` restaura los estilos previos del scroller.
- [ ] **Step 4:** Pasa.
- [ ] **Step 5:** Commit `feat: css mode and touch opt-out`.

---

### Task 6: Modo `simulated` y `scrollTo`

**Files:**
- Modify: `src/js/core/Scrollbar.js`
- Test: `tests/simulated.test.js`

**Interfaces:**
- Produces: con `mode: 'simulated'`, un listener `wheel` no pasivo en el scroller que acumula un destino por eje (`deltaX`/`deltaY`, acotado) y anima `scrollLeft`/`scrollTop` hacia él con `lerp` por `requestAnimationFrame`. No hace `preventDefault` si `ctrlKey`, si `prefers-reduced-motion` o si el destino no cambia (en el límite). `scrollTo({ x, y }, smooth = false)`: salto inmediato o animado con el mismo bucle.

- [ ] **Step 1: Tests** (con `requestAnimationFrame` mockeado a síncrono): un `wheel` con `deltaY: 100` llama a `preventDefault` y tras los frames `scrollTop > 0`; con `ctrlKey: true` no llama a `preventDefault`; con `scrollTop` ya en el máximo y `deltaY: 100` no llama a `preventDefault`; con `matchMedia` de reduced-motion en `true` no llama a `preventDefault`; `scrollTo({ y: 300 })` deja `scrollTop === 300`.
- [ ] **Step 2:** `npx vitest run tests/simulated.test.js` falla.
- [ ] **Step 3:** Implementar; cancelar el frame en `destroy()` y al cambiar de modo con `update`.
- [ ] **Step 4:** Pasa.
- [ ] **Step 5:** Commit `feat: simulated mode and scrollTo`.

---

### Task 7: Modo página (`body`)

**Files:**
- Modify: `src/js/core/Scrollbar.js`
- Test: `tests/page.test.js`

**Interfaces:**
- Produces: si `element` es `'body'`, `document.body` o `document.documentElement`, el scroller es `document.scrollingElement`, los tracks se añaden al `body` con `position: fixed`, se escucha `window` (`scroll`, `resize`) y `simulated` usa `window.scrollTo`. Se oculta la barra nativa con una hoja `<style data-scrollbar-page>` en `html` (`scrollbar-width: none` y `::-webkit-scrollbar { display: none }`); `destroy()` la quita. No exige `__content`.

- [ ] **Step 1: Tests**: con `element: 'body'` no lanza el error de `__content`; existe `style[data-scrollbar-page]`; los tracks son hijos de `document.body`; tras `destroy()` la hoja ya no existe; un `scroll` en `window` con `scrollingElement` mockeado a 200/1000 coloca el thumb.
- [ ] **Step 2:** `npx vitest run tests/page.test.js` falla.
- [ ] **Step 3:** Implementar reutilizando el núcleo con un adaptador de "scroller" (`getPos`, `setPos`, `client`, `size`).
- [ ] **Step 4:** Pasa, y `npm test` completo pasa.
- [ ] **Step 5:** Commit `feat: page mode for body`.

---

### Task 8: Estilos por defecto, tipos y build final

**Files:**
- Create: `src/scss/style.scss`, `src/types/index.d.ts`
- Modify: `vite.config.js`, `package.json` (`exports`, `types`, `style`)

**Interfaces:**
- Produces: `dist/style.css` con variables `--scrollbar-width`, `--scrollbar-thumb`, `--scrollbar-track`, `--scrollbar-radius`; estilos para `pill`, `thin`, `rail` y `autoHide` (`opacity` con transición, desactivada en `prefers-reduced-motion`). `exports`: `"."` (import/require/types) y `"./style.css"`. `index.d.ts` declara `ScrollbarOptions`, `ScrollbarPosition` y la clase `Scrollbar` con todos los métodos y opciones del spec.

- [ ] **Step 1:** Escribir los estilos y los tipos; añadir el SCSS como entrada del build.
- [ ] **Step 2:** `npm run build`. Esperado: `dist/Scrollbar.es.js`, `Scrollbar.umd.js`, `style.css`.
- [ ] **Step 3:** `npm pack --dry-run`. Esperado: solo `dist`, `package.json`, `readme.md` en el paquete, y `index.d.ts` incluido.
- [ ] **Step 4:** Commit `feat: default styles, types and package exports`.

---

### Task 9: Sitio base (index, api, examples)

**Files:**
- Create: `vite.config.site.js`, `netlify.toml`, `src/index.html`, `src/api.html`, `src/examples.html`, `src/js/site/main.js`, `src/js/site/code.js`, `src/js/site/hud.js`, `src/scss/site/*`

**Interfaces:**
- Produces: `npm run dev:site` y `npm run build:site` (salida `dist-site`); navegación común; `code.js` exporta `renderSnippet(el, code)` con botón de copiar (`navigator.clipboard.writeText` con captura de rechazo); `hud.js` exporta `mountHud(el, scrollbar)` que muestra `x`, `y` y `progressY` usando `onScroll`; la portada usa `new Scrollbar({ element: 'body', mode: 'simulated', style: 'thin', autoHide: true })` y tiene capítulos con un indicador fijo del capítulo actual.

- [ ] **Step 1:** Construir las tres páginas y los módulos anteriores, siguiendo la estructura de `custom-cursor/src` (clases `c--` y SCSS en `src/scss/site`). Carcasa neutra y sobria.
- [ ] **Step 2:** `npm run build:site`. Esperado: sin errores y `dist-site/index.html`, `api.html`, `examples.html`.
- [ ] **Step 3:** Abrir `npm run dev:site` y comprobar en el navegador que la portada hace scroll suave, el HUD se actualiza y desaparece la barra nativa.
- [ ] **Step 4:** Commit `feat: example site shell and home`.

---

### Task 10: Ejemplos vistosos

**Files:**
- Create: `src/js/site/examples/gallery-x.js`, `themes.js`, `page-smooth.js`, `canvas-both.js` y sus estilos en `src/scss/site/`

**Interfaces:**
- Consumes: `renderSnippet`, `mountHud`, `Scrollbar`.
- Produces: en `examples.html`, cuatro bloques con demo, snippet y opciones usadas: galería horizontal (`axis: 'x'`, `style: 'thin'`, la rueda vertical también la mueve), cinco temas (claro, oscuro, neón, papel, cristal) con solo variables CSS y `thumbColor`/`trackColor`, scroll suave de página con botón que llama a `enable()`/`disable()`, y lienzo grande con `axis: 'both'` y `autoHide: true`.

- [ ] **Step 1:** Implementar los cuatro ejemplos, cada uno con su mundo visual propio.
- [ ] **Step 2:** `npm run build:site` sin errores.
- [ ] **Step 3:** Comprobar en el navegador cada ejemplo, incluido el cambio de tema y el botón on/off.
- [ ] **Step 4:** Commit `feat: showcase examples`.

---

### Task 11: Ejemplos útiles y playground

**Files:**
- Create: `src/js/site/examples/chat.js`, `table.js`, `code-panel.js`, `drawer.js`, `dynamic.js`, `playground.js`

**Interfaces:**
- Consumes: `Scrollbar`, `scrollTo`, `update`, `onScroll`.
- Produces: chat con auto-scroll y aviso de "mensajes nuevos" cuando se lee arriba (`scrollTo({ y: size })` y `progressY`), tabla con cabecera y primera columna fijas (`axis: 'both'`, `rail`), panel de código con contador de líneas por `onScroll`, cajón con barra propia conviviendo con la de la página, contenido dinámico con "Cargar más" que llama a `update({})`, y `playground.js` con controles de `mode`, `axis`, `style`, `width`, colores y `autoHide` que llaman a `update()` y muestran el código generado.

- [ ] **Step 1:** Implementar los seis ejemplos.
- [ ] **Step 2:** `npm run build:site` sin errores.
- [ ] **Step 3:** Comprobar en el navegador: el chat baja solo y muestra el aviso; "Cargar más" actualiza la barra; el playground cambia la barra en vivo.
- [ ] **Step 4:** Commit `feat: practical examples and playground`.

---

### Task 12: Documentación y preparación de publicación

**Files:**
- Create: `readme.md`, `CHANGELOG.md`
- Modify: `package.json` (`description`, `keywords`, `repository`, `homepage`, `bugs`, `version: "1.0.0"`)

**Interfaces:**
- Produces: readme con Installation, Quick Start, tabla de Options y Methods (copiadas del spec), modo página, compatibilidad y enlaces; `npm pack --dry-run` correcto; repo actualizado.

- [ ] **Step 1:** Escribir el readme con la misma estructura que `custom-cursor/readme.md` y el changelog con `1.0.0`.
- [ ] **Step 2:** `npm test && npm run build && npm pack --dry-run`. Esperado: tests en verde, build correcto y contenido del paquete esperado.
- [ ] **Step 3:** Commit `docs: readme and changelog`, `git push`.
- [ ] **Step 4:** Publicar en npm (`npm publish --access public`) solo cuando Andrés lo confirme.

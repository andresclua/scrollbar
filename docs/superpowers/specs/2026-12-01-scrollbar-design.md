# @andresclua/scrollbar — diseño

Fecha: 2026-12-01 · Estado: pendiente de aprobación

## Intención

Una librería JavaScript vanilla para reemplazar la barra de scroll, parecida a scrollbar.app, publicada en npm como el resto de paquetes de Andrés (`@andresclua/*`). Debe poder usarse en un contenedor o en la página entera de un proyecto real, y tener un sitio de ejemplos vistoso y útil que enseñe qué se puede hacer, como el de `custom-cursor`.

## Objetivos

- Tres modos elegibles desde el constructor (`mode`).
- Ejes vertical, horizontal o ambos (`axis`).
- Estilos `pill`, `thin` y `rail`, auto-ocultar y personalización de tamaños y colores.
- Reemplazar la barra del `body` (modo página).
- API y estructura iguales a `custom-cursor`: objeto `options`, clases BEM, callbacks, `update/enable/disable/destroy`.
- Compatibilidad razonable: si algo falta, queda la barra nativa.
- Sitio de ejemplos con 10 casos, portada que usa la propia librería, página de API y playground.

## No objetivos

- Scroll por `transform` tipo Lenis (el modo `simulated` anima el scroll real).
- Migrar a TypeScript.
- Monorepo (se usa un solo paquete, como `custom-cursor`).
- RTL en v1.

## Anti-objetivos (fracaso aunque "funcione")

- Que se rompa el teclado, las anclas, buscar en la página o los lectores de pantalla.
- Que sin JS o sin soporte la página quede sin barra de scroll.
- Que importar el paquete en SSR falle.

## Restricciones

- JS vanilla, sin dependencias en runtime.
- Build con Vite en modo librería: ES + UMD, `files: ["dist"]`, scope `@andresclua/`, como `custom-cursor`.
- Estilos en SCSS, con variables CSS para colores y tamaños.
- No tocar `window` ni `document` al importar.

## Enfoques considerados

| Enfoque | Pros | Contras | Decisión |
|---|---|---|---|
| A. Scroll nativo + thumb propio | Conserva teclado, inercia y accesibilidad | Hay que sincronizar posición y tamaño | Es `mode: 'native'`, por defecto |
| B. Solo CSS (`scrollbar-width`, `scrollbar-color`) | Casi sin peso | Sin auto-ocultar ni riel propio | Es `mode: 'css'` |
| C. Scroll simulado con `transform` | Control total | Rompe o reimplementa accesibilidad | Descartado como `transform`. Se ofrece `mode: 'simulated'` con lerp sobre el scroll real |

Andrés pidió que los tres estuvieran disponibles y se eligieran desde el constructor.

## API

```js
import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

const scrollbar = new Scrollbar({
  element: '.js--scroll', // string | HTMLElement. 'body' o document.body = modo página
  mode: 'native',         // 'native' | 'css' | 'simulated'
  axis: 'y',              // 'y' | 'x' | 'both'
  style: 'pill',          // 'pill' | 'thin' | 'rail'
  autoHide: false,
  autoHideDelay: 800,     // ms
  width: 8,               // px
  minThumbSize: 32,       // px
  thumbColor: null,       // null = variable CSS
  trackColor: null,
  lerp: 0.1,              // solo simulated
  disableTouch: true,
  baseClass: 'c--scrollbar-a',
  activeClass: 'c--scrollbar-a--is-active',
  draggingClass: 'c--scrollbar-a--is-dragging',
  onInit(el) {},
  onScroll({ x, y, progressX, progressY }, el) {},
  onDestroy(el) {},
});
```

Métodos: `update(newOptions)`, `scrollTo({ x, y }, smooth)`, `disable()`, `enable()`, `destroy()`.

Marcado: un contenedor con clase `c--scrollbar-a` y un hijo `c--scrollbar-a__content`. La librería crea los tracks y thumbs con clases BEM (`__track--y`, `__track--x`, `__thumb`). El CSS por defecto es opcional.

## Comportamiento

- **native**: `overflow: auto` con la barra nativa oculta. Thumb = `client / size` del largo del track, con mínimo `minThumbSize`. Posición según `scrollTop` o `scrollLeft`. Arrastre con pointer events y captura. Se recalcula con `ResizeObserver`. El track de un eje se oculta si no hay overflow en ese eje. Con dos ejes visibles, los tracks dejan libre la esquina. Los thumbs son `aria-hidden`.
- **css**: aplica `scrollbar-width` y `scrollbar-color` (y el fallback `::-webkit-scrollbar`, que vive en `style.css`). No crea thumb ni escucha eventos.
- **simulated**: como `native`, más un manejador de `wheel` no pasivo que interpola `scrollLeft` y `scrollTop` hacia un destino con `lerp`. Si ya se está en el límite, no hace `preventDefault` y deja pasar el scroll. Se desactiva en táctil y con `prefers-reduced-motion`.
- **Modo página**: se escucha `window` y se mide `document.scrollingElement`. El track es `position: fixed` con `z-index` alto. La barra nativa se oculta en `html`. `destroy()` la restaura.
- **autoHide**: el track se muestra mientras hay scroll, hover o arrastre, y se oculta tras `autoHideDelay`.
- **Táctil**: con `disableTouch: true` no se inicializa, porque ya hay barras overlay.
- **SSR**: no se accede a `window` ni `document` hasta el constructor.

## Compatibilidad

Si falta `ResizeObserver`, se recalcula en `resize` y con `update({})`. Si faltan las propiedades de barra (`scrollbar-width` / `scrollbar-color`), el modo `css` conserva la barra nativa y la estiliza con el fallback `::-webkit-scrollbar` de `style.css`. No hay detección de pointer events. Safari iOS usa barras overlay, así que el modo página no actúa en táctil.

## Estructura del paquete

```
scrollbar/
  src/js/core/Scrollbar.js
  src/scss/style.scss
  src/index.html, api.html, examples.html
  src/js/site/examples/*.js
  src/scss/site/
  dist/            # ES + UMD + style.css + tipos
  vite.config.js, vite.config.site.js, netlify.toml
  package.json     # @andresclua/scrollbar
  readme.md, CHANGELOG.md
```

## Sitio de ejemplos

- **index**: portada en capítulos. Usa `element: 'body'` con `mode: 'simulated'`. Indicador fijo con `progressY` y capítulo actual.
- **api**: tablas de opciones y métodos, y playground que llama a `update()` en vivo.
- **examples**: cada ejemplo con demo, snippet copiable, opciones usadas y contador en vivo de x, y y progreso.
- Ejemplos vistosos: galería horizontal, cinco temas (claro, oscuro, neón, papel, cristal), scroll suave de página con botón on/off, mapa en dos ejes.
- Ejemplos útiles: chat con auto-scroll, tabla con cabecera fija, panel de código, cajón con varias instancias, contenido dinámico, playground.
- Dirección visual: carcasa neutra y sobria, y cada ejemplo con su propio mundo visual.

## Decisiones de Andrés

- Los tres modos disponibles desde el constructor.
- Dos ejes obligatorios.
- Estilos, auto-ocultar y personalización en el constructor.
- API como la de `custom-cursor`.
- Reemplazo de la barra del `body`.
- Nombre `@andresclua/scrollbar`.
- Sitio con ejemplos vistosos y útiles.

## Decisiones mías (a revisar)

- `simulated` anima el scroll real en vez de usar `transform`, por accesibilidad.
- RTL queda para v1.1.
- Tipos `.d.ts` escritos a mano, sin TypeScript.
- Dirección visual del sitio: carcasa neutra y un mundo propio por ejemplo.
- El track en modo página es overlay y no reserva espacio.
- La librería crea los tracks y thumbs, y el CSS por defecto es opcional.
- Nombres de clases BEM `c--scrollbar-a` siguiendo `c--cursor-a`.

## Para quien construya

- Valores exactos de colores, grosores y tiempos del CSS por defecto.
- Detalle del fallback `::-webkit-scrollbar` para WebKit antiguo.
- Qué hacer con los `tabindex` y el foco del contenedor.
- Cómo empaquetar los tipos y exponer `style.css` en `exports`.
- El diseño visual concreto de cada ejemplo.

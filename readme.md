# @andresclua/scrollbar

Custom scrollbar for the web: native, CSS or smooth, vertical and horizontal. Vanilla JS, no runtime dependencies.

[Live demo](https://scrollbarandres.netlify.app) · [Repository](https://github.com/andresclua/scrollbar) · [Issues](https://github.com/andresclua/scrollbar/issues)

## Installation

```bash
npm install @andresclua/scrollbar
```

## Quick Start

A container with the `c--scrollbar-a` class and one `c--scrollbar-a__content` child. The container needs a size: a `height` or a `max-height` for `axis: 'y'`, a width for `axis: 'x'`. The library creates the tracks and thumbs for you.

```html
<div class="c--scrollbar-a" style="height: 320px">
  <div class="c--scrollbar-a__content">
    <p>Long content...</p>
  </div>
</div>
```

```js
import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css'; // optional default look

const scrollbar = new Scrollbar({
  element: '.c--scrollbar-a',
  mode: 'native',
  axis: 'y',
  style: 'pill',
  autoHide: true,
  onInit(el) {},
  onScroll({ x, y, progressX, progressY }, el) {},
  onDestroy(el) {},
});

scrollbar.scrollTo({ y: 400 }, true);
```

CommonJS works too: `const Scrollbar = require('@andresclua/scrollbar');` returns the class itself (no `.default`).

`style.css` is optional. Without it the bars still work, they just have no colors or sizes (see [Styling](#styling)). The JS injects the layout rules it needs on its own (the container is a `position: relative; overflow: hidden` flex column and `__content` fills it with `overflow: auto`). Those rules are wrapped in `:where()`, so they have zero specificity and any rule of yours on the same classes wins.

### Whole page

Pass `body` (or `document.body`, or `document.documentElement`, which is treated as `body`) as `element`. No markup is needed.

```js
const page = new Scrollbar({
  element: 'body',
  mode: 'simulated',
  style: 'thin',
  autoHide: true,
});
```

See [Page mode](#page-mode).

## Styling setup

(The [Styling](#styling) section further down lists the CSS variables that `style.css` reads.) `style.css` and the SCSS partial paint the same bar. Pick one path. The same guide, with the checks for each path, ships in the package as `skill/references/install.md` and is shown in the Install section of the site's API page. There is no CDN build, so install the package and import it, or copy the file from `node_modules`.

### CSS with variables

Import the stylesheet from your entry file (or link a copy of `node_modules/@andresclua/scrollbar/dist/style.css`), create the instance, and override the `--scrollbar-*` variables in your CSS. `width` defaults to `8` and writes `--scrollbar-width` inline, so pass `width: null` to size the bar from CSS.

```js
import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';
import '@andresclua/scrollbar/themes.css'; // optional

new Scrollbar({ element: '.c--scrollbar-a', width: null });
```

Without a bundler, copy `Scrollbar.es.js` and `style.css` from `node_modules/@andresclua/scrollbar/dist/` next to your page, serve the folder with any static server, and import the module by relative path. A bare `@andresclua/scrollbar` import only works with a bundler.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="./style.css" />
  </head>
  <body>
    <div class="c--scrollbar-a" style="height: 200px">
      <div class="c--scrollbar-a__content">
        <p style="height: 900px">Long content...</p>
      </div>
    </div>
    <script type="module">
      import Scrollbar from './Scrollbar.es.js';

      new Scrollbar({ element: '.c--scrollbar-a', width: null });
    </script>
  </body>
</html>
```

```css
.my-panel {
  --scrollbar-width: 10px;
  --scrollbar-thumb: #6d5dfc;
  --scrollbar-thumb-hover: #4a3fd1;
  --scrollbar-track: rgba(109, 93, 252, 0.12);
}
```

Variables set on `:root` must load after `style.css`:

```css
:root {
  --scrollbar-thumb: #6d5dfc;
  --scrollbar-thumb-hover: #4a3fd1;
}
```

`themes.css` sets the thumb and track variables for `light`, `dark`, `neon`, `paper` and `glass` when `data-scrollbar-theme` is present. It needs `style.css` too. `light` and `dark` set a transparent `--scrollbar-track`, which `style.css` reads before `--scrollbar-track-rail`, so `style: 'rail'` is invisible with those two themes: use each theme's recommended style (`pill` for `light`, `dark` and `glass`, `rail` for `neon`, `thin` for `paper`) or the SCSS `sb.themes` mixin. For a page scrollbar put the attribute on `<html>`:

```html
<html lang="en" data-scrollbar-theme="neon">
```

```js
document.documentElement.dataset.scrollbarTheme = 'dark';
```

You can define your own theme with the same pattern:

```css
:root[data-scrollbar-theme='brand'],
[data-scrollbar-theme='brand'] {
  --scrollbar-thumb: #6d5dfc;
  --scrollbar-thumb-hover: #4a3fd1;
  --scrollbar-track: rgba(109, 93, 252, 0.12);
}
```

How to check it: the container gets `data-scrollbar-style="pill"` (and `data-scrollbar-autohide="true"` with `autoHide: true`) and a child `c--scrollbar-a__overlay[data-scrollbar-axis="y"]` that holds a `c--scrollbar-a__overlay__item`. The native bar is gone and a rounded gray thumb follows the scroll position.

### SCSS (nested, partial)

The package exposes the partial as `@andresclua/scrollbar/scss`. It emits nested BEM rules with your values compiled in. Vite and the Sass CLI were verified for this guide: Vite resolves the `@use` from `node_modules` on its own, and the Sass CLI needs `sass --load-path=node_modules src/scrollbar.scss dist/scrollbar.css`. Other bundlers (webpack with sass-loader, Next, Nuxt, Astro) are not tested in this repo: if `@use` is not found, add `node_modules` to that tool's Sass load paths.

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $thumb: #6d5dfc,
  $thumb-hover: #4a3fd1,
  $track-rail: rgba(109, 93, 252, 0.12),
  $width: 10px
);

@include sb.all;
```

Configuration variables: `$base-class`, `$theme`, `$width`, `$radius`, `$thumb`, `$thumb-hover`, `$track` and `$track-rail`. Blocks: `sb.base` (required), `sb.thin`, `sb.rail`, `sb.autohide`, `sb.reduced-motion`, `sb.css-mode` and `sb.all`. Include only the ones you use:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.base;
@include sb.thin;
@include sb.autohide;
@include sb.reduced-motion;
```

`$theme` starts from a built-in theme at compile time; an explicit value you pass still wins:

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $theme: neon,
  $thumb: #ffffff
);

@include sb.all;
```

`@include sb.themes` must come after `@include sb.all` (or the block mixins), because its hover, dragging and rail rules tie in specificity with the base ones. It emits one rule set per theme keyed on `[data-scrollbar-theme='name']`, so you can switch at runtime (thumb and track colors only; width and radius come from `$theme`). With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$theme` per component. `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$theme`. Configure the module once, in the first file that loads it: a later `@use ... with (...)` after another file loaded it fails with `This module was already loaded, so it can't be configured using "with"`.

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.all;
@include sb.themes;
```

```html
<html lang="en" data-scrollbar-theme="dark">
```

The markup is the one from [Quick Start](#quick-start): `.c--scrollbar-a` with one `.c--scrollbar-a__content` child, and a `height` or `max-height` on the container. With your own SCSS, pass `width: null` and do not pass `thumbColor` or `trackColor`: those options only write `--scrollbar-*` variables inline, which compiled literal values never read. If you change `baseClass`, set `$base-class` to the same string and pass `activeClass` and `draggingClass` too, because their defaults do not follow `baseClass`.

```scss
@use '@andresclua/scrollbar/scss' as sb with ($base-class: 'my-scroll');

@include sb.all;
```

```js
new Scrollbar({
  element: '.my-scroll',
  baseClass: 'my-scroll',
  activeClass: 'my-scroll--is-active',
  draggingClass: 'my-scroll--second',
  width: null,
});
```

How to check it: the compiled CSS contains your values, the container gets `data-scrollbar-style`, and the overlay holds a thumb in your colors.

### Copy the minimum

If you want no package styles and no Sass in your build, paste the always-included `base` block into your own file. The blocks below are exactly what the Styling panel on the site's API page generates for the minimum selection, in its "Nested SCSS" and "CSS variables" formats. You do not need to write layout, native-bar hiding or track positioning: the JS injects them. `base` repeats the page tracks' `z-index`, a harmless duplicate.

```scss
// Configuration
$base-class: 'c--scrollbar-a';
$width: 8px;
$radius: 999px;
$thumb: rgba(128, 128, 128, 0.55);
$thumb-hover: rgba(128, 128, 128, 0.8);
$track: transparent;
$track-rail: rgba(128, 128, 128, 0.18);

// Base look
$b: '.#{$base-class}';

#{$b} {
    &__overlay {
        &[data-scrollbar-axis='y'],
        &[data-scrollbar-axis='x'] {
            &[hidden] {
                display: none;
            }
            background: $track;
            border-radius: $radius;
            transition: opacity 0.2s ease;
        }

        &[data-scrollbar-axis='y'] {
            width: $width;
        }

        &[data-scrollbar-axis='x'] {
            height: $width;
        }

        &[data-scrollbar-page] {
            z-index: 2147483000;
        }

        &__item {
            background: $thumb;
            border-radius: $radius;
            cursor: grab;
            transition: background-color 0.2s ease;

            &:hover,
            #{$b}--second & {
                background: $thumb-hover;
            }

            #{$b}--second & {
                cursor: grabbing;
            }
        }
    }
}
```

```css
/* Variables read: --scrollbar-track, --scrollbar-radius, --scrollbar-width, --scrollbar-thumb, --scrollbar-thumb-hover. Without a default, with a fallback inside the rules: --scrollbar-track. */
/* The JS writes --scrollbar-width inline unless you pass width: null, so a CSS width only applies with width: null. */
:root {
  --scrollbar-width: 8px;
  --scrollbar-thumb: rgba(128, 128, 128, 0.55);
  --scrollbar-thumb-hover: rgba(128, 128, 128, 0.8);
  --scrollbar-radius: 999px;
}

.c--scrollbar-a__overlay[data-scrollbar-axis=y][hidden], .c--scrollbar-a__overlay[data-scrollbar-axis=x][hidden] {
  display: none;
}
.c--scrollbar-a__overlay[data-scrollbar-axis=y], .c--scrollbar-a__overlay[data-scrollbar-axis=x] {
  background: var(--scrollbar-track, transparent);
  border-radius: var(--scrollbar-radius);
  transition: opacity 0.2s ease;
}
.c--scrollbar-a__overlay[data-scrollbar-axis=y] {
  width: var(--scrollbar-width);
}
.c--scrollbar-a__overlay[data-scrollbar-axis=x] {
  height: var(--scrollbar-width);
}
.c--scrollbar-a__overlay[data-scrollbar-page] {
  z-index: 2147483000;
}
.c--scrollbar-a__overlay__item {
  background: var(--scrollbar-thumb);
  border-radius: var(--scrollbar-radius);
  cursor: grab;
  transition: background-color 0.2s ease;
}
.c--scrollbar-a__overlay__item:hover, .c--scrollbar-a--second .c--scrollbar-a__overlay__item {
  background: var(--scrollbar-thumb-hover);
}
.c--scrollbar-a--second .c--scrollbar-a__overlay__item {
  cursor: grabbing;
}
```

The usual mistakes (no style loaded, `baseClass` not matching `$base-class`, a theme attribute on the wrong element, a container without a height) are listed with their fixes in the guide's "Common mistakes".

## Themes

Five built-in themes: `light`, `dark`, `neon`, `paper` and `glass`. A theme only sets scrollbar values (thumb, thumb hover, track, rail track, width, radius and a recommended `style`). Full values: `skill/references/themes.md`.

With SCSS, pick one at compile time; anything you pass in the same `with (...)` wins:

```scss
@use '@andresclua/scrollbar/scss' as sb with ($theme: neon);

@include sb.all;
```

To switch at runtime, include `sb.themes` after the blocks and put `data-scrollbar-theme` on the container or on an ancestor (`<html>` for page mode). With `$theme` the width and radius are compiled in; at runtime a theme switches colors only. With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$theme` per component. `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$theme`.

For example:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.all;
@include sb.themes;
```

```html
<html lang="en" data-scrollbar-theme="dark">
```

Without Sass, import `style.css` and `themes.css` (in any order) and set the same attribute; `themes.css` also themes `mode: 'css'`. `themes.css` sets colors only, so the theme width and radius are not applied on this route. Rail caveat: `style.css` paints the `rail` track from `--scrollbar-track` first, and `light` and `dark` set it to `transparent`, so with `themes.css` their `rail` is invisible. Use each theme's recommended style on this route, or the SCSS `sb.themes` route to use `rail` with any theme.

```js
import '@andresclua/scrollbar/style.css';
import '@andresclua/scrollbar/themes.css';
```

## SCSS

The package exports the partial as `@andresclua/scrollbar/scss`. The [SCSS (nested, partial)](#scss-nested-partial) section of Styling setup has the configuration variables, the block mixins and the notes on making Sass resolve the `@use` (Vite works as is; the Sass CLI needs `--load-path=node_modules`, or `--pkg-importer=node` with the `pkg:` form). [Copy the minimum](#copy-the-minimum) is the no-package alternative.

## Skill

The package ships a Claude Code skill, `scrollbar`, that installs and configures the library in your project: it detects your setup, proposes the exact files, and applies only what you approve. It asks one question at a time and writes nothing without your approval.

Install it from the package into your project:

```bash
mkdir -p .claude/skills/scrollbar && cp -R node_modules/@andresclua/scrollbar/skill/. .claude/skills/scrollbar/
```

It reads the installed version first: with 1.x installed it tells you the class names differ and offers to upgrade (never without asking) or to use the 1.x names. Re-running it updates the files in place. When you upgrade from an older version, delete the folder first if you want files that were removed to go away too.

The site's Skill page also offers the same files as a zip to unzip inside `.claude/skills/`.

## Modes

| Mode        | What it does | Use it when |
| ----------- | ------------ | ----------- |
| `native`    | Hides the native bar and draws a thumb that follows the real scroll position. Scrolling itself is untouched, so keyboard, wheel, touchpad, anchors and find-in-page behave as usual. The thumb can be dragged. | You want a custom look and nothing else. This is the default. |
| `css`       | Keeps the native bar and only styles it, through `scrollbar-width` and `scrollbar-color` (with a `::-webkit-scrollbar` fallback in `style.css`). No tracks, no scroll listener: `onScroll` never fires. | You want the lightest option and are fine with what browsers allow. |
| `simulated` | Same as `native`, plus eased wheel scrolling (`lerp`). It moves the real scroll position every frame, it does not use transforms. | You want smooth wheel scrolling without giving up native behavior. |

## Options

| Option           | Type                              | Default                         | Description |
| ---------------- | --------------------------------- | ------------------------------- | ----------- |
| `element`        | `string \| HTMLElement`           | required                        | Container or selector. `body` / `document.body` / `document.documentElement` enables page mode (`html` is treated as `body`). Throws `Scrollbar: element not found` if it does not resolve, and, in container mode, `Scrollbar: missing .<baseClass>__content` if the container has no `__content` child. |
| `mode`           | `'native' \| 'css' \| 'simulated'` | `'native'`                      | See [Modes](#modes). |
| `axis`           | `'y' \| 'x' \| 'both'`            | `'y'`                           | Axis to decorate. |
| `style`          | `'pill' \| 'thin' \| 'rail'`      | `'pill'`                        | Visual variant (needs `style.css`). In `css` mode `thin` maps to `scrollbar-width: thin`. |
| `autoHide`       | `boolean`                         | `false`                         | Fade the bar out when idle. |
| `autoHideDelay`  | `number` (ms)                     | `800`                           | Inactivity before the bar hides. |
| `width`          | `number \| null` (px)            | `8`                             | Bar width. Sets `--scrollbar-width` inline on the container. `null` sets nothing, so the size comes from the CSS variable. |
| `minThumbSize`   | `number` (px)                     | `32`                            | Minimum thumb length. |
| `thumbColor`     | `string \| null`                  | `null`                          | Thumb color. `null` uses the `--scrollbar-thumb` CSS variable. |
| `trackColor`     | `string \| null`                  | `null`                          | Track color. `null` uses the `--scrollbar-track` CSS variable. |
| `lerp`           | `number` (0 to 1)                 | `0.1`                           | Smoothing factor for `simulated` wheel scrolling and for animated `scrollTo(..., true)` in every mode. Values outside `(0, 1]` fall back to `0.1`. |
| `disableTouch`   | `boolean`                         | `true`                          | Do not initialize on coarse-pointer (touch) devices. |
| `baseClass`      | `string`                          | `'c--scrollbar-a'`              | Base BEM class of the container. |
| `activeClass`    | `string`                          | `'c--scrollbar-a--is-active'`   | Added to the container while scrolling (removed after `autoHideDelay`). |
| `draggingClass`  | `string`                          | `'c--scrollbar-a--second'` | Added to the container while dragging a thumb. |
| `onInit`         | `Function \| null`                | `null`                          | Called after initialization with `(el)`. |
| `onScroll`       | `Function \| null`                | `null`                          | Called on every scroll with `(position, el)`. |
| `onDestroy`      | `Function \| null`                | `null`                          | Called after `destroy()` with `(el)`. |

Options passed as `undefined` are ignored and keep their default.

## Methods

| Method                   | Description |
| ------------------------ | ----------- |
| `update(newOptions = {})` | Merge new options and re-render. Also call `update({})` after injecting content (see [Known behaviors](#known-behaviors)). Changing `mode` rebuilds the instance; changing `axis` rebuilds the tracks. `element` and `baseClass` are fixed at construction and ignored here. A new `activeClass` / `draggingClass` replaces the old one on the element if it is currently applied. |
| `scrollTo({ x, y }, smooth = false)` | Scroll to a position in px, clamped to the scrollable range. With `smooth = true` it eases using `lerp`. Axes you leave out are not touched. |
| `disable()`              | Remove tracks, listeners and inline hooks, and show the native bar again. The instance is kept. |
| `enable()`               | Re-enable after `disable()`. |
| `destroy()`              | Tear everything down and call `onDestroy`. Calling it again does nothing. |
| `active`                 | Property, `boolean`. `false` when the instance is inert (touch device with `disableTouch: true`). |

## Callbacks

```js
new Scrollbar({
  element: '.c--scrollbar-a',
  onInit(el) {
    // el is the container (or body in page mode)
  },
  onScroll({ x, y, progressX, progressY }, el) {
    // x, y: scroll offsets in px
    // progressX, progressY: 0 to 1
  },
  onDestroy(el) {},
});
```

`onScroll` payload:

| Field       | Description |
| ----------- | ----------- |
| `x`, `y`    | Current scroll offset in px. |
| `progressX`, `progressY` | Scroll progress from 0 to 1. `0` for an axis that is not enabled by `axis`. |

## Styling

`style.css` is optional and styles the default class names. Everything is driven by CSS variables, so you can theme it from your own stylesheet. For the step-by-step setup (CSS, SCSS partial or copy the minimum), see [Styling setup](#styling-setup); for ready-made looks, see [Themes](#themes).

| Variable                  | Default (in `:root`)           | Purpose |
| ------------------------- | ------------------------------ | ------- |
| `--scrollbar-width`       | `8px`                          | Bar thickness. |
| `--scrollbar-thumb`       | `rgba(128, 128, 128, 0.55)`    | Thumb color. |
| `--scrollbar-thumb-hover` | `rgba(128, 128, 128, 0.8)`     | Thumb color on hover and while dragging. |
| `--scrollbar-radius`      | `999px`                        | Corner radius of track and thumb. |
| `--scrollbar-track`       | none (falls back to `transparent`) | Track color. Has no `:root` default on purpose, so it can win over the `rail` look. |
| `--scrollbar-track-rail`  | `rgba(128, 128, 128, 0.18)` (fallback value) | Track color for the `rail` style only. Used when `--scrollbar-track` is not set. |

```css
.my-panel {
  --scrollbar-width: 10px;
  --scrollbar-thumb: #6d5dfc;
  --scrollbar-thumb-hover: #4a3fd1;
  --scrollbar-track: rgba(109, 93, 252, 0.12);
}
```

- **`style`**: `pill` (default, fully rounded thumb), `thin` (half the width), `rail` (visible track background).
- **`thumbColor` / `trackColor`**: when `null` the CSS variables decide. When set, the option writes `--scrollbar-thumb` / `--scrollbar-track` inline on the container. An inline value you set yourself (for example `style="--scrollbar-thumb: red"` or a framework style binding) is left alone while the option is `null`, and restored when the option goes back to `null`, on `disable()` and on `destroy()`.
- **`width` vs `--scrollbar-width`**: the option sets the variable inline on the container, so it wins over values from a stylesheet. The default is `8`, so the inline value is present unless you pass `width: null`; pass `null` if you want to size the bar from CSS only.
- **Custom `baseClass`**: `style.css` only targets `c--scrollbar-a`. If you change `baseClass`, you get layout and bar hiding from the JS but no default styling: compile the SCSS partial with `$base-class` set to the same string (see [SCSS](#scss)), or write your own rules for `__overlay[data-scrollbar-axis='y']`, `__overlay[data-scrollbar-axis='x']` and `__overlay__item`. Use a dedicated block for `baseClass`, not one that already has `__overlay` elements or a `--second` variant: the project's own `__overlay` rules would style the library's overlays too (the injected positioning only matches overlays that carry `data-scrollbar-axis`), and `--second` is removed from the container when a drag ends.
- **Generated markup**: per axis, `<div class="c--scrollbar-a__overlay" data-scrollbar-axis="y">` (or `"x"`; page mode also adds `data-scrollbar-page`) holding `<div class="c--scrollbar-a__overlay__item" aria-hidden="true">`, the thumb.
- **Hooks you can style**: `data-scrollbar-style`, `data-scrollbar-autohide`, `data-scrollbar-css` on the container, `data-scrollbar-axis` and `data-scrollbar-page` on the overlays, and the active (`--is-active`) and dragging (`--second`) classes.
- **Which native bars are hidden**: only the `__content` that is a direct child of a container with an active instance (`data-scrollbar-style` set, not in `css` mode). Containers you have not initialized yet, disabled or destroyed ones, `css` mode ones and nested containers keep their native bar.

## Page mode

`element: 'body'` (or `document.body`, `document.documentElement`) decorates the page scrollbar. The tracks are `position: fixed` and appended to `body`, the native bar is hidden with an injected `html` rule, and classes, hooks and callbacks live on `body` (`document.documentElement` is treated as `body`, so `el` in the callbacks is `body`). Scroll position is read from `document.scrollingElement` and written with `window.scrollTo`. Page mode needs no `c--scrollbar-a__content` child.

Creating a second page instance replaces the first one (the previous one is destroyed), whether you pass `body` or `html`.

In `simulated` page mode the wheel handler leaves the browser alone when the wheel started inside a nested scroller that can still scroll in that direction, inside a modal dialog, or when the page is scroll-locked on that axis (`overflow: hidden` or `clip` on `html` or `body`, as modal and drawer libraries do).

## Compatibility

Each missing feature degrades as listed below. Touch devices (and `disableTouch`) are the case where the native bar is simply left alone.

| Feature | When it is missing |
| ------- | ------------------ |
| `ResizeObserver` | Sizes are recalculated on window `resize` and on `update({})`. |
| `scrollbar-width` / `scrollbar-color` | `css` mode keeps the native bar and styles it with `::-webkit-scrollbar` rules, which live in `style.css` (import it for the fallback). |
| Touch devices (`pointer: coarse`) | Inert by default (`disableTouch: true`). Page mode therefore does not act on touch. |
| `prefers-reduced-motion: reduce` | `simulated` turns off wheel easing and scrolls natively; `scrollTo(..., true)` becomes instant. |
| Server-side rendering | Importing is safe. `window` and `document` are only used in the constructor. |

## SSR

The module does not touch `window` or `document` at import time. Create instances only on the client (for example in `onMounted`, `useEffect` or after `DOMContentLoaded`). `import '@andresclua/scrollbar/style.css'` is a plain CSS import and needs a bundler or an equivalent loader.

## Accessibility

- Scrolling stays native in `native` and `css` modes. Keyboard, anchors, find-in-page and assistive technologies keep working. `simulated` only eases the wheel and leaves everything else native.
- The thumbs are `aria-hidden` and are not focusable. They are a visual and pointer affordance only.
- Wheel easing and animated `scrollTo` respect `prefers-reduced-motion`, and the style transitions are turned off under it.
- Give the scrolling area a name and make it reachable by keyboard if it has no focusable content, for example `tabindex="0"`, `role="region"` and `aria-label` on `c--scrollbar-a__content`.

## Known behaviors

- **Overriding the bars needs the attribute form.** The library's bar rules key on `[data-scrollbar-axis]` (specificity (0,2,0), corner inset (0,3,0)), so the plain `__overlay` class (0,1,0) cannot override width, height, position or background, and `.my-list > .c--scrollbar-a__overlay` (0,2,0) only ties with them and loses to the later injected style. To move or restyle a bar, write `.my-list > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 48px; right: 4px; }`. The attribute form (0,3,0) beats the base bar rules (0,2,0) but only ties with the thin, rail, theme and corner-inset rules (all (0,3,0)): load your rule after the library styles, or add the host attribute, for example `.my-list[data-scrollbar-style] > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,4,0). The themed rail and the auto-hide hide and restore rules are (0,4,0), so against those the order still decides.
- **Tracks are overlays.** They do not reserve space. If the bar overlapping content matters, add padding to your content.
- **`onScroll` progress is 0 for an axis not enabled by `axis`.** `x` and `y` are always the real offsets.
- **Touch devices.** With `disableTouch: true` (the default) the instance is inert: `active === false`, native scrolling, the layout CSS still applies, `scrollTo`, `update`, `enable`, `disable` and `destroy` are no-ops, and `onInit` is not called.
- **No public `disabled` getter.** Track your own state if you need it.
- **`update()` does not observe added children.** After injecting content, call `update({})`.
- **`scrollTo(..., true)` honors `prefers-reduced-motion`.** With the preference on, it scrolls instantly.
- **CSS scroll-snap fights the animation.** Mandatory `scroll-snap-type` pulls the position back during the eased `scrollTo` animation. Turn snap off while animating, as the gallery example on the site does.
- **`simulated` wheel handling.** In both container and page mode it honors `defaultPrevented` and leaves Ctrl+wheel (zoom) alone. In page mode only, it also skips nested scrollers that still have room, respects `overscroll-behavior: contain | none` on nested scrollers that overflow, ignores wheel events inside modal dialogs, and leaves a scroll-locked page alone (`overflow: hidden | clip` on `html` or `body` on the wheel's axis). Wheel deltas in lines move 40px per line, deltas in pages move one visible height (or width).
- **Known limitation: nested scrollers in a `simulated` container.** In container mode a nested scroller gets no special handling: its wheel event bubbles to the container, which eases the outer scroller instead. To keep the nested scroller working, call `preventDefault()` in its own `wheel` handler (the library returns early when `defaultPrevented`).
- **`simulated` does not use transforms.** It animates the real scroll position, so `position: sticky`, anchors and keyboard scrolling keep working.
- **Library writes are instant.** Thumb drags, `scrollTo()` and each eased frame write with `behavior: 'instant'`, so a `scroll-behavior: smooth` on the scroller (or `* { scroll-behavior: smooth }`) does not add its own animation on top.
- **Only the primary button drags a thumb.** Right and middle clicks are ignored, and a drag ends if the button is released outside the page (no button held on the next move) or pointer capture is lost.
- **Callbacks that throw do not break the instance.** An error thrown by `onInit`, `onScroll` or `onDestroy` is reported with `reportError` (or rethrown asynchronously) and the instance keeps working.
- **`destroy()` leaves the native bar visible.** The layout style stays in the document and keeps `overflow: auto` on `__content`, so the content remains scrollable with the native bar. The container still has `overflow: hidden` from that same style.
- **`css` mode** applies `scrollbar-width` and `scrollbar-color` inline on the scroller (`html` in page mode) and uses the `::-webkit-scrollbar` fallback from `style.css` where those properties are not supported. `scrollbar-width` is only ever `thin` (style `thin`) or `auto`, so the `width` option only affects the WebKit fallback. `scrollbar-color` is set inline only when `thumbColor` or `trackColor` is set; otherwise it comes from the `style.css` variables. Inline values are restored on `disable()`, `destroy()` and when switching mode.
- **One instance per element.** Creating a new instance on an element that already has one (container or page mode) destroys the old one.

## Migrating from 1.x

<!-- migration-allowlist: this section is the only place in the readme that may name the 1.x classes (tests/stale-names.test.js) -->
2.0.0 renames the classes the library generates to Terra's reserved BEM words. No option changed its name, behavior is the same, and there are no compatibility aliases: update your own CSS, SCSS, JS queries and tests.

| 1.x | 2.0.0 |
| --- | --- |
| `c--scrollbar-a__track--y` | `c--scrollbar-a__overlay[data-scrollbar-axis='y']` |
| `c--scrollbar-a__track--x` | `c--scrollbar-a__overlay[data-scrollbar-axis='x']` |
| `c--scrollbar-a__track--page` | `c--scrollbar-a__overlay[data-scrollbar-page]` (also has `data-scrollbar-axis`) |
| `c--scrollbar-a__thumb` | `c--scrollbar-a__overlay__item` (a child of the overlay) |
| `c--scrollbar-a--is-dragging` | `c--scrollbar-a--second` |

- `draggingClass` keeps its name; only its default changed (`'c--scrollbar-a--second'`). The stylesheet and the SCSS partial key on `<base>--second` (`c--scrollbar-a--second` for the default base), so a setup that passed `<base>--is-dragging` as `draggingClass` (the pattern the 1.x docs showed for a custom `baseClass`) must change it to `<base>--second` or keep your own dragging rules; otherwise the dragging colour, the grabbing cursor and the auto-hide "stay visible while dragging" rule stop applying, with no error. `activeClass` stays `c--scrollbar-a--is-active`.
- In your SCSS, `&__track--y` becomes `&__overlay[data-scrollbar-axis='y']`, `&__thumb` becomes `&__overlay__item` (nested in `&__overlay` if you want) and `#{$b}--is-dragging &` becomes `#{$b}--second &`. A bare `.c--scrollbar-a__overlay` rule is not enough to override the bars: use the attribute form (see [Known behaviors](#known-behaviors)). The attribute form (0,3,0) beats the base bar rules (0,2,0) but only ties with the thin, rail, theme and corner-inset rules (all (0,3,0)): load your rule after the library styles, or add the host attribute, for example `.my-list[data-scrollbar-style] > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,4,0).
- JS that queried `.c--scrollbar-a__track--y` or `.c--scrollbar-a__thumb` must use the new selectors.
- The compiled `dist/style.css` is the 1.x stylesheet with the selectors renamed; the declarations are the same.
- If your own rules on the old names were the only bar styles you had, after upgrading the overlays get no width, so no bar shows while the native bar stays hidden, and JS querying the old names gets `null`.
- `data-scrollbar-page` also marks the `<style data-scrollbar-page>` that hides the native bar in `<head>`: as a hook, query `.c--scrollbar-a__overlay[data-scrollbar-page]`.
- If you copied the SCSS or CSS "minimum" blocks into your project, copy them again from this readme or from the Styling panel.

## TypeScript

Types ship with the package (`dist/index.d.ts`): `ScrollbarOptions`, `ScrollbarPosition` and the `Scrollbar` class.

## License

[MIT](./LICENSE)

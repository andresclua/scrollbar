# @andresclua/scrollbar

Custom scrollbar for the web: native, CSS or smooth, vertical and horizontal. Vanilla JS, no runtime dependencies.

[Live demo](https://scrollbarandres.netlify.app) · [Repository](https://github.com/andresclua/scrollbar) · [Issues](https://github.com/andresclua/scrollbar/issues)

## Installation

```bash
npm install @andresclua/scrollbar
```

## Quick Start

A container with the `scrollbar` class and one `scrollbar__content` child. The container needs a size: a `height` or a `max-height` for `axis: 'y'`, a width for `axis: 'x'`. The library creates the tracks and thumbs for you. The class names are fixed; in a Terra project put `c--scrollbar-a` next to `scrollbar`, see [Using it in a Terra project](#using-it-in-a-terra-project).

```html
<div class="scrollbar" style="height: 320px">
  <div class="scrollbar__content">
    <p>Long content...</p>
  </div>
</div>
```

```js
import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css'; // optional default look

const scrollbar = new Scrollbar({
  element: '.scrollbar',
  mode: 'native',
  axis: 'y',
  style: 'primary',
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
  style: 'secondary',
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

new Scrollbar({ element: '.scrollbar', width: null });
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
    <div class="scrollbar" style="height: 200px">
      <div class="scrollbar__content">
        <p style="height: 900px">Long content...</p>
      </div>
    </div>
    <script type="module">
      import Scrollbar from './Scrollbar.es.js';

      new Scrollbar({ element: '.scrollbar', width: null });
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

`themes.css` sets the thumb and track variables for `light`, `dark`, `neon`, `paper` and `glass` when `data-scrollbar-theme` is present. It needs `style.css` too. `light` and `dark` set a transparent `--scrollbar-track`, which `style.css` reads before `--scrollbar-track-rail`, so `style: 'tertiary'` is invisible with those two themes: use each theme's recommended style (`primary` for `light`, `dark` and `glass`, `tertiary` for `neon`, `secondary` for `paper`) or the SCSS `sb.themes` mixin. For a page scrollbar put the attribute on `<html>`:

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

How to check it: the container gets `data-scrollbar-init` (and `data-scrollbar-autohide="true"` with `autoHide: true`) and a child `scrollbar__wrapper scrollbar__wrapper--y` that holds a `scrollbar__item`. The native bar is gone and a rounded gray thumb follows the scroll position.

### SCSS (nested, partial)

The package exposes the partial as `@andresclua/scrollbar/scss`. It emits nested BEM rules with your values compiled in. Vite and the Sass CLI were verified for this guide: Vite resolves the `@use` from `node_modules` on its own, and the Sass CLI needs `sass --load-path=node_modules src/scrollbar.scss dist/scrollbar.css`. Other bundlers (webpack with sass-loader, Next, Nuxt, Astro) are not tested in this repo: if `@use` is not found, add `node_modules` to that tool's Sass load paths.

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $scrollbar-thumb: #6d5dfc,
  $scrollbar-thumb-hover: #4a3fd1,
  $scrollbar-track-rail: rgba(109, 93, 252, 0.12),
  $scrollbar-width: 10px
);

@include sb.all;
```

Configuration variables: `$scrollbar-theme`, `$scrollbar-width`, `$scrollbar-radius`, `$scrollbar-thumb`, `$scrollbar-thumb-hover`, `$scrollbar-track` and `$scrollbar-track-rail`. Blocks: `sb.base` (required), `sb.secondary`, `sb.tertiary`, `sb.autohide`, `sb.reduced-motion`, `sb.css-mode` and `sb.all`. Include only the ones you use:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.base;
@include sb.secondary;
@include sb.autohide;
@include sb.reduced-motion;
```

`$scrollbar-theme` starts from a built-in theme at compile time; an explicit value you pass still wins:

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $scrollbar-theme: neon,
  $scrollbar-thumb: #ffffff
);

@include sb.all;
```

`@include sb.themes` must come after `@include sb.all` (or the block mixins), because its hover, dragging and tertiary rules tie in specificity with the base ones. It emits one rule set per theme keyed on `[data-scrollbar-theme='name']`, so you can switch at runtime (thumb and track colors only; width and radius come from `$scrollbar-theme`). With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$scrollbar-theme` per component. `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$scrollbar-theme`. Configure the module once, in the first file that loads it: a later `@use ... with (...)` after another file loaded it fails with `This module was already loaded, so it can't be configured using "with"`.

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.all;
@include sb.themes;
```

```html
<html lang="en" data-scrollbar-theme="dark">
```

The markup is the one from [Quick Start](#quick-start): `.scrollbar` with one `.scrollbar__content` child, and a `height` or `max-height` on the container. With your own SCSS, pass `width: null` and do not pass `thumbColor` or `trackColor`: those options only write `--scrollbar-*` variables inline, which compiled literal values never read.

How to check it: the compiled CSS contains your values, the container gets `data-scrollbar-init` (and `scrollbar--secondary` or `scrollbar--tertiary` for those styles), and the wrapper holds a thumb in your colors.

### Copy the minimum

If you want no package styles and no Sass in your build, paste the always-included `base` block into your own file. The blocks below are exactly what the Styling panel on the site's API page generates for the minimum selection, in its "Nested SCSS" and "CSS variables" formats. You do not need to write layout, native-bar hiding or track positioning: the JS injects them. `base` repeats the page tracks' `z-index`, a harmless duplicate.

```scss
// Configuration
$scrollbar-width: 8px;
$scrollbar-radius: 999px;
$scrollbar-thumb: rgba(128, 128, 128, 0.55);
$scrollbar-thumb-hover: rgba(128, 128, 128, 0.8);
$scrollbar-track: transparent;
$scrollbar-track-rail: rgba(128, 128, 128, 0.18);

// Base look
.scrollbar {
    &__wrapper {
        &--y,
        &--x {
            &[hidden] {
                display: none;
            }
            background: $scrollbar-track;
            border-radius: $scrollbar-radius;
            transition: opacity 0.2s ease;
        }

        &--y {
            width: $scrollbar-width;
        }

        &--x {
            height: $scrollbar-width;
        }

        &--page {
            z-index: 2147483000;
        }
    }

    &__item {
        background: $scrollbar-thumb;
        border-radius: $scrollbar-radius;
        cursor: grab;
        transition: background-color 0.2s ease;

        // Dragging (.scrollbar--is-active on the host) keeps the hover color.
        &:hover,
        .scrollbar--is-active & {
            background: $scrollbar-thumb-hover;
        }

        .scrollbar--is-active & {
            cursor: grabbing;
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

.scrollbar__wrapper--y[hidden], .scrollbar__wrapper--x[hidden] {
  display: none;
}
.scrollbar__wrapper--y, .scrollbar__wrapper--x {
  background: var(--scrollbar-track, transparent);
  border-radius: var(--scrollbar-radius);
  transition: opacity 0.2s ease;
}
.scrollbar__wrapper--y {
  width: var(--scrollbar-width);
}
.scrollbar__wrapper--x {
  height: var(--scrollbar-width);
}
.scrollbar__wrapper--page {
  z-index: 2147483000;
}
.scrollbar__item {
  background: var(--scrollbar-thumb);
  border-radius: var(--scrollbar-radius);
  cursor: grab;
  transition: background-color 0.2s ease;
}
.scrollbar__item:hover, .scrollbar--is-active .scrollbar__item {
  background: var(--scrollbar-thumb-hover);
}
.scrollbar--is-active .scrollbar__item {
  cursor: grabbing;
}
```

The usual mistakes (no style loaded, markup without the `scrollbar` classes, a theme attribute on the wrong element, a container without a height) are listed with their fixes in the guide's "Common mistakes".

## Themes

Five built-in themes: `light`, `dark`, `neon`, `paper` and `glass`. A theme only sets scrollbar values (thumb, thumb hover, track, rail track, width, radius and a recommended `style`). Full values: `skill/references/themes.md`.

With SCSS, pick one at compile time; anything you pass in the same `with (...)` wins:

```scss
@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: neon);

@include sb.all;
```

To switch at runtime, include `sb.themes` after the blocks and put `data-scrollbar-theme` on the container or on an ancestor (`<html>` for page mode). With `$scrollbar-theme` the width and radius are compiled in; at runtime a theme switches colors only. With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$scrollbar-theme` per component. `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$scrollbar-theme`.

For example:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.all;
@include sb.themes;
```

```html
<html lang="en" data-scrollbar-theme="dark">
```

Without Sass, import `style.css` and `themes.css` (in any order) and set the same attribute; `themes.css` also themes `mode: 'css'`. `themes.css` sets colors only, so the theme width and radius are not applied on this route. Rail caveat: `style.css` paints the `tertiary` track from `--scrollbar-track` first, and `light` and `dark` set it to `transparent`, so with `themes.css` their `tertiary` rail is invisible. Use each theme's recommended style on this route, or the SCSS `sb.themes` route to use `tertiary` with any theme.

```js
import '@andresclua/scrollbar/style.css';
import '@andresclua/scrollbar/themes.css';
```

## SCSS

The package exports the partial as `@andresclua/scrollbar/scss`. The [SCSS (nested, partial)](#scss-nested-partial) section of Styling setup has the configuration variables, the block mixins and the notes on making Sass resolve the `@use` (Vite works as is; the Sass CLI needs `--load-path=node_modules`, or `--pkg-importer=node` with the `pkg:` form). [Copy the minimum](#copy-the-minimum) is the no-package alternative.

## Using it in a Terra project

The library has its own BEM block, `scrollbar`, and does not depend on Terra's reserved words (the same model as SliderKit). In a Terra project put your component class next to it, `c--scrollbar-a`, and style the library's names from that sibling class in `_c--scrollbar-a.scss`:

```html
<div class="c--scrollbar-a scrollbar">
  <div class="scrollbar__content">
    <p>Long content...</p>
  </div>
</div>
```

```js
new Scrollbar({ element: '.c--scrollbar-a', style: 'secondary', width: null });
```

`_c--scrollbar-a.scss`:

```scss
.c--scrollbar-a {
    max-height: 320px;

    > .scrollbar__wrapper--y {
        top: 8px;
        bottom: 8px;
    }

    .scrollbar__item {
        background: #6d5dfc;

        &:hover {
            background: #4a3fd1;
        }
    }

    &.scrollbar--is-active .scrollbar__item {
        background: #4a3fd1;
    }

    &.scrollbar--secondary > .scrollbar__wrapper--y {
        width: 4px;
    }
}
```

The library's names (`__wrapper--y`, `--is-active`, `--secondary`) are not Terra reserved words, so `stylelint-terra` reports them. Mark the family as flexible, as Punky already does for `slider`: in `stylelint-terra/flexible.mjs` add `'scrollbar'` to the list.

```js
export const flexible = () => {
   return ['content', 'table', 'slider', 'scrollbar'];
}
```

With that line the file above lints with no errors; without it, each library name is an error. A flexible component is also exempt from the element-naming and nesting-depth checks in that file. The SCSS partial (`@include sb.base` and the rest) works the same in a Terra project: it emits the library's own selectors.

## Skill

The package ships a Claude Code skill, `scrollbar`, that installs and configures the library in your project: it detects your setup, proposes the exact files, and applies only what you approve. It asks one question at a time and writes nothing without your approval.

Install it from the package into your project:

```bash
mkdir -p .claude/skills/scrollbar && cp -R node_modules/@andresclua/scrollbar/skill/. .claude/skills/scrollbar/
```

It reads the installed version first: with 2.x or 1.x installed it tells you the class names differ (and that `--is-active` changed meaning) and offers to upgrade (never without asking) or to keep the old names. Re-running it updates the files in place. When you upgrade from an older version, delete the folder first if you want files that were removed to go away too.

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
| `element`        | `string \| HTMLElement`           | required                        | Container or selector. `body` / `document.body` / `document.documentElement` enables page mode (`html` is treated as `body`). Throws `Scrollbar: element not found` if it does not resolve, and, in container mode, `Scrollbar: missing .scrollbar__content` if the container has no `scrollbar__content` child. |
| `mode`           | `'native' \| 'css' \| 'simulated'` | `'native'`                      | See [Modes](#modes). |
| `axis`           | `'y' \| 'x' \| 'both'`            | `'y'`                           | Axis to decorate. |
| `style`          | `'primary' \| 'secondary' \| 'tertiary'` | `'primary'`                  | Visual variant (needs `style.css` or the matching SCSS block). `secondary` adds `scrollbar--secondary` (half width), `tertiary` adds `scrollbar--tertiary` (visible track), `primary` adds none. In `css` mode `secondary` maps to `scrollbar-width: thin`. |
| `autoHide`       | `boolean`                         | `false`                         | Fade the bar out when idle. |
| `autoHideDelay`  | `number` (ms)                     | `800`                           | Inactivity before the bar hides. |
| `width`          | `number \| null` (px)            | `8`                             | Bar width. Sets `--scrollbar-width` inline on the container. `null` sets nothing, so the size comes from the CSS variable. |
| `minThumbSize`   | `number` (px)                     | `32`                            | Minimum thumb length. |
| `thumbColor`     | `string \| null`                  | `null`                          | Thumb color. `null` uses the `--scrollbar-thumb` CSS variable. |
| `trackColor`     | `string \| null`                  | `null`                          | Track color. `null` uses the `--scrollbar-track` CSS variable. |
| `lerp`           | `number` (0 to 1)                 | `0.1`                           | Smoothing factor for `simulated` wheel scrolling and for animated `scrollTo(..., true)` in every mode. Values outside `(0, 1]` fall back to `0.1`. |
| `disableTouch`   | `boolean`                         | `true`                          | Do not initialize on coarse-pointer (touch) devices. |
| `onInit`         | `Function \| null`                | `null`                          | Called after initialization with `(el)`. |
| `onScroll`       | `Function \| null`                | `null`                          | Called on every scroll with `(position, el)`. |
| `onDestroy`      | `Function \| null`                | `null`                          | Called after `destroy()` with `(el)`. |

Options passed as `undefined` are ignored and keep their default.

## Methods

| Method                   | Description |
| ------------------------ | ----------- |
| `update(newOptions = {})` | Merge new options and re-render. Also call `update({})` after injecting content (see [Known behaviors](#known-behaviors)). Changing `mode` rebuilds the instance; changing `axis` rebuilds the tracks. `element` is fixed at construction and ignored here. |
| `scrollTo({ x, y }, smooth = false)` | Scroll to a position in px, clamped to the scrollable range. With `smooth = true` it eases using `lerp`. Axes you leave out are not touched. |
| `disable()`              | Remove tracks, listeners and inline hooks, and show the native bar again. The instance is kept. |
| `enable()`               | Re-enable after `disable()`. |
| `destroy()`              | Tear everything down and call `onDestroy`. Calling it again does nothing. |
| `active`                 | Property, `boolean`. `false` when the instance is inert (touch device with `disableTouch: true`). |

## Callbacks

```js
new Scrollbar({
  element: '.scrollbar',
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

`style.css` is optional and styles the library's class names. Everything is driven by CSS variables, so you can theme it from your own stylesheet. For the step-by-step setup (CSS, SCSS partial or copy the minimum), see [Styling setup](#styling-setup); for ready-made looks, see [Themes](#themes).

| Variable                  | Default (in `:root`)           | Purpose |
| ------------------------- | ------------------------------ | ------- |
| `--scrollbar-width`       | `8px`                          | Bar thickness. |
| `--scrollbar-thumb`       | `rgba(128, 128, 128, 0.55)`    | Thumb color. |
| `--scrollbar-thumb-hover` | `rgba(128, 128, 128, 0.8)`     | Thumb color on hover and while dragging. |
| `--scrollbar-radius`      | `999px`                        | Corner radius of track and thumb. |
| `--scrollbar-track`       | none (falls back to `transparent`) | Track color. Has no `:root` default on purpose, so it can win over the `tertiary` look. |
| `--scrollbar-track-rail`  | `rgba(128, 128, 128, 0.18)` (fallback value) | Track color for the `tertiary` style only. Used when `--scrollbar-track` is not set. |

```css
.my-panel {
  --scrollbar-width: 10px;
  --scrollbar-thumb: #6d5dfc;
  --scrollbar-thumb-hover: #4a3fd1;
  --scrollbar-track: rgba(109, 93, 252, 0.12);
}
```

- **`style`**: `primary` (default, fully rounded thumb, no modifier class), `secondary` (half the width, `scrollbar--secondary`), `tertiary` (visible track background, `scrollbar--tertiary`). The `style` option owns the variant modifier: a `scrollbar--secondary` or `scrollbar--tertiary` written in the markup is replaced on init by the one `style` sets (none for `primary`) and removed on `disable()` and `destroy()`.
- **`thumbColor` / `trackColor`**: when `null` the CSS variables decide. When set, the option writes `--scrollbar-thumb` / `--scrollbar-track` inline on the container. An inline value you set yourself (for example `style="--scrollbar-thumb: red"` or a framework style binding) is left alone while the option is `null`, and restored when the option goes back to `null`, on `disable()` and on `destroy()`.
- **`width` vs `--scrollbar-width`**: the option sets the variable inline on the container, so it wins over values from a stylesheet. The default is `8`, so the inline value is present unless you pass `width: null`; pass `null` if you want to size the bar from CSS only.
- **Fixed class names**: `scrollbar`, `scrollbar__content`, `scrollbar__wrapper` (with `--y`, `--x`, `--page`), `scrollbar__item` and the `scrollbar--*` modifiers cannot be renamed. To fit a naming convention, put your own class next to `scrollbar` and style the library's names from it (see [Using it in a Terra project](#using-it-in-a-terra-project)).
- **Generated markup**: per axis, `<div class="scrollbar__wrapper scrollbar__wrapper--y">` (or `--x`; page mode also adds `scrollbar__wrapper--page`) holding `<div class="scrollbar__item" aria-hidden="true">`, the thumb.
- **Hooks you can style**: on the container (on `body` in page mode) `data-scrollbar-init` (an instance is active), `data-scrollbar-autohide`, `data-scrollbar-both`, `data-scrollbar-css`, the variant modifiers `scrollbar--secondary` and `scrollbar--tertiary`, and the states `scrollbar--is-scrolling` (while scrolling, removed `autoHideDelay` ms later) and `scrollbar--is-active` (while a thumb is dragged); on the bars the `scrollbar__wrapper--y`, `--x` and `--page` modifiers.
- **Which native bars are hidden**: only the `scrollbar__content` that is a direct child of a `scrollbar` container with an active instance (`data-scrollbar-init` set, not in `css` mode). Containers you have not initialized yet, disabled or destroyed ones, `css` mode ones and nested containers keep their native bar.

## Page mode

`element: 'body'` (or `document.body`, `document.documentElement`) decorates the page scrollbar. The tracks are `position: fixed` and appended to `body`, the native bar is hidden with an injected `html` rule, and classes, hooks and callbacks live on `body` (`document.documentElement` is treated as `body`, so `el` in the callbacks is `body`). `body` gets only the modifiers (`scrollbar--secondary`, `--tertiary`, `--is-scrolling`, `--is-active`), never the `scrollbar` block class, so the container layout never reaches the page; the variant, auto-hide and theme rules key on the modifiers and still apply to the page bars. Scroll position is read from `document.scrollingElement` and written with `window.scrollTo`. Page mode needs no `scrollbar__content` child.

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
- Give the scrolling area a name and make it reachable by keyboard if it has no focusable content, for example `tabindex="0"`, `role="region"` and `aria-label` on `scrollbar__content`.

## Known behaviors

- **Overriding the bars: use the modifier form.** The library's bar rules key on the `scrollbar__wrapper--y` / `--x` modifiers (specificity (0,1,0); secondary, tertiary, theme and corner inset (0,2,0)), so a rule on the bare `scrollbar__wrapper` class can lose to them. To move or restyle a bar, write `.my-list > .scrollbar__wrapper--y { top: 48px; right: 4px; }`. The modifier form `.my-list > .scrollbar__wrapper--y` (0,2,0) beats the base bar rules (0,1,0) but only ties with the secondary, tertiary, theme and corner-inset rules (all (0,2,0)). Against the secondary, tertiary and theme rules, loading your rule after the library styles is enough. The corner inset (the `bottom` of the y bar and the `right` of the x bar while both bars show) is injected at runtime, appended to the end of `<head>` after your stylesheets, so load order cannot beat it and only a stronger selector wins: in a container add the block class, `.my-list.scrollbar > .scrollbar__wrapper--y` (0,3,0); in page mode key on the body, `body[data-scrollbar-both] > .scrollbar__wrapper--y` (0,2,1). The themed tertiary rail and the auto-hide restore rules are (0,3,0) or more: against those, load order or a stronger selector decides.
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
- **Known limitation: a `.scrollbar` class that is not this library's.** The block name is the package name, so a `.scrollbar` element of your own (or of another library) on the same page also gets the injected layout once any container instance exists: `:where(.scrollbar){position:relative;overflow:hidden;display:flex;flex-direction:column}`, and `:where(.scrollbar__content)` for its child. Those rules have zero specificity, so any rule of yours on that element wins; no other injected rule matches `.scrollbar` alone (native-bar hiding needs `data-scrollbar-init`, which only an instance sets). The injected bar positioning and sizing never reach an element of your own: they match only a `scrollbar__wrapper` that is a direct child of a host carrying `data-scrollbar-init`, and its `scrollbar__item`, so a `scrollbar__wrapper` or `scrollbar__item` elsewhere on the page gets none of them (the `style.css` or SCSS bar rules, which you load yourself, still match those class names anywhere). Rename the other class, or give it the `display` and `overflow` you want.
- **`css` mode** applies `scrollbar-width` and `scrollbar-color` inline on the scroller (`html` in page mode) and uses the `::-webkit-scrollbar` fallback from `style.css` where those properties are not supported. `scrollbar-width` is only ever `thin` (style `secondary`) or `auto`, so the `width` option only affects the WebKit fallback. `scrollbar-color` is set inline only when `thumbColor` or `trackColor` is set; otherwise it comes from the `style.css` variables. Inline values are restored on `disable()`, `destroy()` and when switching mode.
- **One instance per element.** Creating a new instance on an element that already has one (container or page mode) destroys the old one.

## Migrating to 3.0

<!-- migration-allowlist: this section is the only place in the readme that may name the 2.0 and 1.x names (tests/stale-names.test.js) -->
3.0.0 gives the library its own class names: the `scrollbar` block with its elements and modifiers, no `c--` prefix and no Terra words. The three class-name options are gone, the `style` values are renamed, the SCSS variables carry a `scrollbar-` prefix and `sb.thin` / `sb.rail` are `sb.secondary` / `sb.tertiary`. Behavior is the same and there are no compatibility aliases: update your markup, CSS, SCSS, JS queries and tests. In a Terra project keep `c--scrollbar-a` next to `scrollbar` (see [Using it in a Terra project](#using-it-in-a-terra-project)).

**`--is-active` changed meaning: `c--scrollbar-a--is-active` was the scrolling state, `scrollbar--is-active` is the dragging state (scrolling is now `scrollbar--is-scrolling`).** A rule or a JS check that used `--is-active` for "the user is scrolling" (an auto-hide of your own, a scroll shadow) now fires only while a thumb is dragged: rename it to `scrollbar--is-scrolling`.

### 2.0 to 3.0

| 2.0 | 3.0 |
| --- | --- |
| `c--scrollbar-a` | `scrollbar` (in a Terra project keep `c--scrollbar-a` next to it) |
| `c--scrollbar-a__content` | `scrollbar__content` |
| `c--scrollbar-a__overlay` | `scrollbar__wrapper` |
| `[data-scrollbar-axis='y']` | `scrollbar__wrapper--y` |
| `[data-scrollbar-axis='x']` | `scrollbar__wrapper--x` |
| `[data-scrollbar-page]` | `scrollbar__wrapper--page` (on the page wrappers, together with the axis modifier) |
| `c--scrollbar-a__overlay__item` | `scrollbar__item` |
| `c--scrollbar-a--is-active` | `scrollbar--is-scrolling` |
| `c--scrollbar-a--second` | `scrollbar--is-active` |
| `[data-scrollbar-style='thin']` | `scrollbar--secondary` |
| `[data-scrollbar-style='rail']` | `scrollbar--tertiary` |
| `[data-scrollbar-style]` (any instance) | `[data-scrollbar-init]` |
| `style: 'pill'` | `style: 'primary'` (no modifier class) |
| `style: 'thin'` | `style: 'secondary'` |
| `style: 'rail'` | `style: 'tertiary'` |
| `sb.thin` | `sb.secondary` (same `$fixed` argument) |
| `sb.rail` | `sb.tertiary` (same `$fixed` argument) |
| `$base-class` | removed: the class names are fixed |
| `baseClass` | removed: the class names are fixed |
| `activeClass` | removed: the scrolling state is always `scrollbar--is-scrolling` |
| `draggingClass` | removed: the dragging state is always `scrollbar--is-active` |
| `$width` | `$scrollbar-width` |
| `$radius` | `$scrollbar-radius` |
| `$thumb` | `$scrollbar-thumb` |
| `$thumb-hover` | `$scrollbar-thumb-hover` |
| `$track` | `$scrollbar-track` |
| `$track-rail` | `$scrollbar-track-rail` |
| `$theme` | `$scrollbar-theme` |

### 1.x to 3.0

| 1.x | 3.0 |
| --- | --- |
| `c--scrollbar-a` | `scrollbar` |
| `c--scrollbar-a__content` | `scrollbar__content` |
| `c--scrollbar-a__track--y` | `scrollbar__wrapper scrollbar__wrapper--y` |
| `c--scrollbar-a__track--x` | `scrollbar__wrapper scrollbar__wrapper--x` |
| `c--scrollbar-a__track--page` | `scrollbar__wrapper--page` (together with the axis modifier) |
| `c--scrollbar-a__thumb` | `scrollbar__item` (a child of the wrapper) |
| `c--scrollbar-a--is-active` | `scrollbar--is-scrolling` |
| `c--scrollbar-a--is-dragging` | `scrollbar--is-active` |

The 1.x `data-scrollbar-style` values, options, mixins and variables map as in the 2.0 table (1.x had the same ones).

### Notes

- The markup must add `scrollbar` to the container and `scrollbar__content` to its child: without `scrollbar__content` the constructor throws `Scrollbar: missing .scrollbar__content`, and without `scrollbar` the injected layout and the native-bar hiding do not apply.
- Options: remove `baseClass`, `activeClass` and `draggingClass` (passing them does nothing); `style: 'pill' | 'thin' | 'rail'` becomes `'primary' | 'secondary' | 'tertiary'`, and the themes recommend the new values. The old values are not aliases: any other `style` value renders as `primary`, and the constructor and `update()` log one `console.warn` per call that names the replacement for a 2.0 value (`'pill'` → `'primary'`, `'thin'` → `'secondary'`, `'rail'` → `'tertiary'`). The `style` option owns the variant modifier: a `scrollbar--secondary` or `scrollbar--tertiary` written in the markup is replaced on init by the one `style` sets (none for `primary`) and removed on `disable()` and `destroy()`.
- SCSS: `@use ... with ($theme: neon, $width: 10px)` becomes `with ($scrollbar-theme: neon, $scrollbar-width: 10px)`; `$base-class` is gone. In your own nested rules `&__overlay[data-scrollbar-axis='y']` becomes `&__wrapper--y`, `&__overlay__item` becomes `&__item`, `#{$b}--second &` becomes `.scrollbar--is-active &` and `[data-scrollbar-style='thin'] > ...` becomes `.scrollbar--secondary > ...`.
- In 3.0 the library's wrapper rules are one class level lower than in 2.0: a project rule like `.scrollbar__wrapper--y { ... }` (0,1,0) now ties with the library's base rule and load order decides, where in 2.0 the equivalent `.c--scrollbar-a__overlay` (0,1,0) lost to `.c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,2,0). Rules that used to need the attribute form to win can drop it: `.my-list > .scrollbar__wrapper--y` (0,2,0) has the same standing against the 3.0 rules as `.my-list > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,3,0) had against the 2.0 ones.
- If your own rules on the old names were the only bar styles you had, after upgrading the wrappers get no width, so no bar shows while the native bar stays hidden, and JS querying the old names gets `null`.
- The `<style data-scrollbar-page>` that hides the native bar in `<head>` keeps its marker, but the page tracks no longer carry `data-scrollbar-page`: as a hook, query `.scrollbar__wrapper--page`.
- Copied "minimum" blocks (nested SCSS or CSS variables): copy them again from this readme or from the Styling panel.
- `dist/style.css` is the 2.0.0 stylesheet with the selectors renamed; the declarations are the same. `dist/themes.css` holds only CSS variables, so its users are unaffected.

## TypeScript

Types ship with the package (`dist/index.d.ts`): `ScrollbarOptions`, `ScrollbarPosition` and the `Scrollbar` class.

## License

[MIT](./LICENSE)

# Themes

Five built-in themes ship in `scss/_theme-data.scss` (and, as CSS variables, in `dist/themes.css`). A theme only sets scrollbar values: thumb, thumb hover, track, rail track, width, radius, and a recommended `style`. The themes arrived in 1.1.0; the classes they style are the library's own since 3.0.0 (`scrollbar__wrapper--y`, `scrollbar__item`, dragging state `scrollbar--is-active`), see [migration.md](migration.md).

## Contents

- [Values](#values)
- [Recommended style](#recommended-style)
- [SCSS: fixed at compile time](#scss-fixed-at-compile-time)
- [SCSS: switch at runtime](#scss-switch-at-runtime)
- [CSS: themes.css](#css-themescss)
- [Page mode](#page-mode)
- [Own colors instead of a theme](#own-colors-instead-of-a-theme)

## Values

| Theme | `thumb` | `thumb-hover` | `track` | `track-rail` | `width` | `radius` | `style` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `light` | `rgb(16 24 40 / 0.3)` | `rgb(16 24 40 / 0.55)` | `transparent` | `rgb(16 24 40 / 0.06)` | `8px` | `999px` | `primary` |
| `dark` | `rgb(242 169 59 / 0.5)` | `rgb(242 169 59 / 0.85)` | `transparent` | `rgb(255 255 255 / 0.05)` | `10px` | `999px` | `primary` |
| `neon` | `#2ef2ff` | `#a6fbff` | `rgb(255 47 178 / 0.28)` | `rgb(255 47 178 / 0.28)` | `6px` | `2px` | `tertiary` |
| `paper` | `rgb(42 32 23 / 0.6)` | `rgb(42 32 23 / 0.85)` | `rgb(42 32 23 / 0.08)` | `rgb(42 32 23 / 0.12)` | `10px` | `2px` | `secondary` |
| `glass` | `rgb(255 255 255 / 0.6)` | `rgb(255 255 255 / 0.9)` | `rgb(255 255 255 / 0.12)` | `rgb(255 255 255 / 0.12)` | `12px` | `999px` | `primary` |

Suggest by background: `light` for light pages, `dark` for dark pages (amber thumb), `glass` over images or gradients, `paper` for warm editorial pages, `neon` for dark, high-contrast designs. Always check these values against the installed `node_modules/@andresclua/scrollbar/scss/_theme-data.scss`.

## Recommended style

The theme's `style` is a recommendation, not an effect: no CSS is generated from it. Apply it from JS, in the constructor (`style: 'tertiary'`) or later with `scrollbar.update({ style: 'tertiary' })`, and include the matching block (`sb.secondary` for `secondary`, `sb.tertiary` for `tertiary`). The user may pick another style; that is fine on the SCSS route (see the rail caveat on the CSS route below).

## SCSS: fixed at compile time

The normal route for a project with Sass. `$scrollbar-theme` fills `$scrollbar-width`, `$scrollbar-radius`, `$scrollbar-thumb`, `$scrollbar-thumb-hover`, `$scrollbar-track` and `$scrollbar-track-rail`; anything passed in the same `with (...)` wins. Here the theme's width and radius are compiled in together with its colors. On the runtime routes (`sb.themes`, `themes.css`) a theme switches colors only, see below. No `data-scrollbar-theme` attribute is needed: the values are compiled in, for containers and page mode alike.

```scss
@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: paper);

@include sb.base;
@include sb.secondary;
@include sb.reduced-motion;
```

```js
import Scrollbar from '@andresclua/scrollbar';

new Scrollbar({ element: '.scrollbar', style: 'secondary', width: null });
```

Override one value of the theme:

```scss
@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: neon, $scrollbar-width: 8px);

@include sb.base;
@include sb.tertiary;
@include sb.reduced-motion;
```

## SCSS: switch at runtime

`@include sb.themes` emits, for every theme, rules keyed on `[data-scrollbar-theme='<name>']` with literal colors: thumb, hover, dragging, track, page track and the rail track. Width and radius do not change at runtime: they come from the configuration (`$scrollbar-theme` or `$scrollbar-width` / `$scrollbar-radius`). Include it last, after `sb.all` or the block mixins. With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$scrollbar-theme` per component. `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$scrollbar-theme`.

```scss
@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: light);

@include sb.base;
@include sb.secondary;
@include sb.tertiary;
@include sb.reduced-motion;
@include sb.themes;
```

The attribute goes on the container or on an ancestor:

```html
<section data-scrollbar-theme="glass">
  <div class="scrollbar" style="max-height: 320px">
    <div class="scrollbar__content">...</div>
  </div>
</section>
```

Switch theme and its recommended style together:

```js
function setTheme(el, scrollbar, name, style) {
  el.dataset.scrollbarTheme = name;
  scrollbar.update({ style });
}
```

## CSS: themes.css

For the CSS-variables route (no Sass). `themes.css` sets `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track` and `--scrollbar-track-rail` under `[data-scrollbar-theme='<name>']` (and `:root[...]`). It needs `style.css` too, in any order. It does not set the width or the radius, so the theme table's `width` and `radius` are not applied on this route: set the radius with `--scrollbar-radius` in your CSS, and the width with the JS `width` option (default `8`, or `update({ width: 10 })`), or with `--scrollbar-width` in your CSS together with `width: null`.

```js
import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';
import '@andresclua/scrollbar/themes.css';

new Scrollbar({ element: '.scrollbar', style: 'primary' });
```

Rail caveat: `style.css` paints the rail track from `--scrollbar-track` first and `--scrollbar-track-rail` only when `--scrollbar-track` is unset. `light` and `dark` set `--scrollbar-track: transparent`, so with `themes.css` their `tertiary` rail is invisible; `neon`, `paper` and `glass` set a visible track, so their rail shows `track`, not `track-rail`. On this route use each theme's recommended style. To use `tertiary` with any theme, use the SCSS `sb.themes` route.

`themes.css` also themes `mode: 'css'` (the native bar reads the same variables), which `sb.themes` does not.

Leave `thumbColor` and `trackColor` at `null` on this route too: inline values set by those options beat the theme.

## Page mode

For `element: 'body'` put the attribute on `<html>` (both `sb.themes` and `themes.css` match an ancestor, and the page tracks live in `body`):

```html
<html lang="en" data-scrollbar-theme="neon">
```

Switch it at runtime:

```js
document.documentElement.dataset.scrollbarTheme = 'dark';
```

## Own colors instead of a theme

SCSS: pass the values, no `$scrollbar-theme`:

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $scrollbar-thumb: #0f766e,
  $scrollbar-thumb-hover: #115e59,
  $scrollbar-track: rgba(15, 118, 110, 0.08),
  $scrollbar-track-rail: rgba(15, 118, 110, 0.16)
);

@include sb.base;
@include sb.reduced-motion;
```

CSS: define a theme with the same pattern as `themes.css` (requires `style.css`):

```css
:root[data-scrollbar-theme='brand'],
[data-scrollbar-theme='brand'] {
  --scrollbar-thumb: #0f766e;
  --scrollbar-thumb-hover: #115e59;
  --scrollbar-track: rgba(15, 118, 110, 0.08);
}
```

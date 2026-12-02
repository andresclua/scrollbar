# SCSS blocks

The package ships a Sass partial at `@andresclua/scrollbar/scss` (files in `node_modules/@andresclua/scrollbar/scss/`). Load it once with `@use ... as sb`, configure it with `with (...)`, then include only the blocks the chosen options need. How to make Sass resolve the `@use` in each environment is in [install.md](install.md), section "SCSS (nested, partial)".

The blocks only paint the bar. Do not write layout, native-bar hiding or bar positioning: the JS injects them. The layout rules use `:where()`, so the project's own rules win. The injected bar rules key on `[data-scrollbar-axis]` and are NOT zero-specificity: when the project moves or restyles a bar, write `.panel > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 48px; }` (the plain `__overlay` class is too weak). The attribute form (0,3,0) beats the base bar rules (0,2,0) but only ties with the thin, rail, theme and corner-inset rules (all (0,3,0)): load your rule after the library styles, or add the host attribute, for example `.my-list[data-scrollbar-style] > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,4,0). Class names changed in 2.0.0 (the partial and themes arrived in 1.1.0); see [migration.md](migration.md).

## Contents

- [Configuration](#configuration)
- [Block mixins](#block-mixins)
- [Assemble the minimum](#assemble-the-minimum)
- [Theme mixins and function](#theme-mixins-and-function)
- [Without Sass resolution](#without-sass-resolution)

## Configuration

Every variable has a default and is set through `with (...)`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `$base-class` | `'c--scrollbar-a'` | Base BEM class in every emitted selector. Must equal the JS `baseClass` option. |
| `$theme` | `null` | Start from a built-in theme (`light`, `dark`, `neon`, `paper`, `glass`); fills the six variables below. A value passed in the same `with (...)` still wins. Unknown names stop the compile with an error. |
| `$width` | `8px` | Track thickness (`thin` halves it). |
| `$radius` | `999px` | Corner radius of track and thumb. |
| `$thumb` | `rgba(128, 128, 128, 0.55)` | Thumb color. |
| `$thumb-hover` | `rgba(128, 128, 128, 0.8)` | Thumb color on hover and while dragging. |
| `$track` | `transparent` | Track color. |
| `$track-rail` | `rgba(128, 128, 128, 0.18)` | Track color under `style: 'rail'`. |

Values may also be CSS expressions such as `var(--brand-color)`.

## Block mixins

Line counts are what the site's Styling panel shows: non-blank lines of the block's nested source, and of its compiled CSS.

| Mixin | Source / CSS lines | Emits | Include when | Depends on |
| --- | --- | --- | --- | --- |
| `sb.base` | 36 / 29 | Track size (`$width`) and color (`$track`), radius, thumb color, hover and dragging color, grab cursors, `[hidden]` overlays, page-overlay `z-index`, the tracks' opacity transition. | Always (except a pure `mode: 'css'` setup). | nothing |
| `sb.thin($fixed: false)` | 15 / 6 | Tracks at `$width / 2`, scoped to `[data-scrollbar-style='thin'] > ...`. | `style: 'thin'`. | `sb.base` (include after it) |
| `sb.rail($fixed: false)` | 13 / 3 | Track background `$track-rail`, scoped to `[data-scrollbar-style='rail'] > ...`. | `style: 'rail'`. | `sb.base` (include after it) |
| `sb.autohide` | 16 / 8 | Tracks at `opacity: 0` under `[data-scrollbar-autohide]`; back to `1` while scrolling (active class), dragging or hovering. | `autoHide: true`. | `sb.base` (its opacity transition makes the fade) |
| `sb.reduced-motion` | 8 / 7 | `transition: none` on tracks and thumb under `prefers-reduced-motion: reduce`. | Recommended whenever `sb.base` is included. | `sb.base` |
| `sb.css-mode` | 25 / 24 | `scrollbar-color: $thumb $track` on `css`-mode scrollers (container `__content` and `html` in page mode) and a `::-webkit-scrollbar` fallback using `$width` and `$radius`. | `mode: 'css'`. | nothing |
| `sb.all($fixed: false)` | all of the above | Every block above, in cascade order. | The user wants every style switchable at runtime, or does not care about size. | nothing |

`$fixed: true` (for `sb.thin(true)`, `sb.rail(true)`, `sb.all(true)`) drops the `[data-scrollbar-style]` scope so the rule always applies. Use it only when the look never changes; otherwise keep the default and pass the matching `style` option in JS, which sets the attribute.

Order: `sb.base` first, then `sb.thin` / `sb.rail` / `sb.autohide` / `sb.reduced-motion` / `sb.css-mode` in that order (the order `sb.all` uses), then `sb.themes` last.

## Assemble the minimum

Map the answers to blocks:

| Answer | Add |
| --- | --- |
| any `native` or `simulated` setup | `sb.base`, `sb.reduced-motion` |
| `style: 'thin'` | `sb.thin` |
| `style: 'rail'` | `sb.rail` |
| `autoHide: true` | `sb.autohide` |
| `mode: 'css'` | `sb.css-mode` (and nothing else is needed) |
| runtime theme switching (`native` or `simulated` only) | `sb.themes` after everything else |

Thin bar that fades when idle, own colors:

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $thumb: #6d5dfc,
  $thumb-hover: #4a3fd1,
  $width: 8px
);

@include sb.base;
@include sb.thin;
@include sb.autohide;
@include sb.reduced-motion;
```

JS for it: `new Scrollbar({ element, style: 'thin', autoHide: true, width: null })`.

Rail look from a theme, fixed at compile time:

```scss
@use '@andresclua/scrollbar/scss' as sb with ($theme: neon);

@include sb.base;
@include sb.rail;
@include sb.reduced-motion;
```

Native bar only tinted (`mode: 'css'`):

```scss
@use '@andresclua/scrollbar/scss' as sb with ($thumb: #6d5dfc, $track: #f1f0ff);

@include sb.css-mode;
```

Always thin, without depending on the `style` option:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.base;
@include sb.thin(true);
```

The site's API page has a Styling panel that builds the same selection interactively (blocks, theme, and the output as the partial, standalone nested SCSS or CSS variables). Point the user to it if they want to explore; the text it shows is generated from these same mixins.

## Theme mixins and function

| Name | What it does | Use |
| --- | --- | --- |
| `sb.themes` | For each built-in theme, rules keyed on `[data-scrollbar-theme='<name>']` with literal thumb, thumb-hover, track and track-rail colors (including the page track, the dragging color and a themed rail). No width or radius. | Runtime theme switching on the SCSS route. Include it after `sb.all` or the block mixins: its hover, dragging and rail rules tie in specificity with the base ones. |
| `sb.themes-vars` | For each theme, `:root[data-scrollbar-theme='<name>'], [data-scrollbar-theme='<name>']` blocks that set `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track` and `--scrollbar-track-rail`. It is the source of `dist/themes.css`. | Only with rules that read those variables (`style.css`, or blocks compiled with `var(--scrollbar-*)` values). Useless with literal values. |
| `sb.theme($name)` | Function: returns the theme's map (`thumb`, `thumb-hover`, `track`, `track-rail`, `width`, `radius`, `style`). Unknown names stop the compile. | Reuse a theme's values elsewhere in the project. |

`sb.$themes` is the whole map, if you need to loop over it.

With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$theme` per component. `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$theme`. Configure the module once, in the first file that loads it: if another file already loaded it with a plain `@use`, a later `@use ... with (...)` fails with `This module was already loaded, so it can't be configured using "with"`.

Runtime switching:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.base;
@include sb.rail;
@include sb.reduced-motion;
@include sb.themes;
```

Reuse a theme value:

```scss
@use 'sass:map';
@use '@andresclua/scrollbar/scss' as sb;

$neon: sb.theme(neon);

.c--badge-a {
  border-color: map.get($neon, 'thumb');
}
```

More on themes, values and the CSS route in [themes.md](themes.md).

## Without Sass resolution

If the project has Sass but the `@use` cannot be resolved (and the user does not want to add a load path), or the project has no Sass at all, use the "Copy the minimum" section of [install.md](install.md): it holds the `base` block as standalone nested SCSS and as plain CSS with variables. Add other blocks by copying their compiled CSS from the Styling panel.

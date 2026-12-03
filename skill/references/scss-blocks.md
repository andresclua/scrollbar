# SCSS blocks

The package ships a Sass partial at `@andresclua/scrollbar/scss` (files in `node_modules/@andresclua/scrollbar/scss/`). Load it once with `@use ... as sb`, configure it with `with (...)`, then include only the blocks the chosen options need. How to make Sass resolve the `@use` in each environment is in [install.md](install.md), section "SCSS (nested, partial)".

The blocks only paint the bar. Do not write layout, native-bar hiding or bar positioning: the JS injects them. The layout rules use `:where()`, so the project's own rules win. The injected bar rules key on the wrapper modifiers (`scrollbar__wrapper--y`, `--x`, `--page`) and are NOT zero-specificity: when the project moves or restyles a bar, write `.panel > .scrollbar__wrapper--y { top: 48px; }` (a bare `scrollbar__wrapper` rule only ties at (0,1,0) with the base `--y` / `--x` rules, so it wins there for `background` or `width` when loaded after `style.css`, and loses to the variant, theme, corner-inset and injected positioning rules). The modifier form `.my-list > .scrollbar__wrapper--y` (0,2,0) beats the base bar rules (0,1,0) but only ties with the secondary, tertiary, theme and corner-inset rules (all (0,2,0)). Against the secondary, tertiary and theme rules, loading your rule after the library styles is enough. The corner inset (the `bottom` of the y bar and the `right` of the x bar while both bars show) is injected at runtime, appended to the end of `<head>` after your stylesheets, so load order cannot beat it and only a stronger selector wins: in a container add the block class, `.my-list.scrollbar > .scrollbar__wrapper--y` (0,3,0); in page mode key on the body, `body[data-scrollbar-both] > .scrollbar__wrapper--y` (0,2,1). The class names are fixed and changed in 3.0.0 (the partial and themes arrived in 1.1.0); see [migration.md](migration.md).

## Contents

- [Configuration](#configuration)
- [Block mixins](#block-mixins)
- [Assemble the minimum](#assemble-the-minimum)
- [Theme mixins and function](#theme-mixins-and-function)
- [Without Sass resolution](#without-sass-resolution)

## Configuration

Every variable has a default and is set through `with (...)`. The class names in the emitted selectors are fixed (`scrollbar` and its elements and modifiers):

| Variable | Default | Purpose |
| --- | --- | --- |
| `$scrollbar-theme` | `null` | Start from a built-in theme (`light`, `dark`, `neon`, `paper`, `glass`); fills the six variables below. A value passed in the same `with (...)` still wins. Unknown names stop the compile with an error. |
| `$scrollbar-width` | `8px` | Track thickness (`secondary` halves it). |
| `$scrollbar-radius` | `999px` | Corner radius of track and thumb. |
| `$scrollbar-thumb` | `rgba(128, 128, 128, 0.55)` | Thumb color. |
| `$scrollbar-thumb-hover` | `rgba(128, 128, 128, 0.8)` | Thumb color on hover and while dragging. |
| `$scrollbar-track` | `transparent` | Track color. |
| `$scrollbar-track-rail` | `rgba(128, 128, 128, 0.18)` | Track color under `style: 'tertiary'`. |

Values may also be CSS expressions such as `var(--brand-color)`.

## Block mixins

Line counts are what the site's Styling panel shows: non-blank lines of the block's nested source, and of its compiled CSS.

| Mixin | Source / CSS lines | Emits | Include when | Depends on |
| --- | --- | --- | --- | --- |
| `sb.base` | 36 / 29 | Track size (`$scrollbar-width`) and color (`$scrollbar-track`), radius, thumb color, hover and dragging color, grab cursors, `[hidden]` wrappers, page-wrapper `z-index`, the tracks' opacity transition. | Always (except a pure `mode: 'css'` setup). | nothing |
| `sb.secondary($fixed: false)` | 12 / 6 | Tracks at `$scrollbar-width / 2`, scoped to `.scrollbar--secondary > ...`. | `style: 'secondary'`. | `sb.base` (include after it) |
| `sb.tertiary($fixed: false)` | 10 / 3 | Track background `$scrollbar-track-rail`, scoped to `.scrollbar--tertiary > ...`. | `style: 'tertiary'`. | `sb.base` (include after it) |
| `sb.autohide` | 13 / 8 | Tracks at `opacity: 0` under `[data-scrollbar-autohide]`; back to `1` while scrolling (`scrollbar--is-scrolling`), dragging (`scrollbar--is-active`) or hovering. | `autoHide: true`. | `sb.base` (its opacity transition makes the fade) |
| `sb.reduced-motion` | 9 / 5 | `transition: none` on tracks and thumb under `prefers-reduced-motion: reduce`. | Recommended whenever `sb.base` is included. | `sb.base` |
| `sb.css-mode` | 24 / 24 | `scrollbar-color: $scrollbar-thumb $scrollbar-track` on `css`-mode scrollers (container `__content` and `html` in page mode) and a `::-webkit-scrollbar` fallback using `$scrollbar-width` and `$scrollbar-radius`. | `mode: 'css'`. | nothing |
| `sb.all($fixed: false)` | all of the above | Every block above, in cascade order. | The user wants every style switchable at runtime, or does not care about size. | nothing |

`$fixed: true` (for `sb.secondary(true)`, `sb.tertiary(true)`, `sb.all(true)`) drops the `.scrollbar--secondary` / `.scrollbar--tertiary` scope so the rule always applies. Use it only when the look never changes; otherwise keep the default and pass the matching `style` option in JS, which sets the modifier.

Order: `sb.base` first, then `sb.secondary` / `sb.tertiary` / `sb.autohide` / `sb.reduced-motion` / `sb.css-mode` in that order (the order `sb.all` uses), then `sb.themes` last.

## Assemble the minimum

Map the answers to blocks:

| Answer | Add |
| --- | --- |
| any `native` or `simulated` setup | `sb.base`, `sb.reduced-motion` |
| `style: 'secondary'` | `sb.secondary` |
| `style: 'tertiary'` | `sb.tertiary` |
| `autoHide: true` | `sb.autohide` |
| `mode: 'css'` | `sb.css-mode` (and nothing else is needed) |
| runtime theme switching (`native` or `simulated` only) | `sb.themes` after everything else |

Thin bar that fades when idle, own colors:

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $scrollbar-thumb: #6d5dfc,
  $scrollbar-thumb-hover: #4a3fd1,
  $scrollbar-width: 8px
);

@include sb.base;
@include sb.secondary;
@include sb.autohide;
@include sb.reduced-motion;
```

JS for it: `new Scrollbar({ element, style: 'secondary', autoHide: true, width: null })`.

Rail look from a theme, fixed at compile time:

```scss
@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: neon);

@include sb.base;
@include sb.tertiary;
@include sb.reduced-motion;
```

Native bar only tinted (`mode: 'css'`):

```scss
@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-thumb: #6d5dfc, $scrollbar-track: #f1f0ff);

@include sb.css-mode;
```

Always half width (the secondary look), without depending on the `style` option:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.base;
@include sb.secondary(true);
```

The site's API page has a Styling panel that builds the same selection interactively (blocks, theme, and the output as the partial, standalone nested SCSS or CSS variables). Point the user to it if they want to explore; the text it shows is generated from these same mixins.

## Theme mixins and function

| Name | What it does | Use |
| --- | --- | --- |
| `sb.themes` | For each built-in theme, rules keyed on `[data-scrollbar-theme='<name>']` with literal thumb, thumb-hover, track and track-rail colors (including the page track, the dragging color and a themed rail). No width or radius. | Runtime theme switching on the SCSS route. Include it after `sb.all` or the block mixins: its hover, dragging and rail rules tie in specificity with the base ones. |
| `sb.themes-vars` | For each theme, `:root[data-scrollbar-theme='<name>'], [data-scrollbar-theme='<name>']` blocks that set `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track` and `--scrollbar-track-rail`. It is the source of `dist/themes.css`. | Only with rules that read those variables (`style.css`, or blocks compiled with `var(--scrollbar-*)` values). Useless with literal values. |
| `sb.theme($name)` | Function: returns the theme's map (`thumb`, `thumb-hover`, `track`, `track-rail`, `width`, `radius`, `style`). Unknown names stop the compile. | Reuse a theme's values elsewhere in the project. |

`sb.$themes` is the whole map, if you need to loop over it.

With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$scrollbar-theme` per component. `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$scrollbar-theme`. Configure the module once, in the first file that loads it: if another file already loaded it with a plain `@use`, a later `@use ... with (...)` fails with `This module was already loaded, so it can't be configured using "with"`.

Runtime switching:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.base;
@include sb.tertiary;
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
